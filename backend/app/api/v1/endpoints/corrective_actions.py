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
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.services import audit_service
from app.services.cascade_engine import fire_triggers

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clients/{client_id}/corrective-actions", tags=["corrective-actions"])


# ── Schemas ───────────────────────────────────────────────────────────

class CorrectiveActionCreate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = "In Progress"
    priority: Optional[str] = "Medium"
    due_date: Optional[str] = None
    assigned_to: Optional[str] = None


class CorrectiveActionUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
    assigned_to: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────────

@router.get("")
async def list_corrective_actions(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status_filter:
        conditions.append("status = :status")
        params["status"] = status_filter

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM corrective_actions WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT id, client_id, source_type, source_entity_id, title, description, priority, status, assigned_to, due_date, completed_date, evidence_required, evidence_doc_id, verified_by, verified_at, obligation_id, notes, created_at, updated_at, deleted_at FROM corrective_actions WHERE {where} "  # noqa: S608
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return PaginatedResponse(
        items=[dict(r._mapping) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_corrective_action(
    client_id: UUID,
    data: CorrectiveActionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create corrective actions")
    values = data.model_dump(exclude_unset=True)
    values["client_id"] = str(client_id)
    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO corrective_actions (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) RETURNING *"
        ),
        values,
    )
    row = result.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="corrective_action",
        entity_id=row._mapping["id"],
        user_id=UUID(current_user.sub),
    )
    return dict(row._mapping)


@router.patch("/{ca_id}")
async def update_corrective_action(
    client_id: UUID,
    ca_id: UUID,
    data: CorrectiveActionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update corrective actions")
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Capture old status before update for cascade evaluation
    old_row = await db.execute(
        text(
            "SELECT status FROM corrective_actions "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(ca_id), "client_id": str(client_id)},
    )
    old = old_row.mappings().first()
    old_status = old.get("status") if old else None

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(ca_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE corrective_actions SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Corrective action not found")
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="corrective_action",
        entity_id=ca_id,
        user_id=UUID(current_user.sub),
    )

    # Fire cascade triggers on status change
    new_status = values.get("status")
    if new_status and old_status and new_status != old_status:
        try:
            await fire_triggers(
                db=db,
                entity_type="corrective_action",
                entity_id=ca_id,
                client_id=client_id,
                old_state=old_status,
                new_state=new_status,
                triggered_by=f"user:{current_user.sub}",
            )
        except Exception:
            logger.exception("Cascade trigger failed for corrective_action %s", ca_id)

    return dict(row._mapping)
