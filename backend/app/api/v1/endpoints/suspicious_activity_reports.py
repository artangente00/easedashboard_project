"""SAR Tracker — CRUD endpoints for suspicious_activity_reports."""

from __future__ import annotations

import logging
import math
import uuid as _uuid
from datetime import date, datetime
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/clients/{client_id}/suspicious-activity",
    tags=["suspicious-activity-reports"],
)

# ── Explicit column list (original + 030 fields) ─────────────────────

_SAR_COLS = """
    id,
    client_id,
    loan_number,
    date_of_suspicious_activity,
    suspect_names,
    property_state,
    reported_by_id,
    type_of_activity,
    amount_involved,
    narrative_summary,
    sar_filed,
    sar_required,
    date_sar_filed,
    sar_id_number,
    sar_filing_confirmation_number,
    sar_deadline,
    sar_status,
    created_by_id,
    created_at,
    updated_at,
    -- 030 SAR Tracker fields
    channel,
    detection_source,
    risk_rating,
    sar_category,
    red_flags,
    investigator_id,
    investigation_status,
    no_filing_rationale,
    co_review_date,
    co_reviewer_id,
    second_level_review,
    second_level_reviewer_id,
    second_level_review_date,
    delay_justification,
    narrative_quality_check,
    five_ws_confirmed,
    confidentiality_acknowledged,
    management_notified,
    management_notified_date,
    board_reporting_period,
    repeat_actor_flag,
    is_continuing_activity,
    parent_sar_id,
    continuing_activity_period_start,
    continuing_activity_period_end,
    fincen_bsa_id,
    three14a_tie_in,
    three14a_reference,
    broker_lo_name,
    detection_date
""".strip()


# ── Schemas ───────────────────────────────────────────────────────────

class SARCreate(BaseModel):
    loan_number: Optional[str] = None
    date_of_suspicious_activity: str  # ISO datetime string; stored as TIMESTAMPTZ
    suspect_names: Optional[str] = None
    property_state: Optional[str] = None
    reported_by_id: Optional[UUID] = None
    type_of_activity: Optional[list[str]] = None
    amount_involved: Optional[float] = None
    narrative_summary: str
    sar_filed: bool = False
    sar_required: Optional[bool] = None
    date_sar_filed: Optional[str] = None
    sar_id_number: Optional[str] = None
    sar_filing_confirmation_number: Optional[str] = None
    sar_deadline: str  # ISO datetime string
    sar_status: str = "open"
    # 030 fields
    channel: Optional[str] = None
    detection_source: Optional[str] = None
    risk_rating: Optional[str] = None
    sar_category: Optional[str] = None
    red_flags: Optional[list[str]] = None
    investigator_id: Optional[UUID] = None
    investigation_status: Optional[str] = "open"
    no_filing_rationale: Optional[str] = None
    co_review_date: Optional[str] = None
    co_reviewer_id: Optional[UUID] = None
    second_level_review: Optional[bool] = False
    second_level_reviewer_id: Optional[UUID] = None
    second_level_review_date: Optional[str] = None
    delay_justification: Optional[str] = None
    narrative_quality_check: Optional[bool] = False
    five_ws_confirmed: Optional[bool] = False
    confidentiality_acknowledged: Optional[bool] = False
    management_notified: Optional[bool] = False
    management_notified_date: Optional[str] = None
    board_reporting_period: Optional[str] = None
    repeat_actor_flag: Optional[bool] = False
    is_continuing_activity: Optional[bool] = False
    parent_sar_id: Optional[str] = None
    continuing_activity_period_start: Optional[str] = None
    continuing_activity_period_end: Optional[str] = None
    fincen_bsa_id: Optional[str] = None
    three14a_tie_in: Optional[bool] = False
    three14a_reference: Optional[str] = None
    broker_lo_name: Optional[str] = None
    detection_date: Optional[str] = None


class SARUpdate(BaseModel):
    loan_number: Optional[str] = None
    date_of_suspicious_activity: Optional[str] = None
    suspect_names: Optional[str] = None
    property_state: Optional[str] = None
    reported_by_id: Optional[UUID] = None
    type_of_activity: Optional[list[str]] = None
    amount_involved: Optional[float] = None
    narrative_summary: Optional[str] = None
    sar_filed: Optional[bool] = None
    sar_required: Optional[bool] = None
    date_sar_filed: Optional[str] = None
    sar_id_number: Optional[str] = None
    sar_filing_confirmation_number: Optional[str] = None
    sar_deadline: Optional[str] = None
    sar_status: Optional[str] = None
    # 030 fields
    channel: Optional[str] = None
    detection_source: Optional[str] = None
    risk_rating: Optional[str] = None
    sar_category: Optional[str] = None
    red_flags: Optional[list[str]] = None
    investigator_id: Optional[UUID] = None
    investigation_status: Optional[str] = None
    no_filing_rationale: Optional[str] = None
    co_review_date: Optional[str] = None
    co_reviewer_id: Optional[UUID] = None
    second_level_review: Optional[bool] = None
    second_level_reviewer_id: Optional[UUID] = None
    second_level_review_date: Optional[str] = None
    delay_justification: Optional[str] = None
    narrative_quality_check: Optional[bool] = None
    five_ws_confirmed: Optional[bool] = None
    confidentiality_acknowledged: Optional[bool] = None
    management_notified: Optional[bool] = None
    management_notified_date: Optional[str] = None
    board_reporting_period: Optional[str] = None
    repeat_actor_flag: Optional[bool] = None
    is_continuing_activity: Optional[bool] = None
    parent_sar_id: Optional[str] = None
    continuing_activity_period_start: Optional[str] = None
    continuing_activity_period_end: Optional[str] = None
    fincen_bsa_id: Optional[str] = None
    three14a_tie_in: Optional[bool] = None
    three14a_reference: Optional[str] = None
    broker_lo_name: Optional[str] = None
    detection_date: Optional[str] = None


