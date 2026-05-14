"""Consumer Complaints — CRUD endpoints for consumer_complaints."""

from __future__ import annotations

import logging
import math
import uuid as _uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/clients/{client_id}/consumer-complaints",
    tags=["consumer-complaints"],
)

# ── Explicit column list (original + 031 compliance fields) ──────────

_CC_COLS = """
    id,
    client_id,
    borrower_name,
    relationship_to_company,
    loan_number,
    channel_received,
    source_type,
    date_received,
    date_acknowledged,
    date_resolved,
    ack_deadline,
    resolution_deadline,
    product_type,
    channel_type,
    property_state,
    issue_category,
    issue_subcategory,
    regulator,
    cfpb_case_id,
    assigned_to_id,
    priority,
    status,
    monetary_relief_amount,
    non_monetary_relief_description,
    complaint_description,
    root_cause,
    corrective_action,
    resolution_summary,
    reported_to_management,
    reported_to_board,
    created_by_id,
    created_at,
    updated_at,
    deleted_at,
    -- 031 compliance fields
    borrower_address,
    response_sent_date,
    timeliness_met,
    timeliness_ack_met,
    consumer_harm_indicator,
    udaap_risk_flag,
    fair_lending_flag,
    escalated_to_regulator,
    escalation_date,
    repeat_issue_flag,
    related_prior_complaint_id,
    inherent_risk,
    impact_type,
    department,
    resolution_category,
    corrective_action_type,
    preventive_action_summary,
    evidence_location,
    validation_required,
    validation_owner,
    validation_date,
    board_reporting_period,
    board_visibility,
    regulation_citation,
    master_tracker_item_id,
    deadline_type
""".strip()


# ── Deadline helpers ──────────────────────────────────────────────────

def add_business_days(start: date, days: int) -> date:
    """Advance `start` by `days` business days (Mon–Fri)."""
    current = start
    added = 0
    while added < days:
        current += timedelta(days=1)
        if current.weekday() < 5:  # Mon-Fri
            added += 1
    return current


# deadline_type → (ack_days, resolve_days, use_business_days)
_DEADLINE_RULES: dict[str, tuple[int, int, bool]] = {
    "CFPB":   (15, 60, False),
    "QWR":    (5,  30, True),
    "RFI":    (5,  30, True),
    "NOE":    (5,  30, True),
    "State":  (10, 30, False),
    "Direct": (5,  15, False),
}


def _calc_deadlines(
    date_received: date, deadline_type: str
) -> tuple[datetime, datetime]:
    """Return (ack_deadline, resolution_deadline) as timezone-naive datetimes."""
    ack_days, resolve_days, use_biz = _DEADLINE_RULES.get(
        deadline_type, _DEADLINE_RULES["Direct"]
    )
    if use_biz:
        ack_date = add_business_days(date_received, ack_days)
        resolve_date = add_business_days(date_received, resolve_days)
    else:
        ack_date = date_received + timedelta(days=ack_days)
        resolve_date = date_received + timedelta(days=resolve_days)

    return (
        datetime(ack_date.year, ack_date.month, ack_date.day),
        datetime(resolve_date.year, resolve_date.month, resolve_date.day),
    )


# ── Schemas ───────────────────────────────────────────────────────────

class ComplaintCreate(BaseModel):
    # Required
    borrower_name: str
    date_received: date
    deadline_type: str = "Direct"

    # Original optional fields
    relationship_to_company: Optional[str] = None
    loan_number: Optional[str] = None
    channel_received: Optional[str] = None
    source_type: Optional[str] = None
    date_acknowledged: Optional[str] = None
    date_resolved: Optional[str] = None
    product_type: Optional[str] = None
    channel_type: Optional[str] = None
    property_state: Optional[str] = None
    issue_category: Optional[str] = None
    issue_subcategory: Optional[str] = None
    regulator: Optional[str] = None
    cfpb_case_id: Optional[str] = None
    assigned_to_id: Optional[UUID] = None
    priority: Optional[str] = None
    status: str = "Open"
    monetary_relief_amount: Optional[float] = None
    non_monetary_relief_description: Optional[str] = None
    complaint_description: Optional[str] = None
    root_cause: Optional[str] = None
    corrective_action: Optional[str] = None
    resolution_summary: Optional[str] = None
    reported_to_management: bool = False
    reported_to_board: bool = False

    # 031 compliance fields
    borrower_address: Optional[str] = None
    response_sent_date: Optional[str] = None
    timeliness_met: bool = False
    timeliness_ack_met: bool = False
    consumer_harm_indicator: bool = False
    udaap_risk_flag: bool = False
    fair_lending_flag: bool = False
    escalated_to_regulator: bool = False
    escalation_date: Optional[str] = None
    repeat_issue_flag: bool = False
    related_prior_complaint_id: Optional[str] = None
    inherent_risk: Optional[str] = None
    impact_type: Optional[str] = None
    department: Optional[str] = None
    resolution_category: Optional[str] = None
    corrective_action_type: Optional[str] = None
    preventive_action_summary: Optional[str] = None
    evidence_location: Optional[str] = None
    validation_required: bool = False
    validation_owner: Optional[str] = None
    validation_date: Optional[str] = None
    board_reporting_period: Optional[str] = None
    board_visibility: bool = False
    regulation_citation: Optional[str] = None
    master_tracker_item_id: Optional[str] = None


