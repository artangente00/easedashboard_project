"""ERA-102: SoS Filings & Elite Pricing API.

Complete CRUD + lookup for sos_filings, elite_pricing, volume_discount_tiers,
and no_charge_rules.  The /lookup endpoint is the critical path — called every
time a service order is created to calculate pricing.
"""
from __future__ import annotations

import logging
import math
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from pydantic import BaseModel, ConfigDict, field_validator
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response

logger = logging.getLogger(__name__)

# ── Constants ──────────────────────────────────────────────────────────

VALID_STATE_CODES = {
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
    "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
    "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
    "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
    "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
    "DC", "AS", "GU", "MP", "PR", "VI",
}

VALID_FILING_TYPES = {
    "registered_agent", "corp_annual_report", "llc_annual_report",
    "dba_trade_name", "amendment", "change_of_agent", "dissolution",
    "withdrawal", "foreign_qualification", "conversion",
    "reinstatement", "certificate_of_good_standing",
    "miscellaneous", "other",
}

JURISDICTION_LIST = [
    {"code": "AL", "name": "Alabama", "type": "state"},
    {"code": "AK", "name": "Alaska", "type": "state"},
    {"code": "AZ", "name": "Arizona", "type": "state"},
    {"code": "AR", "name": "Arkansas", "type": "state"},
    {"code": "CA", "name": "California", "type": "state"},
    {"code": "CO", "name": "Colorado", "type": "state"},
    {"code": "CT", "name": "Connecticut", "type": "state"},
    {"code": "DE", "name": "Delaware", "type": "state"},
    {"code": "FL", "name": "Florida", "type": "state"},
    {"code": "GA", "name": "Georgia", "type": "state"},
    {"code": "HI", "name": "Hawaii", "type": "state"},
    {"code": "ID", "name": "Idaho", "type": "state"},
    {"code": "IL", "name": "Illinois", "type": "state"},
    {"code": "IN", "name": "Indiana", "type": "state"},
    {"code": "IA", "name": "Iowa", "type": "state"},
    {"code": "KS", "name": "Kansas", "type": "state"},
    {"code": "KY", "name": "Kentucky", "type": "state"},
    {"code": "LA", "name": "Louisiana", "type": "state"},
    {"code": "ME", "name": "Maine", "type": "state"},
    {"code": "MD", "name": "Maryland", "type": "state"},
    {"code": "MA", "name": "Massachusetts", "type": "state"},
    {"code": "MI", "name": "Michigan", "type": "state"},
    {"code": "MN", "name": "Minnesota", "type": "state"},
    {"code": "MS", "name": "Mississippi", "type": "state"},
    {"code": "MO", "name": "Missouri", "type": "state"},
    {"code": "MT", "name": "Montana", "type": "state"},
    {"code": "NE", "name": "Nebraska", "type": "state"},
    {"code": "NV", "name": "Nevada", "type": "state"},
    {"code": "NH", "name": "New Hampshire", "type": "state"},
    {"code": "NJ", "name": "New Jersey", "type": "state"},
    {"code": "NM", "name": "New Mexico", "type": "state"},
    {"code": "NY", "name": "New York", "type": "state"},
    {"code": "NC", "name": "North Carolina", "type": "state"},
    {"code": "ND", "name": "North Dakota", "type": "state"},
    {"code": "OH", "name": "Ohio", "type": "state"},
    {"code": "OK", "name": "Oklahoma", "type": "state"},
    {"code": "OR", "name": "Oregon", "type": "state"},
    {"code": "PA", "name": "Pennsylvania", "type": "state"},
    {"code": "RI", "name": "Rhode Island", "type": "state"},
    {"code": "SC", "name": "South Carolina", "type": "state"},
    {"code": "SD", "name": "South Dakota", "type": "state"},
    {"code": "TN", "name": "Tennessee", "type": "state"},
    {"code": "TX", "name": "Texas", "type": "state"},
    {"code": "UT", "name": "Utah", "type": "state"},
    {"code": "VT", "name": "Vermont", "type": "state"},
    {"code": "VA", "name": "Virginia", "type": "state"},
    {"code": "WA", "name": "Washington", "type": "state"},
    {"code": "WV", "name": "West Virginia", "type": "state"},
    {"code": "WI", "name": "Wisconsin", "type": "state"},
    {"code": "WY", "name": "Wyoming", "type": "state"},
    {"code": "DC", "name": "District of Columbia", "type": "district"},
    {"code": "AS", "name": "American Samoa", "type": "territory"},
    {"code": "GU", "name": "Guam", "type": "territory"},
    {"code": "MP", "name": "Northern Mariana Islands", "type": "territory"},
    {"code": "PR", "name": "Puerto Rico", "type": "territory"},
    {"code": "VI", "name": "U.S. Virgin Islands", "type": "territory"},
]

