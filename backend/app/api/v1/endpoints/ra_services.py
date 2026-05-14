"""RA Services API — CRUD for Registered Agent services."""
from __future__ import annotations

import logging
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ra-services", tags=["ra-services"])


# ── Schemas ─────────────────────────────────────────────────────────────


class RAServiceCreate(BaseModel):
    client_id: str
    entity_name: str
    entity_type: str
    jurisdiction: str
    domestic_or_foreign: str
    started_ra_on: date
    next_billing_date: date
    provider_cost: Optional[float] = 45.00
    elite_margin: Optional[float] = 80.00
    client_annual_fee: Optional[float] = 125.00
    billing_cycle: Optional[str] = "ANNUAL"
    billing_anchor_type: Optional[str] = "ANNIVERSARY"
    billing_anchor_value: Optional[str] = None
    status: Optional[str] = "PENDING"
    filing_type: Optional[str] = "PERIODIC_REPORT"
    dba_name: Optional[str] = None
    expedite_level: Optional[str] = "STANDARD"
    delivery_method: Optional[str] = "ONLINE"
    notes: Optional[str] = None
    task_id: Optional[str] = None


class RAServiceUpdate(BaseModel):
    entity_name: Optional[str] = None
    entity_type: Optional[str] = None
    jurisdiction: Optional[str] = None
    domestic_or_foreign: Optional[str] = None
    provider_cost: Optional[float] = None
    elite_margin: Optional[float] = None
    client_annual_fee: Optional[float] = None
    billing_cycle: Optional[str] = None
    started_ra_on: Optional[date] = None
    billing_anchor_type: Optional[str] = None
    billing_anchor_value: Optional[str] = None
    next_billing_date: Optional[date] = None
    status: Optional[str] = None
    filing_type: Optional[str] = None
    dba_name: Optional[str] = None
    expedite_level: Optional[str] = None
    delivery_method: Optional[str] = None
    notes: Optional[str] = None
    task_id: Optional[str] = None


# ── Helpers ──────────────────────────────────────────────────────────────


def _service_row_to_dict(row: dict) -> dict:
    """Shape a raw DB row into the response format with nested clients object."""
    d = dict(row)
    d["clients"] = {
        "id": str(d.pop("client_db_id", d.get("client_id"))),
        "name": d.pop("client_name", None),
    }
    return d


# ── Endpoints ───────────────────────────────────────────────────────────


