"""State Rules API — fee lookups, deadline calculation, state data."""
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
from app.core.tenant import set_tenant_context_internal
from app.schemas.common import paginated_response
from app.services.deadline_engine import calculate_next_deadline

router = APIRouter(prefix="/state-rules", tags=["state-rules"])


# ── Schemas ─────────────────────────────────────────────────────────────

class DeadlineRequest(BaseModel):
    state: str
    entity_type: str
    formation_date: date
    fiscal_year_end_month: Optional[int] = None
    domestic_or_foreign: str = "DOMESTIC"


class FeeLookupRequest(BaseModel):
    state: str
    entity_type: str
    domestic_or_foreign: str = "DOMESTIC"
    service_type: str  # amendment, change_of_agent, dissolution, withdrawal


# ── Endpoints ───────────────────────────────────────────────────────────

@router.get("")
async def list_state_rules(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all state rules (for dropdowns, fee lookups)."""
    count_result = await db.execute(text("SELECT COUNT(*) FROM state_rules"))
    total = count_result.scalar()

    offset = (page - 1) * per_page
    result = await db.execute(
        text("SELECT * FROM state_rules ORDER BY state ASC LIMIT :limit OFFSET :offset"),
        {"limit": per_page, "offset": offset},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.get("/{state_abbrev}")
async def get_state_rule(
    state_abbrev: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get full detail for a single state."""
    result = await db.execute(
        text("SELECT * FROM state_rules WHERE state_abbrev = :abbrev"),
        {"abbrev": state_abbrev.upper()},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail=f"State {state_abbrev} not found")
    return dict(row)


@router.post("/calculate-deadline")
async def calculate_deadline(
    body: DeadlineRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Calculate the next filing deadline for a state/entity."""
    result = await calculate_next_deadline(
        db,
        state_abbrev=body.state,
        entity_type=body.entity_type,
        formation_date=body.formation_date,
        fiscal_year_end_month=body.fiscal_year_end_month,
        domestic_or_foreign=body.domestic_or_foreign,
    )
    return {
        "deadline": result.deadline.isoformat() if result.deadline else None,
        "pattern": result.pattern,
        "frequency": result.frequency,
        "fee": result.fee,
        "notes": result.notes,
        "revenue_based_fee": result.revenue_based_fee,
        "no_report": result.no_report,
    }


@router.post("/lookup-fee")
async def lookup_fee(
    body: FeeLookupRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Look up fees for a specific service type in a state."""
    result = await db.execute(
        text("SELECT * FROM state_rules WHERE state_abbrev = :abbrev"),
        {"abbrev": body.state.upper()},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail=f"State {body.state} not found")

    is_llc = body.entity_type.upper() in ("LLC", "L.L.C.")
    is_domestic = body.domestic_or_foreign.upper() == "DOMESTIC"

    entity_prefix = "llc" if is_llc else "corp"
    dom_prefix = "domestic" if is_domestic else "foreign"

    service_type = body.service_type.lower()
    valid_services = ["amendment", "change_of_agent", "dissolution", "withdrawal"]
    if service_type not in valid_services:
        raise HTTPException(status_code=400, detail=f"service_type must be one of {valid_services}")

    fee_text_col = f"{service_type}_{entity_prefix}_{dom_prefix}_text"
    fee_text = row.get(fee_text_col)

    # Also return the annual report fee
    fee_col = f"{entity_prefix}_{'dom' if is_domestic else 'for'}_fee"
    annual_fee = float(row[fee_col]) if row[fee_col] is not None else None

    return {
        "fee_text": fee_text,
        "annual_report_fee": annual_fee,
        "notes": row["deadline_notes"],
        "state": body.state.upper(),
        "entity_type": body.entity_type,
        "service_type": service_type,
    }