# ── Helpers ───────────────────────────────────────────────────────────

def _serialize(row_mapping: Any) -> dict:
    """Convert a SQLAlchemy row mapping to a JSON-safe dict."""
    out: dict = {}
    for k, v in row_mapping.items():
        if isinstance(v, _uuid.UUID):
            out[k] = str(v)
        else:
            out[k] = v
    return out


# Columns on suspicious_activity_reports that are TIMESTAMPTZ or DATE.
# asyncpg binary protocol rejects ISO strings — needs date/datetime objects.
_SAR_DATETIME_FIELDS = {
    "date_of_suspicious_activity",
    "date_sar_filed",
    "sar_deadline",
    "co_review_date",
    "second_level_review_date",
    "management_notified_date",
    "continuing_activity_period_start",
    "continuing_activity_period_end",
    "detection_date",
}


def _coerce_datetime(v):
    """ISO string → datetime; pass-through date/datetime; empty → None."""
    if v is None or v == "":
        return None
    if isinstance(v, datetime):
        return v
    if isinstance(v, date):
        return datetime(v.year, v.month, v.day)
    if isinstance(v, str):
        s = v.replace("Z", "+00:00") if v.endswith("Z") else v
        try:
            return datetime.fromisoformat(s)
        except ValueError:
            try:
                return datetime.fromisoformat(s + "T00:00:00")
            except ValueError:
                return None
    return v


def _cast_uuids(values: dict) -> dict:
    """Stringify UUIDs and coerce ISO date strings so asyncpg can bind them."""
    out: dict = {}
    for k, v in values.items():
        if isinstance(v, _uuid.UUID):
            out[k] = str(v)
        elif k in _SAR_DATETIME_FIELDS:
            out[k] = _coerce_datetime(v)
        else:
            out[k] = v
    return out


# ── Endpoints ─────────────────────────────────────────────────────────

@router.get("")
async def list_sars(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    sar_status: Optional[str] = Query(None),
    investigation_status: Optional[str] = Query(None),
    risk_rating: Optional[str] = Query(None),
    sar_category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> PaginatedResponse:
    conditions = ["client_id = :client_id"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if sar_status:
        conditions.append("sar_status = :sar_status")
        params["sar_status"] = sar_status
    if investigation_status:
        conditions.append("investigation_status = :investigation_status")
        params["investigation_status"] = investigation_status
    if risk_rating:
        conditions.append("risk_rating = :risk_rating")
        params["risk_rating"] = risk_rating
    if sar_category:
        conditions.append("sar_category = :sar_category")
        params["sar_category"] = sar_category

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM suspicious_activity_reports WHERE {where}"),  # noqa: S608
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {_SAR_COLS} FROM suspicious_activity_reports "  # noqa: S608
            f"WHERE {where} "
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return PaginatedResponse(
        items=[_serialize(r._mapping) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


@router.get("/{sar_id}")
async def get_sar(
    client_id: UUID,
    sar_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict:
    result = await db.execute(
        text(
            f"SELECT {_SAR_COLS} FROM suspicious_activity_reports "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id"
        ),
        {"id": sar_id, "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="SAR not found")
    return _serialize(row._mapping)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_sar(
    client_id: UUID,
    data: SARCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    values = _cast_uuids(data.model_dump(exclude_unset=True))
    values["client_id"] = str(client_id)
    values["created_by_id"] = await resolve_internal_user_id(db, current_user)
    # Generate a prefixed string PK consistent with existing SAR IDs
    values["id"] = f"sar_{_uuid.uuid4().hex}"

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO suspicious_activity_reports ({columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES ({placeholders}, now(), now()) RETURNING {_SAR_COLS}"
        ),
        values,
    )
    row = result.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="suspicious_activity_report",
        entity_id=row._mapping["id"],
        user_id=UUID(current_user.sub),
    )
    return _serialize(row._mapping)


@router.patch("/{sar_id}")
async def update_sar(
    client_id: UUID,
    sar_id: str,
    data: SARUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    values = _cast_uuids(data.model_dump(exclude_unset=True))
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = sar_id
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE suspicious_activity_reports SET {set_clause}, updated_at = now() "  # noqa: S608
            f"WHERE id = :id AND client_id = :client_id RETURNING {_SAR_COLS}"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="SAR not found")

    await audit_service.log_activity(
        db,
        action="update",
        entity_type="suspicious_activity_report",
        entity_id=sar_id,
        user_id=UUID(current_user.sub),
    )
    return _serialize(row._mapping)


@router.delete("/{sar_id}", status_code=status.HTTP_200_OK)
async def delete_sar(
    client_id: UUID,
    sar_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    result = await db.execute(
        text(
            "DELETE FROM suspicious_activity_reports "
            "WHERE id = :id AND client_id = :client_id"
        ),
        {"id": sar_id, "client_id": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="SAR not found")

    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="suspicious_activity_report",
        entity_id=sar_id,
        user_id=UUID(current_user.sub),
    )
    return {"deleted": True, "id": sar_id}