@router.get("")
async def list_ra_services(
    client_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List RA services (unified read).

    Post-T2 (migration 099), `registered_agents` is the master per-(client,
    state) record and `registered_agent_services` is the billing lifecycle
    record for EASE-provided RAs. Every EASE service SHOULD have a matching
    ra_assignment via the service_id FK.

    This query:
      - Starts from registered_agent_services (billing-authoritative)
      - LEFT JOINs registered_agents via service_id so SoS/renewal metadata
        (ra.renewal_date, ra.entity_type, ra.entity_status) comes through
      - Defense-in-depth: filter out any ras row where the linked
        ra_assignment has provider_type != 'EASE' (shouldn't happen, but
        guards against bad data)
      - Existing billing_items lateral join is unchanged
    """
    conditions = ["ras.deleted_at IS NULL"]
    # Defense-in-depth. If the linked ra_assignment exists, it must be EASE.
    # Orphan ra_service rows (no matching ra_assignment) are still surfaced so
    # operators can see + triage them.
    conditions.append("(ra_link.id IS NULL OR ra_link.provider_type = 'EASE')")
    params: dict = {}

    if client_id:
        conditions.append("ras.client_id = :client_id")
        params["client_id"] = client_id
    if status:
        conditions.append("ras.status = :status")
        params["status"] = status

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"""
            SELECT COUNT(*)
            FROM registered_agent_services ras
            LEFT JOIN registered_agents ra_link
                ON ra_link.service_id = ras.ra_service_id
                AND ra_link.deleted_at IS NULL
            WHERE {where}
        """),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    result = await db.execute(
        text(f"""
            SELECT
                ras.*,
                c.id   AS client_db_id,
                c.name AS client_name,
                ra_link.renewal_date     AS ra_renewal_date,
                ra_link.entity_type      AS ra_entity_type,
                ra_link.entity_status    AS ra_entity_status,
                ra_link.provider_type    AS ra_provider_type,
                ra_link.id IS NULL       AS is_orphaned,
                latest_bi.billing_status
            FROM registered_agent_services ras
            LEFT JOIN clients c ON c.id = ras.client_id
            LEFT JOIN registered_agents ra_link
                ON ra_link.service_id = ras.ra_service_id
                AND ra_link.deleted_at IS NULL
            LEFT JOIN LATERAL (
                SELECT billing_status
                FROM billing_items
                WHERE ra_service_id = ras.ra_service_id
                  AND billing_status IS NOT NULL
                ORDER BY created_at DESC
                LIMIT 1
            ) latest_bi ON true
            WHERE {where}
            ORDER BY ras.created_at DESC
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    items = [_service_row_to_dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.get("/{ra_service_id}")
async def get_ra_service(
    ra_service_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get a single RA service with client info and billing items."""
    result = await db.execute(
        text("""
            SELECT
                ras.*,
                c.id   AS client_db_id,
                c.name AS client_name
            FROM registered_agent_services ras
            LEFT JOIN clients c ON c.id = ras.client_id
            WHERE ras.ra_service_id = :id
              AND ras.deleted_at IS NULL
        """),
        {"id": ra_service_id},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="RA service not found")

    service = _service_row_to_dict(row)

    # Fetch billing items for this service (RA_ANNUAL type)
    bi_result = await db.execute(
        text("""
            SELECT *
            FROM billing_items
            WHERE ra_service_id = :id
              AND type = 'RA_ANNUAL'
            ORDER BY created_at DESC
        """),
        {"id": ra_service_id},
    )
    service["billing_items"] = [dict(r) for r in bi_result.mappings().all()]

    return service


@router.post("", status_code=201)
async def create_ra_service(
    body: RAServiceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new RA service."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create RA services")
    # CTE collapses INSERT RETURNING + client name lookup into a single round-trip.
    result = await db.execute(
        text("""
            WITH ins AS (
                INSERT INTO registered_agent_services
                    (client_id, entity_name, entity_type, jurisdiction,
                     domestic_or_foreign, provider_cost, elite_margin,
                     client_annual_fee, billing_cycle, started_ra_on,
                     billing_anchor_type, billing_anchor_value, next_billing_date,
                     status, filing_type, dba_name, expedite_level,
                     delivery_method, notes, task_id)
                VALUES
                    (:client_id, :entity_name, :entity_type, :jurisdiction,
                     :domestic_or_foreign, :provider_cost, :elite_margin,
                     :client_annual_fee, :billing_cycle, :started_ra_on,
                     :billing_anchor_type, :billing_anchor_value, :next_billing_date,
                     :status, :filing_type, :dba_name, :expedite_level,
                     :delivery_method, :notes, :task_id)
                RETURNING *
            )
            SELECT ins.*, c.name AS _client_name
            FROM ins
            LEFT JOIN clients c ON c.id = ins.client_id
        """),
        {
            "client_id": body.client_id,
            "entity_name": body.entity_name,
            "entity_type": body.entity_type,
            "jurisdiction": body.jurisdiction,
            "domestic_or_foreign": body.domestic_or_foreign,
            "provider_cost": body.provider_cost,
            "elite_margin": body.elite_margin,
            "client_annual_fee": body.client_annual_fee,
            "billing_cycle": body.billing_cycle,
            "started_ra_on": body.started_ra_on,
            "billing_anchor_type": body.billing_anchor_type,
            "billing_anchor_value": body.billing_anchor_value,
            "next_billing_date": body.next_billing_date,
            "status": body.status,
            "filing_type": body.filing_type,
            "dba_name": body.dba_name,
            "expedite_level": body.expedite_level,
            "delivery_method": body.delivery_method,
            "notes": body.notes,
            "task_id": body.task_id,
        },
    )
    await db.commit()
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create RA service")

    service = dict(row)
    client_name = service.pop("_client_name", None)
    service["clients"] = (
        {"id": str(service["client_id"]), "name": client_name}
        if client_name
        else None
    )
    return service


@router.patch("/{ra_service_id}")
async def update_ra_service(
    ra_service_id: str,
    body: RAServiceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update an RA service. Only provided fields are updated."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update RA services")
    # Check service exists
    existing = await db.execute(
        text("""
            SELECT * FROM registered_agent_services
            WHERE ra_service_id = :id AND deleted_at IS NULL
        """),
        {"id": ra_service_id},
    )
    if not existing.mappings().first():
        raise HTTPException(status_code=404, detail="RA service not found")

    # Build SET clause from provided fields only
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_parts = []
    params: dict = {"id": ra_service_id}
    for key, value in updates.items():
        set_parts.append(f"{key} = :{key}")
        params[key] = value

    set_parts.append("updated_at = NOW()")
    set_clause = ", ".join(set_parts)

    # CTE collapses UPDATE RETURNING + client name lookup into a single round-trip.
    result = await db.execute(
        text(f"""
            WITH upd AS (
                UPDATE registered_agent_services
                SET {set_clause}
                WHERE ra_service_id = :id AND deleted_at IS NULL
                RETURNING *
            )
            SELECT upd.*, c.name AS _client_name
            FROM upd
            LEFT JOIN clients c ON c.id = upd.client_id
        """),
        params,
    )
    await db.commit()
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to update RA service")

    service = dict(row)
    client_name = service.pop("_client_name", None)
    service["clients"] = (
        {"id": str(service["client_id"]), "name": client_name}
        if client_name
        else None
    )
    return service


@router.delete("/{ra_service_id}")
async def delete_ra_service(
    ra_service_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft-delete an RA service (sets deleted_at)."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete RA services")
    # Check exists
    existing = await db.execute(
        text("""
            SELECT ra_service_id FROM registered_agent_services
            WHERE ra_service_id = :id AND deleted_at IS NULL
        """),
        {"id": ra_service_id},
    )
    if not existing.mappings().first():
        raise HTTPException(status_code=404, detail="RA service not found")

    # Check for billing items on invoices
    bi_check = await db.execute(
        text("""
            SELECT billing_item_id FROM billing_items
            WHERE ra_service_id = :id AND invoice_id IS NOT NULL
        """),
        {"id": ra_service_id},
    )
    if bi_check.mappings().all():
        raise HTTPException(
            status_code=400,
            detail="Cannot delete RA service with billing items on invoices. Cancel the service instead.",
        )

    await db.execute(
        text("""
            UPDATE registered_agent_services
            SET deleted_at = NOW(), updated_at = NOW()
            WHERE ra_service_id = :id
        """),
        {"id": ra_service_id},
    )
    await db.commit()
    return {"success": True}
