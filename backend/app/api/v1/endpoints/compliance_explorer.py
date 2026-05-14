"""Compliance Explorer — per-state licensing requirements reference."""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.schemas.common import paginated_response

router = APIRouter(prefix="/compliance-explorer", tags=["compliance-explorer"])


# ── Helper: state name → code map (for brick & mortar keyed by name) ─────
STATE_CODES = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR",
    "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
    "District of Columbia": "DC", "DC": "DC", "Florida": "FL", "Georgia": "GA",
    "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN",
    "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA",
    "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI",
    "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT",
    "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ",
    "New Mexico": "NM", "New York": "NY", "North Carolina": "NC",
    "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR",
    "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC",
    "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT",
    "Vermont": "VT", "Virginia": "VA", "Washington": "WA",
    "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY",
}
CODE_TO_NAME: dict[str, list[str]] = {}
for _name, _code in STATE_CODES.items():
    CODE_TO_NAME.setdefault(_code, []).append(_name)


async def _state_data(db: AsyncSession, state_code: str) -> dict:
    """Return requirements, brick_mortar, and financial_obligations for one state."""
    sc = state_code.upper()

    reqs = await db.execute(
        text("SELECT * FROM state_license_requirements WHERE state_code = :sc ORDER BY license_name"),
        {"sc": sc},
    )
    requirements = [dict(r._mapping) for r in reqs]

    # Brick & mortar uses state_name — look up all possible names for this code
    names = CODE_TO_NAME.get(sc, [sc])
    bm_rows = []
    for name in names:
        res = await db.execute(
            text("SELECT * FROM state_brick_mortar_requirements WHERE state_name = :name ORDER BY requirement"),
            {"name": name},
        )
        bm_rows.extend([dict(r._mapping) for r in res])

    fo = await db.execute(
        text("SELECT * FROM state_financial_obligations WHERE state_code = :sc ORDER BY workflow, license_type"),
        {"sc": sc},
    )
    obligations = [dict(r._mapping) for r in fo]

    return {
        "requirements": requirements,
        "brick_mortar": bm_rows,
        "financial_obligations": obligations,
    }


@router.get("/states")
async def list_states(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """All state codes with available data."""
    count_result = await db.execute(
        text("SELECT COUNT(DISTINCT state_code) FROM state_license_requirements")
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text(
            "SELECT DISTINCT state_code FROM state_license_requirements "
            "ORDER BY state_code LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [r[0] for r in result]
    return paginated_response(items, total, page, per_page)


@router.get("/state/{state_code}")
async def get_state(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Full requirements data for a single state."""
    return await _state_data(db, state_code)


@router.get("/client/{client_id}/report")
async def client_report(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """State-by-state compliance report for a client's licensed states."""
    # Get client name
    client_row = await db.execute(
        text("SELECT name FROM clients WHERE id = :cid AND deleted_at IS NULL"),
        {"cid": str(client_id)},
    )
    client = client_row.first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Get distinct states the client is licensed in
    states_result = await db.execute(
        text("""
            SELECT DISTINCT state FROM company_licenses
            WHERE client_id = :cid AND deleted_at IS NULL
            ORDER BY state
        """),
        {"cid": str(client_id)},
    )
    state_codes = [r[0] for r in states_result if r[0]]

    states = []
    for sc in state_codes:
        data = await _state_data(db, sc)
        states.append({"state_code": sc, **data})

    return {
        "client_name": client[0],
        "states": states,
    }
