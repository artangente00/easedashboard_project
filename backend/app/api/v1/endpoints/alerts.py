from __future__ import annotations

import logging
import math
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.services import audit_service

logger = logging.getLogger(__name__)

# ── Schemas ──────────────────────────────────────────────────────────────────

class AlertCreate(BaseModel):
    rule_id: Optional[UUID] = None
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    title: str
    message: Optional[str] = None
    severity: str = "medium"
    is_internal: bool = False
    channels_sent: list[str] = []
    metadata: dict[str, Any] = {}


class AlertUpdate(BaseModel):
    status: Optional[str] = None
    severity: Optional[str] = None
    message: Optional[str] = None


class AlertRuleCreate(BaseModel):
    client_id: Optional[UUID] = None
    name: str
    description: Optional[str] = None
    rule_type: str = "plain_english"
    condition_text: Optional[str] = None
    entity_type: Optional[str] = None
    severity: str = "medium"
    channels: list[str] = ["in_app"]
    is_active: bool = True
    is_global: bool = False


class AlertRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    rule_type: Optional[str] = None
    condition_text: Optional[str] = None
    entity_type: Optional[str] = None
    severity: Optional[str] = None
    channels: Optional[list[str]] = None
    is_active: Optional[bool] = None


# ── Alerts Router ────────────────────────────────────────────────────────────

router = APIRouter(prefix="/clients/{client_id}/alerts", tags=["alerts"])

ALERT_COLUMNS = (
    "id, client_id, rule_id, entity_type, entity_id, title, message, "
    "severity, status, acknowledged_by, acknowledged_at, resolved_at, "
    "is_internal, channels_sent, metadata, created_at, updated_at"
)