class ComplaintUpdate(BaseModel):
    borrower_name: Optional[str] = None
    date_received: Optional[date] = None
    deadline_type: Optional[str] = None
    relationship_to_company: Optional[str] = None
    loan_number: Optional[str] = None
    channel_received: Optional[str] = None
    source_type: Optional[str] = None
    date_acknowledged: Optional[str] = None
    date_resolved: Optional[str] = None
    ack_deadline: Optional[str] = None
    resolution_deadline: Optional[str] = None
    product_type: Optional[str] = None
    channel_type: Optional[str] = None
    property_state: Optional[str] = None
    issue_category: Optional[str] = None
    issue_subcategory: Optional[str] = None
    regulator: Optional[str] = None
    cfpb_case_id: Optional[str] = None
    assigned_to_id: Optional[UUID] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    monetary_relief_amount: Optional[float] = None
    non_monetary_relief_description: Optional[str] = None
    complaint_description: Optional[str] = None
    root_cause: Optional[str] = None
    corrective_action: Optional[str] = None
    resolution_summary: Optional[str] = None
    reported_to_management: Optional[bool] = None
    reported_to_board: Optional[bool] = None
    # 031 compliance fields
    borrower_address: Optional[str] = None
    response_sent_date: Optional[str] = None
    timeliness_met: Optional[bool] = None
    timeliness_ack_met: Optional[bool] = None
    consumer_harm_indicator: Optional[bool] = None
    udaap_risk_flag: Optional[bool] = None
    fair_lending_flag: Optional[bool] = None
    escalated_to_regulator: Optional[bool] = None
    escalation_date: Optional[str] = None
    repeat_issue_flag: Optional[bool] = None
    related_prior_complaint_id: Optional[str] = None
    inherent_risk: Optional[str] = None
    impact_type: Optional[str] = None
    department: Optional[str] = None
    resolution_category: Optional[str] = None
    corrective_action_type: Optional[str] = None
    preventive_action_summary: Optional[str] = None
    evidence_location: Optional[str] = None
    validation_required: Optional[bool] = None
    validation_owner: Optional[str] = None
    validation_date: Optional[str] = None
    board_reporting_period: Optional[str] = None
    board_visibility: Optional[bool] = None
    regulation_citation: Optional[str] = None
    master_tracker_item_id: Optional[str] = None


# ── Serialization helpers ─────────────────────────────────────────────

def _serialize(row_mapping: Any) -> dict:
    """Convert a SQLAlchemy row mapping to a JSON-safe dict."""
    out: dict = {}
    for k, v in row_mapping.items():
        if isinstance(v, _uuid.UUID):
            out[k] = str(v)
        elif isinstance(v, Decimal):
            out[k] = float(v)
        elif isinstance(v, datetime):
            out[k] = v.isoformat()
        elif isinstance(v, date):
            out[k] = v.isoformat()
        else:
            out[k] = v
    return out


# Columns on consumer_complaints that are DATE / TIMESTAMPTZ. asyncpg's
# binary protocol rejects ISO strings for these — must be Python
# date/datetime objects.
_CC_DATETIME_FIELDS = {
    "date_received",
    "date_acknowledged",
    "date_resolved",
    "ack_deadline",
    "resolution_deadline",
    "response_sent_date",
    "escalation_date",
    "validation_date",
}


def _coerce_datetime(v):
    """Coerce ISO strings to datetime; pass-through date/datetime; empty → None."""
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


def _cast_values(values: dict) -> dict:
    """Stringify UUIDs; coerce ISO date strings to datetime for DB bind."""
    out: dict = {}
    for k, v in values.items():
        if isinstance(v, _uuid.UUID):
            out[k] = str(v)
        elif k in _CC_DATETIME_FIELDS:
            out[k] = _coerce_datetime(v)
        else:
            out[k] = v
    return out


# ── Endpoints ─────────────────────────────────────────────────────────

