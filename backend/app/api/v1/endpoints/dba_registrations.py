"""DBA Registrations API — CRUD for DBA/trade name registrations."""
from __future__ import annotations

from datetime import date, datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response

router = APIRouter(tags=["dba-registrations"])
global_router = APIRouter(prefix="/dba-registrations", tags=["dba-registrations"])


# ── Schemas ─────────────────────────────────────────────────────────────

class DBACreate(BaseModel):
    dba_name: str
    state: str
    county: Optional[str] = None
    entity_type: Optional[str] = None
    domestic_or_foreign: Optional[str] = None
    filing_date: Optional[date] = None
    expiration_date: Optional[date] = None
    renewal_date: Optional[date] = None
    state_fee: Optional[float] = None
    service_fee: Optional[float] = 100.00
    publication_required: Optional[bool] = False
    notes: Optional[str] = None


class DBAUpdate(BaseModel):
    dba_name: Optional[str] = None
    state: Optional[str] = None
    county: Optional[str] = None
    entity_type: Optional[str] = None
    domestic_or_foreign: Optional[str] = None
    filing_date: Optional[date] = None
    expiration_date: Optional[date] = None
    renewal_date: Optional[date] = None
    state_fee: Optional[float] = None
    service_fee: Optional[float] = None
    status: Optional[str] = None
    publication_required: Optional[bool] = None
    publication_completed: Optional[bool] = None
    notes: Optional[str] = None


# ── Client-scoped endpoints ─────────────────────────────────────────────

@router.get("/clients/{client_id}/dba-registrations")
async def list_client_dbas(
    client_id: UUID,
    status: Optional[str] = None,
    state: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List DBA registrations for a client."""
    conditions = ["d.client_id = :client_id", "d.deleted_at IS NULL"]
    params: dict = {"client_id": str(client_id)}

    if status:
        conditions.append("d.status = :status")
        params["status"] = status.upper()
    if state:
        conditions.append("d.state = :state")
        params["state"] = state.upper()

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM dba_registrations d WHERE {where}"),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    result = await db.execute(text(f"""
        SELECT d.*, c.name AS client_name
        FROM dba_registrations d
        JOIN clients c ON c.id = d.client_id
        WHERE {where}
        ORDER BY d.created_at DESC
        LIMIT :limit OFFSET :offset
    """), params)
    rows = result.mappings().all()
    items = [dict(r) for r in rows]
    return paginated_response(items, total, page, per_page)


@router.post("/clients/{client_id}/dba-registrations")
async def create_dba(
    client_id: UUID,
    body: DBACreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a DBA registration. Auto-looks up fee from state_rules if not provided."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create DBA registrations")
    state_fee = body.state_fee
    publication_required = body.publication_required

    # Auto-lookup fee from state_rules
    if state_fee is None:
        sr = await db.execute(
            text("SELECT dba_fee, dba_publication_required FROM state_rules WHERE state_abbrev = :st"),
            {"st": body.state.upper()},
        )
        rule = sr.mappings().first()
        if rule:
            state_fee = float(rule["dba_fee"]) if rule["dba_fee"] is not None else None
            if body.publication_required is None or body.publication_required is False:
                publication_required = bool(rule["dba_publication_required"])

    total_cost = None
    if state_fee is not None and body.service_fee is not None:
        total_cost = state_fee + body.service_fee

    result = await db.execute(text("""
        INSERT INTO dba_registrations (
            client_id, dba_name, state, county, entity_type, domestic_or_foreign,
            filing_date, expiration_date, renewal_date,
            state_fee, service_fee, total_cost,
            publication_required, notes
        ) VALUES (
            :client_id, :dba_name, :state, :county, :entity_type, :domestic_or_foreign,
            :filing_date, :expiration_date, :renewal_date,
            :state_fee, :service_fee, :total_cost,
            :publication_required, :notes
        ) RETURNING *
    """), {
        "client_id": str(client_id),
        "dba_name": body.dba_name,
        "state": body.state.upper(),
        "county": body.county,
        "entity_type": body.entity_type,
        "domestic_or_foreign": body.domestic_or_foreign,
        "filing_date": body.filing_date,
        "expiration_date": body.expiration_date,
        "renewal_date": body.renewal_date,
        "state_fee": state_fee,
        "service_fee": body.service_fee,
        "total_cost": total_cost,
        "publication_required": publication_required or False,
        "notes": body.notes,
    })
    row = result.mappings().first()
    return dict(row)


@router.put("/clients/{client_id}/dba-registrations/{dba_id}")
async def update_dba(
    client_id: UUID,
    dba_id: UUID,
    body: DBAUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update a DBA registration."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update DBA registrations")
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clauses = []
    params: dict = {"dba_id": str(dba_id), "client_id": str(client_id)}
    for key, value in updates.items():
        set_clauses.append(f"{key} = :{key}")
        params[key] = value
    set_clauses.append("updated_at = NOW()")

    set_sql = ", ".join(set_clauses)
    result = await db.execute(text(f"""
        UPDATE dba_registrations
        SET {set_sql}
        WHERE id = :dba_id AND client_id = :client_id AND deleted_at IS NULL
        RETURNING *
    """), params)
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="DBA registration not found")
    return dict(row)


@router.delete("/clients/{client_id}/dba-registrations/{dba_id}")
async def delete_dba(
    client_id: UUID,
    dba_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft-delete a DBA registration."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete DBA registrations")
    result = await db.execute(text("""
        UPDATE dba_registrations
        SET deleted_at = NOW(), updated_at = NOW()
        WHERE id = :dba_id AND client_id = :client_id AND deleted_at IS NULL
        RETURNING id
    """), {"dba_id": str(dba_id), "client_id": str(client_id)})
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="DBA registration not found")
    return {"deleted": True}


# ── Cross-client endpoint (EASE team view) ──────────────────────────────

@global_router.get("")
async def list_all_dbas(
    status: Optional[str] = None,
    state: Optional[str] = None,
    renewal_before: Optional[date] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Cross-client DBA list (EASE team only), filterable."""
    conditions = ["d.deleted_at IS NULL"]
    params: dict = {}

    if status:
        conditions.append("d.status = :status")
        params["status"] = status.upper()
    if state:
        conditions.append("d.state = :state")
        params["state"] = state.upper()
    if renewal_before:
        conditions.append("d.renewal_date <= :renewal_before")
        params["renewal_before"] = renewal_before

    where = " AND ".join(conditions)
    offset = (page - 1) * per_page
    params["limit"] = per_page
    params["offset"] = offset

    count_result = await db.execute(text(f"""
        SELECT COUNT(*) FROM dba_registrations d WHERE {where}
    """), params)
    total = count_result.scalar() or 0

    result = await db.execute(text(f"""
        SELECT d.*, c.name AS client_name
        FROM dba_registrations d
        JOIN clients c ON c.id = d.client_id
        WHERE {where}
        ORDER BY d.renewal_date ASC NULLS LAST
        LIMIT :limit OFFSET :offset
    """), params)
    rows = result.mappings().all()

    return {
        "data": [dict(r) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
    }