@router.get("")
async def list_alerts(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    severity: Optional[str] = None,
    entity_type: Optional[str] = None,
    is_internal: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter
    if severity:
        conditions.append("severity = :severity")
        params["severity"] = severity
    if entity_type:
        conditions.append("entity_type = :entity_type")
        params["entity_type"] = entity_type
    if is_internal is not None:
        conditions.append("is_internal = :is_internal")
        params["is_internal"] = is_internal

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM alerts WHERE " + where), params
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {ALERT_COLUMNS} FROM alerts WHERE {where} "
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return {
        "items": [dict(r._mapping) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_alert(
    client_id: UUID,
    data: AlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create alerts")
    import json

    result = await db.execute(
        text(
            "INSERT INTO alerts "
            "(client_id, rule_id, entity_type, entity_id, title, message, "
            "severity, is_internal, channels_sent, metadata) "
            "VALUES (:client_id, :rule_id, :entity_type, :entity_id, :title, :message, "
            ":severity, :is_internal, :channels_sent::jsonb, :metadata::jsonb) "
            f"RETURNING {ALERT_COLUMNS}"
        ),
        {
            "client_id": str(client_id),
            "rule_id": str(data.rule_id) if data.rule_id else None,
            "entity_type": data.entity_type,
            "entity_id": data.entity_id,
            "title": data.title,
            "message": data.message,
            "severity": data.severity,
            "is_internal": data.is_internal,
            "channels_sent": json.dumps(data.channels_sent),
            "metadata": json.dumps(data.metadata),
        },
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create alert")
    try:
        await audit_service.log_activity(db, action="create", entity_type="alerts", entity_id=str(row["id"]), user_id=None, details={})
    except Exception:
        pass
    return dict(row)


@router.patch("/{alert_id}")
async def update_alert(
    client_id: UUID,
    alert_id: UUID,
    data: AlertUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update alerts")
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clauses = ["updated_at = NOW()"]
    params: dict[str, Any] = {
        "id": str(alert_id),
        "client_id": str(client_id),
    }

    if "status" in updates:
        set_clauses.append("status = :new_status")
        params["new_status"] = updates["status"]
        if updates["status"] == "acknowledged":
            set_clauses.append("acknowledged_by = :ack_by")
            set_clauses.append("acknowledged_at = NOW()")
            params["ack_by"] = await resolve_internal_user_id(db, current_user)
        elif updates["status"] == "resolved":
            set_clauses.append("resolved_at = NOW()")
    if "severity" in updates:
        set_clauses.append("severity = :severity")
        params["severity"] = updates["severity"]
    if "message" in updates:
        set_clauses.append("message = :message")
        params["message"] = updates["message"]

    result = await db.execute(
        text(
            f"UPDATE alerts SET {', '.join(set_clauses)} "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            f"RETURNING {ALERT_COLUMNS}"
        ),
        params,
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Alert not found")
    try:
        await audit_service.log_activity(db, action="update", entity_type="alerts", entity_id=str(alert_id), user_id=None, details={})
    except Exception:
        pass
    return dict(row)


@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_alert(
    client_id: UUID,
    alert_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete alerts")
    result = await db.execute(
        text(
            "UPDATE alerts SET deleted_at = NOW(), updated_at = NOW() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            "RETURNING id"
        ),
        {"id": str(alert_id), "client_id": str(client_id)},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="Alert not found")
    try:
        await audit_service.log_activity(db, action="delete", entity_type="alerts", entity_id=str(alert_id), user_id=None, details={})
    except Exception:
        pass


# ── Alert Rules Router ───────────────────────────────────────────────────────

rules_router = APIRouter(prefix="/alert-rules", tags=["alert-rules"])

RULE_COLUMNS = (
    "id, client_id, name, description, rule_type, condition_text, "
    "entity_type, severity, channels, is_active, is_global, "
    "created_by, created_at, updated_at"
)


@rules_router.get("")
async def list_alert_rules(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    client_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    conditions = []
    params: dict[str, Any] = {}

    if client_id:
        conditions.append("(client_id = :client_id OR is_global = TRUE)")
        params["client_id"] = str(client_id)

    where = " AND ".join(conditions) if conditions else "TRUE"

    count_result = await db.execute(
        text("SELECT count(*) FROM alert_rules WHERE " + where), params
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {RULE_COLUMNS} FROM alert_rules WHERE {where} "
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return {
        "items": [dict(r._mapping) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


@rules_router.post("", status_code=status.HTTP_201_CREATED)
async def create_alert_rule(
    data: AlertRuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create alert rules")
    import json

    result = await db.execute(
        text(
            "INSERT INTO alert_rules "
            "(client_id, name, description, rule_type, condition_text, "
            "entity_type, severity, channels, is_active, is_global, created_by) "
            "VALUES (:client_id, :name, :description, :rule_type, :condition_text, "
            ":entity_type, :severity, :channels::jsonb, :is_active, :is_global, :created_by) "
            f"RETURNING {RULE_COLUMNS}"
        ),
        {
            "client_id": str(data.client_id) if data.client_id else None,
            "name": data.name,
            "description": data.description,
            "rule_type": data.rule_type,
            "condition_text": data.condition_text,
            "entity_type": data.entity_type,
            "severity": data.severity,
            "channels": json.dumps(data.channels),
            "is_active": data.is_active,
            "is_global": data.is_global,
            "created_by": await resolve_internal_user_id(db, current_user),
        },
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create alert rule")
    try:
        await audit_service.log_activity(db, action="create", entity_type="alert_rules", entity_id=str(row["id"]), user_id=None, details={})
    except Exception:
        pass
    return dict(row)


@rules_router.patch("/{rule_id}")
async def update_alert_rule(
    rule_id: UUID,
    data: AlertRuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update alert rules")
    import json

    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clauses = ["updated_at = NOW()"]
    params: dict[str, Any] = {"id": str(rule_id)}

    for field in ["name", "description", "rule_type", "condition_text",
                  "entity_type", "severity", "is_active"]:
        if field in updates:
            set_clauses.append(f"{field} = :{field}")
            params[field] = updates[field]

    if "channels" in updates:
        set_clauses.append("channels = :channels::jsonb")
        params["channels"] = json.dumps(updates["channels"])

    result = await db.execute(
        text(
            f"UPDATE alert_rules SET {', '.join(set_clauses)} "
            f"WHERE id = :id RETURNING {RULE_COLUMNS}"
        ),
        params,
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    try:
        await audit_service.log_activity(db, action="update", entity_type="alert_rules", entity_id=str(rule_id), user_id=None, details={})
    except Exception:
        pass
    return dict(row)


@rules_router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_alert_rule(
    rule_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to deactivate alert rules")
    result = await db.execute(
        text(
            "UPDATE alert_rules SET is_active = FALSE, updated_at = NOW() "
            "WHERE id = :id RETURNING id"
        ),
        {"id": str(rule_id)},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="Alert rule not found")
    try:
        await audit_service.log_activity(db, action="delete", entity_type="alert_rules", entity_id=str(rule_id), user_id=None, details={})
    except Exception:
        pass
