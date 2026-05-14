"""Licensing Programs API — one per client, master licensing engagement record."""
from __future__ import annotations

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.tenant import set_tenant_context_internal
from app.models.command_center import LicensingProgram
from app.services import audit_service

router = APIRouter(prefix="/licensing-programs", tags=["licensing-programs"])


@router.get("/clients/{client_id}/licensing-program")
async def get_licensing_program(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    row = (await db.execute(
        select(LicensingProgram).where(LicensingProgram.client_id == client_id)
    )).scalar_one_or_none()
    if not row:
        raise HTTPException(404, "Licensing program not found for this client")
    return _serialize(row)


@router.post("/clients/{client_id}/licensing-program", status_code=201)
async def create_licensing_program(
    client_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    existing = (await db.execute(
        select(LicensingProgram).where(LicensingProgram.client_id == client_id)
    )).scalar_one_or_none()
    if existing:
        raise HTTPException(409, "Licensing program already exists for this client. Use PATCH to update.")

    allowed = {
        "target_states", "active_states", "pending_states", "program_status",
        "service_tier", "licensing_health", "total_licenses", "open_obligations",
        "next_critical_deadline", "renewal_window_open", "last_program_review",
        "assigned_analyst_id", "notes",
    }
    obj = LicensingProgram(client_id=client_id, **{k: v for k, v in body.items() if k in allowed})
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    try:
        await audit_service.log_activity(db, action="create", entity_type="licensing_programs", entity_id=str(obj.id), user_id=None, details={})
    except Exception:
        pass
    return _serialize(obj)


@router.patch("/clients/{client_id}/licensing-program")
async def update_licensing_program(
    client_id: UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    obj = (await db.execute(
        select(LicensingProgram).where(LicensingProgram.client_id == client_id)
    )).scalar_one_or_none()
    if not obj:
        raise HTTPException(404, "Licensing program not found")

    allowed = {
        "target_states", "active_states", "pending_states", "program_status",
        "service_tier", "licensing_health", "total_licenses", "open_obligations",
        "next_critical_deadline", "renewal_window_open", "last_program_review",
        "assigned_analyst_id", "notes",
    }
    for k, v in body.items():
        if k in allowed:
            setattr(obj, k, v)
    await db.flush()
    try:
        await audit_service.log_activity(db, action="update", entity_type="licensing_programs", entity_id=str(obj.id), user_id=None, details={})
    except Exception:
        pass
    return _serialize(obj)


def _serialize(obj: LicensingProgram) -> dict:
    return {
        "id": str(obj.id),
        "client_id": str(obj.client_id),
        "target_states": obj.target_states or [],
        "active_states": obj.active_states or [],
        "pending_states": obj.pending_states or [],
        "program_status": obj.program_status,
        "service_tier": obj.service_tier,
        "licensing_health": obj.licensing_health,
        "total_licenses": obj.total_licenses,
        "open_obligations": obj.open_obligations,
        "next_critical_deadline": str(obj.next_critical_deadline) if obj.next_critical_deadline else None,
        "renewal_window_open": obj.renewal_window_open,
        "last_program_review": str(obj.last_program_review) if obj.last_program_review else None,
        "assigned_analyst_id": str(obj.assigned_analyst_id) if obj.assigned_analyst_id else None,
        "notes": obj.notes,
        "created_at": obj.created_at.isoformat() if obj.created_at else None,
        "updated_at": obj.updated_at.isoformat() if obj.updated_at else None,
    }


@router.get("")
async def list_all_licensing_programs(
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Global licensing programs — all clients (EASE team only)."""
    from sqlalchemy import text
    rows = await db.execute(text("""
        SELECT
            lp.id, lp.client_id, c.company_name as client_name,
            c.status as client_status, lp.service_tier,
            lp.target_states, lp.active_states, lp.pending_states,
            lp.program_status, lp.licensing_health,
            lp.total_licenses, lp.open_obligations,
            lp.next_critical_deadline, lp.renewal_window_open,
            lp.last_program_review, lp.assigned_analyst_id,
            lp.notes, lp.created_at,
            (SELECT COUNT(*) FROM company_license_orders clo
             WHERE clo.client_id = lp.client_id
               AND clo.status NOT IN ('Completed','Cancelled','Withdrawn')
               AND clo.deleted_at IS NULL) AS active_orders,
            (SELECT COUNT(*) FROM obligations o
             WHERE o.client_id = lp.client_id
               AND o.compliance_status NOT IN ('Fulfilled','Waived')
               AND o.deleted_at IS NULL) AS open_obligations_live,
            (SELECT COUNT(*) FROM company_licenses cl
             WHERE cl.client_id = lp.client_id
               AND cl.status = 'ACTIVE'
               AND cl.deleted_at IS NULL) AS active_license_count
        FROM licensing_programs lp
        JOIN clients c ON c.id = lp.client_id
        WHERE c.deleted_at IS NULL
        ORDER BY c.company_name
    """))
    items = []
    for r in rows:
        d = dict(r._mapping)
        d["target_states"] = d.get("target_states") or []
        d["active_states"] = d.get("active_states") or []
        d["pending_states"] = d.get("pending_states") or []
        d["next_critical_deadline"] = str(d["next_critical_deadline"]) if d["next_critical_deadline"] else None
        d["last_program_review"] = str(d["last_program_review"]) if d["last_program_review"] else None
        d["id"] = str(d["id"])
        d["client_id"] = str(d["client_id"])
        d["assigned_analyst_id"] = str(d["assigned_analyst_id"]) if d["assigned_analyst_id"] else None
        items.append(d)
    return {"items": items, "total": len(items)}