@router.get("")
async def list_complaints(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    status: Optional[str] = Query(None),
    inherent_risk: Optional[str] = Query(None),
    udaap_risk_flag: Optional[bool] = Query(None),
    consumer_harm_indicator: Optional[bool] = Query(None),
    property_state: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    deadline_type: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    search: Optional[str] = Query(None, description="borrower_name ILIKE search"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> PaginatedResponse:
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if status:
        conditions.append("status = :status")
        params["status"] = status
    if inherent_risk:
        conditions.append("inherent_risk = :inherent_risk")
        params["inherent_risk"] = inherent_risk
    if udaap_risk_flag is not None:
        conditions.append("udaap_risk_flag = :udaap_risk_flag")
        params["udaap_risk_flag"] = udaap_risk_flag
    if consumer_harm_indicator is not None:
        conditions.append("consumer_harm_indicator = :consumer_harm_indicator")
        params["consumer_harm_indicator"] = consumer_harm_indicator
    if property_state:
        conditions.append("property_state = :property_state")
        params["property_state"] = property_state
    if department:
        conditions.append("department = :department")
        params["department"] = department
    if deadline_type:
        conditions.append("deadline_type = :deadline_type")
        params["deadline_type"] = deadline_type
    if date_from:
        conditions.append("date_received >= :date_from")
        params["date_from"] = date_from.isoformat()
    if date_to:
        conditions.append("date_received <= :date_to")
        params["date_to"] = date_to.isoformat()
    if search:
        conditions.append("borrower_name ILIKE :search")
        params["search"] = f"%{search}%"

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM consumer_complaints WHERE {where}"),  # noqa: S608
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT {_CC_COLS} FROM consumer_complaints "  # noqa: S608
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


@router.get("/{complaint_id}")
async def get_complaint(
    client_id: UUID,
    complaint_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    result = await db.execute(
        text(
            f"SELECT {_CC_COLS} FROM consumer_complaints "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": complaint_id, "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return _serialize(row._mapping)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_complaint(
    client_id: UUID,
    data: ComplaintCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create consumer complaints")
    values = _cast_values(data.model_dump(exclude_unset=True))
    values["client_id"] = str(client_id)
    values["created_by_id"] = await resolve_internal_user_id(db, current_user)

    # Generate prefixed complaint ID
    values["id"] = f"CC-{_uuid.uuid4().hex[:12].upper()}"

    # Auto-calculate ack & resolution deadlines. Keep as datetime objects so
    # asyncpg's TIMESTAMPTZ codec can bind them directly.
    dr = data.date_received
    dt = data.deadline_type or "Direct"
    ack_dl, res_dl = _calc_deadlines(dr, dt)
    values.setdefault("ack_deadline", _coerce_datetime(ack_dl))
    values.setdefault("resolution_deadline", _coerce_datetime(res_dl))

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO consumer_complaints ({columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES ({placeholders}, now(), now()) RETURNING {_CC_COLS}"
        ),
        values,
    )
    row = result.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="consumer_complaint",
        entity_id=row._mapping["id"],
        user_id=UUID(current_user.sub),
    )
    return _serialize(row._mapping)


@router.patch("/{complaint_id}")
async def update_complaint(
    client_id: UUID,
    complaint_id: str,
    data: ComplaintUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update consumer complaints")
    values = _cast_values(data.model_dump(exclude_unset=True))
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    # If deadline_type or date_received changed, recalculate deadlines
    if "deadline_type" in values or "date_received" in values:
        # Fetch existing record to fill in missing side of the calculation
        existing = await db.execute(
            text(
                "SELECT date_received, deadline_type FROM consumer_complaints "
                "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
            ),
            {"id": complaint_id, "client_id": str(client_id)},
        )
        ex_row = existing.first()
        if not ex_row:
            raise HTTPException(status_code=404, detail="Complaint not found")

        ex = ex_row._mapping
        dr_val = values.get("date_received") or ex["date_received"]
        dt_val = values.get("deadline_type") or ex["deadline_type"] or "Direct"

        # Normalise dr_val to a date object
        if isinstance(dr_val, str):
            dr_val = date.fromisoformat(dr_val[:10])
        elif isinstance(dr_val, datetime):
            dr_val = dr_val.date()

        ack_dl, res_dl = _calc_deadlines(dr_val, dt_val)
        values["ack_deadline"] = ack_dl.isoformat()
        values["resolution_deadline"] = res_dl.isoformat()

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = complaint_id
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE consumer_complaints SET {set_clause}, updated_at = now() "  # noqa: S608
            f"WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL "
            f"RETURNING {_CC_COLS}"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Complaint not found")

    await audit_service.log_activity(
        db,
        action="update",
        entity_type="consumer_complaint",
        entity_id=complaint_id,
        user_id=UUID(current_user.sub),
    )
    return _serialize(row._mapping)


@router.delete("/{complaint_id}", status_code=status.HTTP_200_OK)
async def delete_complaint(
    client_id: UUID,
    complaint_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict:
    result = await db.execute(
        text(
            "UPDATE consumer_complaints SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": complaint_id, "client_id": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Complaint not found")

    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="consumer_complaint",
        entity_id=complaint_id,
        user_id=UUID(current_user.sub),
    )
    return {"deleted": True, "id": complaint_id}