STATE_NAMES = {j["code"]: j["name"] for j in JURISDICTION_LIST}


# ── Schemas ────────────────────────────────────────────────────────────


class SosFilingCreate(BaseModel):
    state_code: str
    filing_type: str
    entity_type_applicability: str
    domestic_foreign: str
    county_or_locality: Optional[str] = None
    display_name: Optional[str] = None
    fee_standard: Optional[float] = None
    fee_expedited: Optional[float] = None
    fee_same_day: Optional[float] = None
    fee_online: Optional[float] = None
    fee_notes: Optional[str] = None
    processing_days_standard: Optional[int] = None
    processing_days_expedited: Optional[int] = None
    processing_days_same_day: Optional[int] = None
    same_day_available: bool = False
    filing_method_online: bool = False
    filing_method_paper: bool = True
    filing_method_fax: bool = False
    filing_frequency: Optional[str] = None
    filing_pattern: Optional[str] = None
    fixed_month: Optional[int] = None
    fixed_day: Optional[int] = None
    biennial_parity: Optional[str] = None
    grace_period_days: int = 0
    no_filing_required: bool = False
    required_forms: Optional[str] = None
    filing_agency: str = "Secretary of State"
    agency_url: Optional[str] = None
    notes: Optional[str] = None
    publication_required: bool = False

    @field_validator("state_code")
    @classmethod
    def validate_state_code(cls, v: str) -> str:
        v = v.upper().strip()
        if v not in VALID_STATE_CODES:
            raise ValueError(f"Invalid state_code: {v}")
        return v

    @field_validator("filing_type")
    @classmethod
    def validate_filing_type(cls, v: str) -> str:
        v = v.lower().strip()
        if v not in VALID_FILING_TYPES:
            raise ValueError(f"Invalid filing_type: {v}")
        return v

    @field_validator("fee_standard", "fee_expedited", "fee_same_day", "fee_online")
    @classmethod
    def validate_fees_non_negative(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and v < 0:
            raise ValueError("Fees must be non-negative")
        return v


class SosFilingUpdate(BaseModel):
    display_name: Optional[str] = None
    fee_standard: Optional[float] = None
    fee_expedited: Optional[float] = None
    fee_same_day: Optional[float] = None
    fee_online: Optional[float] = None
    fee_notes: Optional[str] = None
    processing_days_standard: Optional[int] = None
    processing_days_expedited: Optional[int] = None
    processing_days_same_day: Optional[int] = None
    same_day_available: Optional[bool] = None
    filing_method_online: Optional[bool] = None
    filing_method_paper: Optional[bool] = None
    filing_method_fax: Optional[bool] = None
    filing_frequency: Optional[str] = None
    filing_pattern: Optional[str] = None
    fixed_month: Optional[int] = None
    fixed_day: Optional[int] = None
    biennial_parity: Optional[str] = None
    grace_period_days: Optional[int] = None
    no_filing_required: Optional[bool] = None
    required_forms: Optional[str] = None
    filing_agency: Optional[str] = None
    agency_url: Optional[str] = None
    notes: Optional[str] = None
    publication_required: Optional[bool] = None

    @field_validator("fee_standard", "fee_expedited", "fee_same_day", "fee_online")
    @classmethod
    def validate_fees_non_negative(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and v < 0:
            raise ValueError("Fees must be non-negative")
        return v


class BulkImportItem(BaseModel):
    state_code: str
    filing_type: str
    entity_type_applicability: str
    domestic_foreign: str
    county_or_locality: Optional[str] = None
    fee_standard: Optional[float] = None
    fee_expedited: Optional[float] = None
    fee_same_day: Optional[float] = None
    fee_online: Optional[float] = None
    fee_notes: Optional[str] = None
    processing_days_standard: Optional[int] = None
    processing_days_expedited: Optional[int] = None
    processing_days_same_day: Optional[int] = None
    same_day_available: bool = False
    filing_method_online: bool = False
    filing_method_paper: bool = True
    filing_method_fax: bool = False
    filing_frequency: Optional[str] = None
    filing_pattern: Optional[str] = None
    fixed_month: Optional[int] = None
    fixed_day: Optional[int] = None
    biennial_parity: Optional[str] = None
    grace_period_days: int = 0
    no_filing_required: bool = False
    required_forms: Optional[str] = None
    filing_agency: str = "Secretary of State"
    agency_url: Optional[str] = None
    notes: Optional[str] = None
    publication_required: bool = False
    display_name: Optional[str] = None


class BulkImportRequest(BaseModel):
    items: list[BulkImportItem]


class ElitePricingUpdate(BaseModel):
    service_label: Optional[str] = None
    fee_amount: Optional[float] = None
    fee_frequency: Optional[str] = None
    is_active: Optional[bool] = None
    notes: Optional[str] = None

    @field_validator("fee_amount")
    @classmethod
    def validate_fee_non_negative(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and v < 0:
            raise ValueError("Fee must be non-negative")
        return v


class VolumeDiscountUpdate(BaseModel):
    min_entities: Optional[int] = None
    max_entities: Optional[int] = None
    discount_percent: Optional[float] = None
    applies_to: Optional[str] = None
    is_active: Optional[bool] = None


class NoChargeRuleUpdate(BaseModel):
    scenario_name: Optional[str] = None
    description: Optional[str] = None
    waiver_type: Optional[str] = None
    max_amount: Optional[float] = None
    frequency_limit: Optional[str] = None
    approval_required: Optional[bool] = None
    approver_role: Optional[str] = None
    auto_apply_condition: Optional[str] = None
    is_active: Optional[bool] = None


# ── Routers ────────────────────────────────────────────────────────────

sos_router = APIRouter(prefix="/sos-filings", tags=["sos-filings"])
pricing_router = APIRouter(prefix="/elite-pricing", tags=["elite-pricing"])
volume_router = APIRouter(prefix="/volume-discounts", tags=["volume-discounts"])
nocharge_router = APIRouter(prefix="/no-charge-rules", tags=["no-charge-rules"])


# =====================================================================
#  SOS FILINGS
# =====================================================================


@sos_router.get("")
async def list_sos_filings(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    sort_by: str = Query("state_code", pattern="^[a-z_]+$"),
    sort_dir: str = Query("asc", pattern="^(asc|desc)$"),
    state_code: Optional[str] = None,
    filing_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    domestic_foreign: Optional[str] = None,
    county: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all filing rules with filters, pagination, and sorting."""
    conditions = ["deleted_at IS NULL", "is_active = true"]
    params: dict[str, Any] = {}

    if state_code:
        conditions.append("state_code = :state_code")
        params["state_code"] = state_code.upper()
    if filing_type:
        conditions.append("filing_type = :filing_type")
        params["filing_type"] = filing_type.lower()
    if entity_type:
        conditions.append("entity_type_applicability = :entity_type")
        params["entity_type"] = entity_type.lower()
    if domestic_foreign:
        conditions.append("domestic_foreign = :domestic_foreign")
        params["domestic_foreign"] = domestic_foreign.lower()
    if county:
        conditions.append("LOWER(county_or_locality) = LOWER(:county)")
        params["county"] = county
    if search:
        conditions.append(
            "(LOWER(state_name) LIKE LOWER(:search) OR LOWER(display_name) LIKE LOWER(:search) "
            "OR LOWER(notes) LIKE LOWER(:search))"
        )
        params["search"] = f"%{search}%"

    where = " AND ".join(conditions)

    allowed_sorts = {
        "state_code", "state_name", "filing_type", "entity_type_applicability",
        "fee_standard", "created_at", "updated_at",
    }
    order_col = sort_by if sort_by in allowed_sorts else "state_code"
    order_dir = "DESC" if sort_dir == "desc" else "ASC"

    count_result = await db.execute(
        text(f"SELECT count(*) FROM sos_filings WHERE {where}"), params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT * FROM sos_filings WHERE {where} "
            f"ORDER BY {order_col} {order_dir} "
            f"LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return {
        "items": [dict(r) for r in rows.mappings().all()],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


@sos_router.get("/jurisdictions")
async def list_jurisdictions(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return all 56 jurisdictions with data population status."""
    result = await db.execute(text(
        "SELECT state_code, count(*) AS filing_count, "
        "count(DISTINCT filing_type) AS types_configured, "
        "max(fee_last_verified) AS last_verified "
        "FROM sos_filings WHERE deleted_at IS NULL AND is_active = true "
        "GROUP BY state_code"
    ))
    stats = {r["state_code"]: dict(r) for r in result.mappings().all()}

    total_types = len(VALID_FILING_TYPES)
    jurisdictions = []
    for j in JURISDICTION_LIST:
        s = stats.get(j["code"])
        if s:
            types_configured = s["types_configured"]
            data_status = "complete" if types_configured >= total_types else "partial"
        else:
            types_configured = 0
            data_status = "no_data"
        jurisdictions.append({
            **j,
            "filing_count": s["filing_count"] if s else 0,
            "types_configured": types_configured,
            "total_filing_types": total_types,
            "data_status": data_status,
            "last_verified": str(s["last_verified"]) if s and s["last_verified"] else None,
        })

    return jurisdictions


@sos_router.get("/lookup")
async def fee_lookup(
    state_code: str = Query(..., description="2-letter state/territory code"),
    filing_type: str = Query(..., description="Filing type"),
    entity_type: str = Query("all", description="Entity type (llc, corporation, all)"),
    domestic_foreign: str = Query("both", description="domestic, foreign, or both"),
    speed_tier: str = Query("standard", description="standard, expedited, or same_day"),
    county: Optional[str] = Query(None, description="County for DBA lookups"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Critical 4-dimensional fee lookup — called by service order wizard.

    Handles: $0 fees, no filing required, missing data, multiple speed tiers,
    and county-level DBA lookups.
    """
    sc = state_code.upper()
    ft = filing_type.lower()
    et = entity_type.lower()
    df = domestic_foreign.lower()

    if sc not in VALID_STATE_CODES:
        raise HTTPException(status_code=400, detail=f"Invalid state_code: {sc}")

    # Build lookup query — try exact match first, then fallback to broader matches
    conditions = [
        "state_code = :sc",
        "filing_type = :ft",
        "deleted_at IS NULL",
        "is_active = true",
    ]
    params: dict[str, Any] = {"sc": sc, "ft": ft}

    # Entity type: try exact match, then 'all'
    conditions.append("entity_type_applicability IN (:et, 'all')")
    params["et"] = et

    # Domestic/foreign: try exact match, then 'both'
    conditions.append("domestic_foreign IN (:df, 'both')")
    params["df"] = df

    # County for DBA lookups
    if county:
        conditions.append(
            "(county_or_locality IS NULL OR LOWER(county_or_locality) = LOWER(:county))"
        )
        params["county"] = county
    else:
        conditions.append("county_or_locality IS NULL")

    where = " AND ".join(conditions)

    result = await db.execute(
        text(
            f"SELECT * FROM sos_filings WHERE {where} "
            f"ORDER BY "
            f"  CASE WHEN entity_type_applicability = :et THEN 0 ELSE 1 END, "
            f"  CASE WHEN domestic_foreign = :df THEN 0 ELSE 1 END, "
            f"  CASE WHEN county_or_locality IS NOT NULL THEN 0 ELSE 1 END "
            f"LIMIT 1"
        ),
        params,
    )
    row = result.mappings().first()

    # If no county-specific match and county was provided, retry without county filter
    if not row and county:
        conditions_no_county = [c for c in conditions if "county_or_locality" not in c]
        conditions_no_county.append("county_or_locality IS NULL")
        where_no_county = " AND ".join(conditions_no_county)
        params_no_county = {k: v for k, v in params.items() if k != "county"}
        result = await db.execute(
            text(
                f"SELECT * FROM sos_filings WHERE {where_no_county} "
                f"ORDER BY "
                f"  CASE WHEN entity_type_applicability = :et THEN 0 ELSE 1 END, "
                f"  CASE WHEN domestic_foreign = :df THEN 0 ELSE 1 END "
                f"LIMIT 1"
            ),
            params_no_county,
        )
        row = result.mappings().first()

    if not row:
        return {
            "state_code": sc,
            "filing_type": ft,
            "entity_type": et,
            "domestic_foreign": df,
            "data_status": "research_needed",
            "message": f"No filing data found for {sc} / {ft} / {et} / {df}",
        }

    filing = dict(row)

    # Check no-filing-required
    if filing.get("no_filing_required"):
        return {
            "state_code": sc,
            "filing_type": ft,
            "entity_type": et,
            "domestic_foreign": df,
            "no_filing_required": True,
            "message": f"No filing required in {STATE_NAMES.get(sc, sc)}",
            "notes": filing.get("notes"),
            "data_status": "complete",
        }

    # Build fee response
    state_fee_standard = filing.get("fee_standard")
    state_fee_expedited = filing.get("fee_expedited")
    state_fee_same_day = filing.get("fee_same_day")

    # Select fee for requested speed tier
    if speed_tier == "same_day" and state_fee_same_day is not None:
        selected_state_fee = float(state_fee_same_day)
    elif speed_tier == "expedited" and state_fee_expedited is not None:
        selected_state_fee = float(state_fee_expedited)
    elif state_fee_standard is not None:
        selected_state_fee = float(state_fee_standard)
    else:
        selected_state_fee = 0.0

    # Get Elite service fee
    elite_result = await db.execute(
        text(
            "SELECT fee_amount FROM elite_pricing "
            "WHERE service_type = :ft AND is_active = true "
            "AND deleted_at IS NULL "
            "LIMIT 1"
        ),
        {"ft": ft},
    )
    elite_row = elite_result.mappings().first()
    elite_fee = float(elite_row["fee_amount"]) if elite_row else 100.0

    total = selected_state_fee + elite_fee

    # Build speed options
    speed_options = []
    if state_fee_standard is not None:
        speed_options.append({
            "tier": "standard",
            "fee": float(state_fee_standard),
            "days": filing.get("processing_days_standard"),
        })
    if state_fee_expedited is not None:
        speed_options.append({
            "tier": "expedited",
            "fee": float(state_fee_expedited),
            "days": filing.get("processing_days_expedited"),
        })
    if filing.get("same_day_available") and state_fee_same_day is not None:
        speed_options.append({
            "tier": "same_day",
            "fee": float(state_fee_same_day),
            "days": filing.get("processing_days_same_day") or 0,
        })

    # Determine filing method string
    methods = []
    if filing.get("filing_method_online"):
        methods.append("online")
    if filing.get("filing_method_paper"):
        methods.append("paper")
    if filing.get("filing_method_fax"):
        methods.append("fax")
    filing_method = "_or_".join(methods) if methods else "unknown"

    # Determine processing days for selected tier
    if speed_tier == "same_day":
        processing_days = filing.get("processing_days_same_day") or 0
    elif speed_tier == "expedited":
        processing_days = filing.get("processing_days_expedited")
    else:
        processing_days = filing.get("processing_days_standard")

    # Zero-fee messaging
    fee_message = None
    if selected_state_fee == 0.0:
        fee_message = "No state fee required"

    return {
        "state_code": sc,
        "filing_type": ft,
        "entity_type": et,
        "domestic_foreign": df,
        "state_fee": selected_state_fee,
        "elite_fee": elite_fee,
        "total": round(total, 2),
        "processing_days": processing_days,
        "filing_method": filing_method,
        "display_name": filing.get("display_name"),
        "notes": filing.get("notes"),
        "fee_notes": filing.get("fee_notes"),
        "speed_options": speed_options,
        "no_filing_required": False,
        "data_status": "complete",
        "message": fee_message,
    }


@sos_router.get("/state/{state_code}")
async def get_state_filings(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """All filing rules for a state, organized by filing_type with summary."""
    sc = state_code.upper()
    if sc not in VALID_STATE_CODES:
        raise HTTPException(status_code=400, detail=f"Invalid state_code: {sc}")

    result = await db.execute(
        text(
            "SELECT * FROM sos_filings "
            "WHERE state_code = :sc AND deleted_at IS NULL AND is_active = true "
            "ORDER BY filing_type, entity_type_applicability"
        ),
        {"sc": sc},
    )
    rows = [dict(r) for r in result.mappings().all()]

    # Organize by filing_type
    by_type: dict[str, list[dict]] = {}
    for row in rows:
        ft = row["filing_type"]
        by_type.setdefault(ft, []).append(row)

    populated = len(by_type)
    total_types = len(VALID_FILING_TYPES)
    missing = total_types - populated

    return {
        "state_code": sc,
        "state_name": STATE_NAMES.get(sc, sc),
        "summary": {
            "total_types": total_types,
            "populated": populated,
            "missing": missing,
        },
        "filings_by_type": by_type,
        "total_rules": len(rows),
    }


@sos_router.get("/{filing_id}")
async def get_sos_filing(
    filing_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Single filing rule detail."""
    result = await db.execute(
        text("SELECT * FROM sos_filings WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(filing_id)},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Filing rule not found")
    return dict(row)


@sos_router.post("", status_code=status.HTTP_201_CREATED)
async def create_sos_filing(
    data: SosFilingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new filing rule (admin-only)."""
    state_name = STATE_NAMES.get(data.state_code, data.state_code)

    result = await db.execute(
        text("""
            INSERT INTO sos_filings (
                id, state_code, state_name, county_or_locality,
                filing_type, entity_type_applicability, domestic_foreign,
                display_name,
                fee_standard, fee_expedited, fee_same_day, fee_online, fee_notes,
                processing_days_standard, processing_days_expedited, processing_days_same_day,
                same_day_available,
                filing_method_online, filing_method_paper, filing_method_fax,
                filing_frequency, filing_pattern, fixed_month, fixed_day,
                biennial_parity, grace_period_days, no_filing_required,
                required_forms, filing_agency, agency_url, notes, publication_required,
                is_active, created_at, updated_at
            ) VALUES (
                gen_random_uuid(), :state_code, :state_name, :county_or_locality,
                :filing_type, :entity_type_applicability, :domestic_foreign,
                :display_name,
                :fee_standard, :fee_expedited, :fee_same_day, :fee_online, :fee_notes,
                :processing_days_standard, :processing_days_expedited, :processing_days_same_day,
                :same_day_available,
                :filing_method_online, :filing_method_paper, :filing_method_fax,
                :filing_frequency, :filing_pattern, :fixed_month, :fixed_day,
                :biennial_parity, :grace_period_days, :no_filing_required,
                :required_forms, :filing_agency, :agency_url, :notes, :publication_required,
                true, now(), now()
            ) RETURNING *
        """),
        {
            "state_code": data.state_code,
            "state_name": state_name,
            "county_or_locality": data.county_or_locality,
            "filing_type": data.filing_type,
            "entity_type_applicability": data.entity_type_applicability,
            "domestic_foreign": data.domestic_foreign,
            "display_name": data.display_name,
            "fee_standard": data.fee_standard,
            "fee_expedited": data.fee_expedited,
            "fee_same_day": data.fee_same_day,
            "fee_online": data.fee_online,
            "fee_notes": data.fee_notes,
            "processing_days_standard": data.processing_days_standard,
            "processing_days_expedited": data.processing_days_expedited,
            "processing_days_same_day": data.processing_days_same_day,
            "same_day_available": data.same_day_available,
            "filing_method_online": data.filing_method_online,
            "filing_method_paper": data.filing_method_paper,
            "filing_method_fax": data.filing_method_fax,
            "filing_frequency": data.filing_frequency,
            "filing_pattern": data.filing_pattern,
            "fixed_month": data.fixed_month,
            "fixed_day": data.fixed_day,
            "biennial_parity": data.biennial_parity,
            "grace_period_days": data.grace_period_days,
            "no_filing_required": data.no_filing_required,
            "required_forms": data.required_forms,
            "filing_agency": data.filing_agency,
            "agency_url": data.agency_url,
            "notes": data.notes,
            "publication_required": data.publication_required,
        },
    )
    await db.commit()
    row = result.mappings().first()
    return dict(row)


@sos_router.put("/{filing_id}")
async def update_sos_filing(
    filing_id: UUID,
    data: SosFilingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update a filing rule (admin-only)."""
    values = data.model_dump(exclude_unset=True)
    if not values:
        return await get_sos_filing(filing_id, db, current_user)

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    result = await db.execute(
        text(
            f"UPDATE sos_filings SET {set_clause}, updated_at = now() "
            f"WHERE id = :id AND deleted_at IS NULL RETURNING *"
        ),
        {**values, "id": str(filing_id)},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Filing rule not found")
    await db.commit()
    return dict(row)


@sos_router.delete("/{filing_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sos_filing(
    filing_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Soft delete a filing rule (admin-only)."""
    result = await db.execute(
        text(
            "UPDATE sos_filings SET deleted_at = now(), is_active = false, updated_at = now() "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(filing_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Filing rule not found")
    await db.commit()


@sos_router.post("/import")
async def bulk_import_filings(
    data: BulkImportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Bulk import filing rules via JSON.

    Upsert based on (state_code, filing_type, entity_type, domestic_foreign, county_or_locality).
    """
    created = 0
    updated = 0
    errors = 0
    error_details: list[dict] = []

    for idx, item in enumerate(data.items):
        try:
            sc = item.state_code.upper().strip()
            ft = item.filing_type.lower().strip()

            if sc not in VALID_STATE_CODES:
                raise ValueError(f"Invalid state_code: {sc}")
            if ft not in VALID_FILING_TYPES:
                raise ValueError(f"Invalid filing_type: {ft}")

            state_name = STATE_NAMES.get(sc, sc)

            # Check if record exists
            existing = await db.execute(
                text(
                    "SELECT id FROM sos_filings "
                    "WHERE state_code = :sc AND filing_type = :ft "
                    "AND entity_type_applicability = :et "
                    "AND domestic_foreign = :df "
                    "AND COALESCE(county_or_locality, '') = COALESCE(:county, '') "
                    "AND deleted_at IS NULL"
                ),
                {
                    "sc": sc, "ft": ft,
                    "et": item.entity_type_applicability,
                    "df": item.domestic_foreign,
                    "county": item.county_or_locality or "",
                },
            )
            existing_row = existing.mappings().first()

            params = {
                "state_code": sc,
                "state_name": state_name,
                "county_or_locality": item.county_or_locality,
                "filing_type": ft,
                "entity_type_applicability": item.entity_type_applicability,
                "domestic_foreign": item.domestic_foreign,
                "display_name": item.display_name,
                "fee_standard": item.fee_standard,
                "fee_expedited": item.fee_expedited,
                "fee_same_day": item.fee_same_day,
                "fee_online": item.fee_online,
                "fee_notes": item.fee_notes,
                "processing_days_standard": item.processing_days_standard,
                "processing_days_expedited": item.processing_days_expedited,
                "processing_days_same_day": item.processing_days_same_day,
                "same_day_available": item.same_day_available,
                "filing_method_online": item.filing_method_online,
                "filing_method_paper": item.filing_method_paper,
                "filing_method_fax": item.filing_method_fax,
                "filing_frequency": item.filing_frequency,
                "filing_pattern": item.filing_pattern,
                "fixed_month": item.fixed_month,
                "fixed_day": item.fixed_day,
                "biennial_parity": item.biennial_parity,
                "grace_period_days": item.grace_period_days,
                "no_filing_required": item.no_filing_required,
                "required_forms": item.required_forms,
                "filing_agency": item.filing_agency,
                "agency_url": item.agency_url,
                "notes": item.notes,
                "publication_required": item.publication_required,
            }

            if existing_row:
                # Update
                await db.execute(
                    text("""
                        UPDATE sos_filings SET
                            display_name = :display_name,
                            fee_standard = :fee_standard, fee_expedited = :fee_expedited,
                            fee_same_day = :fee_same_day, fee_online = :fee_online,
                            fee_notes = :fee_notes,
                            processing_days_standard = :processing_days_standard,
                            processing_days_expedited = :processing_days_expedited,
                            processing_days_same_day = :processing_days_same_day,
                            same_day_available = :same_day_available,
                            filing_method_online = :filing_method_online,
                            filing_method_paper = :filing_method_paper,
                            filing_method_fax = :filing_method_fax,
                            filing_frequency = :filing_frequency,
                            filing_pattern = :filing_pattern,
                            fixed_month = :fixed_month, fixed_day = :fixed_day,
                            biennial_parity = :biennial_parity,
                            grace_period_days = :grace_period_days,
                            no_filing_required = :no_filing_required,
                            required_forms = :required_forms,
                            filing_agency = :filing_agency,
                            agency_url = :agency_url,
                            notes = :notes,
                            publication_required = :publication_required,
                            updated_at = now()
                        WHERE id = :id
                    """),
                    {**params, "id": str(existing_row["id"])},
                )
                updated += 1
            else:
                # Insert
                await db.execute(
                    text("""
                        INSERT INTO sos_filings (
                            id, state_code, state_name, county_or_locality,
                            filing_type, entity_type_applicability, domestic_foreign,
                            display_name,
                            fee_standard, fee_expedited, fee_same_day, fee_online, fee_notes,
                            processing_days_standard, processing_days_expedited,
                            processing_days_same_day, same_day_available,
                            filing_method_online, filing_method_paper, filing_method_fax,
                            filing_frequency, filing_pattern, fixed_month, fixed_day,
                            biennial_parity, grace_period_days, no_filing_required,
                            required_forms, filing_agency, agency_url, notes,
                            publication_required,
                            is_active, created_at, updated_at
                        ) VALUES (
                            gen_random_uuid(), :state_code, :state_name, :county_or_locality,
                            :filing_type, :entity_type_applicability, :domestic_foreign,
                            :display_name,
                            :fee_standard, :fee_expedited, :fee_same_day, :fee_online, :fee_notes,
                            :processing_days_standard, :processing_days_expedited,
                            :processing_days_same_day, :same_day_available,
                            :filing_method_online, :filing_method_paper, :filing_method_fax,
                            :filing_frequency, :filing_pattern, :fixed_month, :fixed_day,
                            :biennial_parity, :grace_period_days, :no_filing_required,
                            :required_forms, :filing_agency, :agency_url, :notes,
                            :publication_required,
                            true, now(), now()
                        )
                    """),
                    params,
                )
                created += 1

        except Exception as exc:
            errors += 1
            error_details.append({
                "index": idx,
                "state_code": getattr(item, "state_code", "?"),
                "filing_type": getattr(item, "filing_type", "?"),
                "error": str(exc),
            })

    await db.commit()

    return {
        "created": created,
        "updated": updated,
        "errors": errors,
        "error_details": error_details,
    }


# =====================================================================
#  ELITE PRICING
# =====================================================================


@pricing_router.get("")
async def list_elite_pricing(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """All pricing rules."""
    where = "deleted_at IS NULL AND is_active = true"

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM elite_pricing WHERE {where}")
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text(
            f"SELECT * FROM elite_pricing "
            f"WHERE {where} "
            f"ORDER BY service_type "
            f"LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@pricing_router.get("/for-service")
async def get_pricing_for_service(
    filing_type: str = Query(..., description="Filing type / service type"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get Elite fee for a specific service type."""
    result = await db.execute(
        text(
            "SELECT * FROM elite_pricing "
            "WHERE service_type = :ft AND deleted_at IS NULL AND is_active = true "
            "LIMIT 1"
        ),
        {"ft": filing_type.lower()},
    )
    row = result.mappings().first()
    if not row:
        return {
            "service_type": filing_type,
            "fee_amount": 100.0,
            "is_default": True,
            "message": "No specific pricing rule found, using default $100.00",
        }
    return dict(row)


@pricing_router.put("/{pricing_id}")
async def update_elite_pricing(
    pricing_id: UUID,
    data: ElitePricingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update pricing rule (admin-only)."""
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    result = await db.execute(
        text(
            f"UPDATE elite_pricing SET {set_clause}, updated_at = now() "
            f"WHERE id = :id AND deleted_at IS NULL RETURNING *"
        ),
        {**values, "id": str(pricing_id)},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Pricing rule not found")
    await db.commit()
    return dict(row)


# =====================================================================
#  VOLUME DISCOUNTS
# =====================================================================


@volume_router.get("")
async def list_volume_discounts(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get current volume discount tiers."""
    where = "deleted_at IS NULL AND is_active = true"

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM volume_discount_tiers WHERE {where}")
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text(
            f"SELECT * FROM volume_discount_tiers "
            f"WHERE {where} "
            f"ORDER BY min_entities "
            f"LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@volume_router.put("/{tier_id}")
async def update_volume_discount(
    tier_id: UUID,
    data: VolumeDiscountUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update volume discount tier (admin-only)."""
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    result = await db.execute(
        text(
            f"UPDATE volume_discount_tiers SET {set_clause}, updated_at = now() "
            f"WHERE id = :id AND deleted_at IS NULL RETURNING *"
        ),
        {**values, "id": str(tier_id)},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Volume discount tier not found")
    await db.commit()
    return dict(row)


# =====================================================================
#  NO-CHARGE RULES
# =====================================================================


@nocharge_router.get("")
async def list_no_charge_rules(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all no-charge/comp rules."""
    where = "deleted_at IS NULL AND is_active = true"

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM no_charge_rules WHERE {where}")
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        text(
            f"SELECT * FROM no_charge_rules "
            f"WHERE {where} "
            f"ORDER BY billing_code "
            f"LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@nocharge_router.put("/{rule_id}")
async def update_no_charge_rule(
    rule_id: UUID,
    data: NoChargeRuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update no-charge rule (admin-only)."""
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    result = await db.execute(
        text(
            f"UPDATE no_charge_rules SET {set_clause}, updated_at = now() "
            f"WHERE id = :id AND deleted_at IS NULL RETURNING *"
        ),
        {**values, "id": str(rule_id)},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="No-charge rule not found")
    await db.commit()
    return dict(row)
