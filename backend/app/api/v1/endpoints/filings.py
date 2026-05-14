"""Unified filings endpoint — MCR, State-Specific, and Secretary of State."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/clients/{client_id}/filings-unified", tags=["filings"])


@router.get("")
async def list_filings_unified(
    client_id: UUID,
    year: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return filings in 3 categories: mcr, state_specific, sos."""
    cid = str(client_id)

    # ── MCR filings ─────────────────────────────────────────────────────
    mcr_conditions = ["client_id = :cid", "deleted_at IS NULL"]
    mcr_params: dict = {"cid": cid}
    if year:
        mcr_conditions.append("year = :year")
        mcr_params["year"] = year
    if status:
        mcr_conditions.append("status = :status")
        mcr_params["status"] = status

    mcr_where = " AND ".join(mcr_conditions)
    mcr_rows = await db.execute(
        text(
            f"SELECT id, period_id, client_id, state_code AS state, license_id, "
            f"license_type, filing_type, status, due_date, filed_date, is_late, "
            f"confirmation_number, owner_user_id, notes, year, quarter, "
            f"created_at, updated_at "
            f"FROM mcr_filings WHERE {mcr_where} ORDER BY due_date ASC NULLS LAST"
        ),
        mcr_params,
    )
    mcr_items = [dict(r._mapping) for r in mcr_rows]

    # ── State-specific filings ──────────────────────────────────────────
    sf_conditions = ["client_id = :cid"]
    sf_params: dict = {"cid": cid}
    if year:
        sf_conditions.append("year = :year")
        sf_params["year"] = year
    if status:
        sf_conditions.append("status = :status")
        sf_params["status"] = status

    sf_where = " AND ".join(sf_conditions)
    sf_rows = await db.execute(
        text(
            f"SELECT id, period_id, client_id, license_name, license_order_id, "
            f"report_name AS filing_type, report_due_date AS due_date, status, "
            f"filed_date, is_late, confirmation_number, owner_user_id, notes, "
            f"year, created_at, updated_at "
            f"FROM state_filings WHERE {sf_where} ORDER BY report_due_date ASC NULLS LAST"
        ),
        sf_params,
    )
    state_items = [dict(r._mapping) for r in sf_rows]

    # ── Secretary of State (from company_license_events) ────────────────
    sos_conditions = ["client_id = :cid"]
    sos_params: dict = {"cid": cid}
    sos_conditions.append(
        "(filing_category = 'SoS' OR event_type ILIKE '%annual report%' "
        "OR event_type ILIKE '%secretary of state%' OR event_type ILIKE '%sos%' "
        "OR event_type ILIKE '%business filing%')"
    )
    if status:
        sos_conditions.append("status = :status")
        sos_params["status"] = status

    sos_where = " AND ".join(sos_conditions)
    sos_rows = await db.execute(
        text(
            f"SELECT id, client_id, license_id, entity_name, jurisdiction AS state, "
            f"registration_number, event_name AS filing_type, event_type, "
            f"event_due_date AS due_date, status, completed_date AS filed_date, "
            f"filing_fee, notes, created_at, updated_at "
            f"FROM company_license_events WHERE {sos_where} "
            f"ORDER BY event_due_date ASC NULLS LAST"
        ),
        sos_params,
    )
    sos_items = [dict(r._mapping) for r in sos_rows]

    return {
        "mcr": mcr_items,
        "state_specific": state_items,
        "sos": sos_items,
        "totals": {
            "mcr": len(mcr_items),
            "state_specific": len(state_items),
            "sos": len(sos_items),
        },
    }
