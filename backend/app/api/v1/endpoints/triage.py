"""Triage Items API — analyst morning inbox."""
from __future__ import annotations

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.tenant import set_tenant_context_internal
from app.models.command_center import TriageItem
from app.services import audit_service


# ── Pydantic Schemas ──────────────────────────────────────────────────────────

class TriageCreate(BaseModel):
    source_type: str = Field(..., min_length=1, max_length=100)
    source_entity_type: Optional[str] = None
    source_entity_id: Optional[UUID] = None
    title: str = Field(..., min_length=1, max_length=500)
    detail: Optional[str] = None
    severity: Optional[str] = "Medium"
    suggested_action: Optional[str] = None
    suggested_queue_id: Optional[UUID] = None


class TriageAction(BaseModel):
    status: str = "Acknowledged"
    actioned_as: Optional[str] = None


# ── Router ────────────────────────────────────────────────────────────────────

router = APIRouter(prefix="/triage", tags=["triage"])


@router.get("/clients/{client_id}/triage")
async def list_triage_items(
    client_id: UUID,
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    q = select(TriageItem).where(TriageItem.client_id == client_id)
    if status:
        q = q.where(TriageItem.status == status)
    if severity:
        q = q.where(TriageItem.severity == severity)

    total = (await db.execute(select(func.count()).select_from(q.subquery()))).scalar_one()
    rows = (await db.execute(q.order_by(TriageItem.created_at.desc()).offset(offset).limit(limit))).scalars().all()

    return {"items": [_serialize(r) for r in rows], "total": total}


@router.post("/clients/{client_id}/triage", status_code=201)
async def create_triage_item(
    client_id: UUID,
    data: TriageCreate,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    values = data.model_dump(exclude_unset=True)
    obj = TriageItem(client_id=client_id, **values)
    db.add(obj)
    await db.flush()
    try:
        await audit_service.log_activity(db, action="create", entity_type="triage_items", entity_id=str(obj.id), user_id=None, details={})
    except Exception:
        pass
    return _serialize(obj)


@router.patch("/triage/{item_id}/action")
async def action_triage_item(
    item_id: UUID,
    data: TriageAction,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Acknowledge or action a triage item."""
    from datetime import datetime, timezone
    obj = await db.get(TriageItem, item_id)
    if not obj:
        raise HTTPException(404, "Triage item not found")

    obj.status = data.status
    obj.actioned_as = data.actioned_as
    obj.actioned_at = datetime.now(timezone.utc)
    await db.flush()
    try:
        await audit_service.log_activity(db, action="update", entity_type="triage_items", entity_id=str(item_id), user_id=None, details={"status": data.status})
    except Exception:
        pass
    return _serialize(obj)


@router.get("/triage")
async def list_all_triage_items(
    status: Optional[str] = Query("New"),
    severity: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """EASE team view — all triage items across all clients."""
    q = select(TriageItem)
    if status:
        q = q.where(TriageItem.status == status)
    if severity:
        q = q.where(TriageItem.severity == severity)
    rows = (await db.execute(q.order_by(TriageItem.created_at.desc()).limit(limit))).scalars().all()
    return {"items": [_serialize(r) for r in rows], "total": len(rows)}


def _serialize(obj: TriageItem) -> dict:
    return {
        "id": str(obj.id),
        "client_id": str(obj.client_id),
        "source_type": obj.source_type,
        "source_entity_type": obj.source_entity_type,
        "source_entity_id": str(obj.source_entity_id) if obj.source_entity_id else None,
        "title": obj.title,
        "detail": obj.detail,
        "severity": obj.severity,
        "suggested_action": obj.suggested_action,
        "status": obj.status,
        "actioned_as": obj.actioned_as,
        "actioned_at": obj.actioned_at.isoformat() if obj.actioned_at else None,
        "created_at": obj.created_at.isoformat() if obj.created_at else None,
    }


@router.get("")
async def list_all_triage_items(
    status: Optional[str] = Query("New"),
    severity: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Global triage feed — all clients (EASE team only)."""
    from sqlalchemy import text
    conditions = ["deleted_at IS NULL" if hasattr(TriageItem, "deleted_at") else "1=1"]
    params: dict = {}
    if status:
        conditions.append("status = :status")
        params["status"] = status
    if severity:
        conditions.append("severity = :severity")
        params["severity"] = severity
    where = " AND ".join(conditions)
    rows = await db.execute(
        text(
            "SELECT t.id, t.client_id, c.company_name as client_name, "
            "t.source_type, t.source_entity_type, t.source_entity_id, "
            "t.title, t.detail, t.severity, t.suggested_action, "
            "t.status, t.actioned_as, t.actioned_at, t.created_at "
            "FROM triage_items t "
            "JOIN clients c ON c.id = t.client_id "
            "WHERE " + where + " "
            "ORDER BY CASE t.severity WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END, "
            "t.created_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": limit, "offset": offset},
    )
    items = [dict(r._mapping) for r in rows]
    total_row = await db.execute(
        text("SELECT COUNT(*) FROM triage_items t WHERE " + where), params
    )
    total = total_row.scalar_one()
    return {"items": items, "total": total}
