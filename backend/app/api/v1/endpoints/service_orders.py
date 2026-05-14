"""ERA-201: Service Orders API — core business logic for Elite RA workflow.

13 endpoints covering order creation with auto-pricing, status workflow
enforcement, queue views, approval workflow, bulk operations, and
document attachment.
"""
from __future__ import annotations

import json
import logging
import math
import os
import uuid as _uuid
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from pydantic import BaseModel, field_validator
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import DEFAULT_ELITE_FEE, ACTIVE_RA_STATUSES, STATUS_TRANSITIONS
from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import service_order_task_sync
from app.services import completion_handlers
from app.services import notification_service

logger = logging.getLogger(__name__)

# ── Constants ──────────────────────────────────────────────────────────

VALID_STATUSES = {
    "pending_invoice", "invoice_sent", "paid", "ready_to_file",
    "assigned", "in_progress", "submitted_to_state", "completed",
    "on_hold", "overdue", "pending_approval",
}

# STATUS_TRANSITIONS imported from app.core.constants

REQUIRES_APPROVAL_FILING_TYPES = {"reinstatement", "conversion"}

QUEUE_STATUSES = {"ready_to_file", "assigned", "in_progress", "submitted_to_state", "on_hold"}
BILLING_STATUSES = {"pending_invoice", "invoice_sent", "paid", "overdue"}

VALID_FILING_TYPES = {
    "registered_agent", "corp_annual_report", "llc_annual_report",
    "dba_trade_name", "amendment", "change_of_agent", "dissolution",
    "withdrawal", "foreign_qualification", "conversion",
    "reinstatement", "certificate_of_good_standing",
    "miscellaneous", "other",
}

STATE_NAMES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas",
    "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
    "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho",
    "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland",
    "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi",
    "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina",
    "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah",
    "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia",
    "WI": "Wisconsin", "WY": "Wyoming", "DC": "District of Columbia",
    "AS": "American Samoa", "GU": "Guam", "MP": "Northern Mariana Islands",
    "PR": "Puerto Rico", "VI": "U.S. Virgin Islands",
}


# ── Schemas ────────────────────────────────────────────────────────────


class ServiceOrderCreate(BaseModel):
    client_id: str
    filing_type: str
    jurisdiction_code: str
    county_or_locality: Optional[str] = None
    speed_tier: Optional[str] = "standard"
    discount_amount: Optional[float] = None
    discount_type: Optional[str] = None
    discount_billing_code: Optional[str] = None
    dba_name: Optional[str] = None
    notes: Optional[str] = None

    @field_validator("filing_type")
    @classmethod
    def validate_filing_type(cls, v: str) -> str:
        v = v.lower().strip()
        if v not in VALID_FILING_TYPES:
            raise ValueError(f"Invalid filing_type: {v}")
        return v

    @field_validator("jurisdiction_code")
    @classmethod
    def validate_jurisdiction(cls, v: str) -> str:
        v = v.upper().strip()
        if v not in STATE_NAMES:
            raise ValueError(f"Invalid jurisdiction_code: {v}")
        return v

    @field_validator("speed_tier")
    @classmethod
    def validate_speed_tier(cls, v: Optional[str]) -> str:
        v = (v or "standard").lower().strip()
        if v not in ("standard", "expedited", "same_day"):
            raise ValueError(f"Invalid speed_tier: {v}")
        return v


class ServiceOrderUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None
    notes: Optional[str] = None
    internal_notes: Optional[str] = None
    confirmation_number: Optional[str] = None
    speed_tier: Optional[str] = None
    dba_name: Optional[str] = None
    discount_amount: Optional[float] = None
    discount_type: Optional[str] = None
    discount_billing_code: Optional[str] = None


class AssignRequest(BaseModel):
    assigned_to: str
    priority: Optional[str] = None
    due_date: Optional[str] = None


class ApproveRequest(BaseModel):
    approved: bool
    notes: Optional[str] = None


class BulkUpdateRequest(BaseModel):
    order_ids: list[str]
    updates: dict[str, Any]


# ── Schemas: Notes & Activity ──────────────────────────────────────────


class NoteCreate(BaseModel):
    content: str
    is_internal: bool = True


# ── Constants: Document validation ────────────────────────────────────

ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/jpeg",
    "image/png",
}
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_FILES_PER_ORDER = 5


# ── Router ─────────────────────────────────────────────────────────────

router = APIRouter(prefix="/service-orders", tags=["service-orders"])


# ── Helpers ────────────────────────────────────────────────────────────


def _validate_transition(current: str, requested: str) -> None:
    """Raise 400 if transition is invalid."""
    allowed = STATUS_TRANSITIONS.get(current, [])
    if requested not in allowed:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot transition from '{current}' to '{requested}'. "
                f"Valid next statuses: {', '.join(allowed) if allowed else 'none (terminal)'}"
            ),
        )


# Tenant isolation clause — appended to WHERE in all service_order queries.
# EASE team members see all tenants; client users see only their own.
#
# tenant_id is UUID, current_setting returns text. Cast tenant_id to text so
# Postgres can compare — otherwise it errors "operator does not exist: uuid =
# text". The alternative (cast the setting to UUID) blows up if the session
# var isn't a valid UUID; ::text is always safe.
_TENANT_FILTER = (
    "(so.tenant_id::text = current_setting('app.current_user_sub', true) "
    "OR current_setting('app.is_ease_team', true) = 'true')"
)


async def _get_order_or_404(db: AsyncSession, order_id: str) -> dict:
    result = await db.execute(
        text(
            "SELECT * FROM service_orders "
            "WHERE id = :id AND deleted_at IS NULL "
            "AND (tenant_id::text = current_setting('app.current_user_sub', true) "
            "     OR current_setting('app.is_ease_team', true) = 'true')"
        ),
        {"id": order_id},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Service order not found")
    return dict(row)


async def _lookup_state_fee(
    db: AsyncSession, jurisdiction_code: str, filing_type: str,
    entity_type: str, domestic_foreign: str, speed_tier: str,
    county: Optional[str] = None,
) -> dict:
    """Replicate the fee lookup logic from sos_filings internally."""
    sc = jurisdiction_code.upper()
    ft = filing_type.lower()
    et = entity_type.lower() if entity_type else "all"
    df = domestic_foreign.lower() if domestic_foreign else "both"

    conditions = [
        "state_code = :sc",
        "filing_type = :ft",
        "deleted_at IS NULL",
        "is_active = true",
    ]
    params: dict[str, Any] = {"sc": sc, "ft": ft}

    conditions.append("entity_type_applicability IN (:et, 'all')")
    params["et"] = et

    conditions.append("domestic_foreign IN (:df, 'both')")
    params["df"] = df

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

    if not row and county:
        conditions_no_county = [c for c in conditions if "county_or_locality" not in c]
        conditions_no_county.append("county_or_locality IS NULL")
        where2 = " AND ".join(conditions_no_county)
        params2 = {k: v for k, v in params.items() if k != "county"}
        result = await db.execute(
            text(
                f"SELECT * FROM sos_filings WHERE {where2} "
                f"ORDER BY "
                f"  CASE WHEN entity_type_applicability = :et THEN 0 ELSE 1 END, "
                f"  CASE WHEN domestic_foreign = :df THEN 0 ELSE 1 END "
                f"LIMIT 1"
            ),
            params2,
        )
        row = result.mappings().first()

    if not row:
        return {"state_fee": Decimal("0"), "data_status": "research_needed"}

    filing = dict(row)

    if filing.get("no_filing_required"):
        return {"state_fee": Decimal("0"), "no_filing_required": True, "data_status": "complete"}

    if speed_tier == "same_day" and filing.get("fee_same_day") is not None:
        fee = filing["fee_same_day"]
    elif speed_tier == "expedited" and filing.get("fee_expedited") is not None:
        fee = filing["fee_expedited"]
    elif filing.get("fee_standard") is not None:
        fee = filing["fee_standard"]
    else:
        fee = Decimal("0")

    return {
        "state_fee": Decimal(str(fee)) if fee is not None else Decimal("0"),
        "data_status": "complete",
        "processing_days": filing.get(f"processing_days_{speed_tier}") or filing.get("processing_days_standard"),
    }


async def _get_elite_fee(db: AsyncSession, filing_type: str) -> Decimal:
    """Look up Elite service fee from elite_pricing table."""
    result = await db.execute(
        text(
            "SELECT fee_amount FROM elite_pricing "
            "WHERE service_type = :ft AND is_active = true "
            "AND deleted_at IS NULL LIMIT 1"
        ),
        {"ft": filing_type.lower()},
    )
    row = result.mappings().first()
    return Decimal(str(row["fee_amount"])) if row else DEFAULT_ELITE_FEE


async def _get_volume_discount(db: AsyncSession, entity_count: int) -> Decimal:
    """Return volume discount percentage for entity count, or 0."""
    result = await db.execute(
        text(
            "SELECT discount_percent FROM volume_discount_tiers "
            "WHERE is_active = true AND deleted_at IS NULL "
            "AND min_entities <= :count "
            "AND (max_entities IS NULL OR max_entities >= :count) "
            "ORDER BY min_entities DESC LIMIT 1"
        ),
        {"count": entity_count},
    )
    row = result.mappings().first()
    return Decimal(str(row["discount_percent"])) if row else Decimal("0")


async def _count_client_active_entities(db: AsyncSession, client_id: str) -> int:
    """Count active service orders for a client (proxy for active entities)."""
    result = await db.execute(
        text(
            "SELECT COUNT(DISTINCT jurisdiction_code) as cnt "
            "FROM service_orders "
            "WHERE client_id = :cid AND deleted_at IS NULL "
            "AND status NOT IN ('completed', 'on_hold')"
        ),
        {"cid": client_id},
    )
    return result.scalar_one() or 0


async def _check_active_ra_in_jurisdiction(
    db: AsyncSession, client_id: str, jurisdiction_code: str,
) -> bool:
    """Check if client has an active RA subscription in this jurisdiction."""
    status_list = ", ".join(f"'{s}'" for s in ACTIVE_RA_STATUSES)
    result = await db.execute(
        text(
            f"SELECT 1 FROM service_orders "
            f"WHERE client_id = :cid AND jurisdiction_code = :jc "
            f"AND filing_type = 'registered_agent' "
            f"AND status IN ({status_list}) "
            f"AND deleted_at IS NULL LIMIT 1"
        ),
        {"cid": client_id, "jc": jurisdiction_code.upper()},
    )
    return result.first() is not None


async def _log_activity(
    db: AsyncSession,
    order_id: str,
    event_type: str,
    description: str,
    performed_by: Optional[str] = None,
    metadata: Optional[dict] = None,
) -> None:
    """Append an entry to the service_order_activity_log table."""
    try:
        await db.execute(
            text("""
                INSERT INTO service_order_activity_log (
                    id, service_order_id, event_type, description,
                    performed_by, metadata, created_at
                ) VALUES (
                    :id, :order_id, :event_type, :description,
                    :performed_by, :metadata::jsonb, :created_at
                )
            """),
            {
                "id": str(_uuid.uuid4()),
                "order_id": order_id,
                "event_type": event_type,
                "description": description,
                "performed_by": performed_by,
                "metadata": json.dumps(metadata) if metadata else None,
                "created_at": datetime.now(timezone.utc).isoformat(),
            },
        )
    except Exception as exc:
        logger.warning("Failed to log activity (non-blocking): %s", exc)


async def _check_fq_in_session(db: AsyncSession, client_id: str) -> bool:
    """Check if client has a foreign_qualification order created today (same session)."""
    result = await db.execute(
        text(
            "SELECT 1 FROM service_orders "
            "WHERE client_id = :cid AND filing_type = 'foreign_qualification' "
            "AND deleted_at IS NULL "
            "AND created_at::date = CURRENT_DATE LIMIT 1"
        ),
        {"cid": client_id},
    )
    return result.first() is not None


# =====================================================================
#  1. POST /api/service-orders — Create
# =====================================================================


@router.post("")
async def create_service_order(
    body: ServiceOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create a service order with auto-pricing, discounts, and status logic."""

    # a) Fetch client profile
    client_result = await db.execute(
        text(
            "SELECT id, name, entity_type, state_of_formation, "
            "fiscal_year_end_month, formation_date FROM clients "
            "WHERE id = :cid AND deleted_at IS NULL"
        ),
        {"cid": body.client_id},
    )
    client = client_result.mappings().first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    client = dict(client)

    # b) Validate client profile completeness
    if not client.get("entity_type") or not client.get("state_of_formation"):
        raise HTTPException(
            status_code=400,
            detail="Client profile must have Entity Type and State of Formation before creating a service order",
        )

    entity_type = client["entity_type"]
    entity_name = client.get("name", "")
    state_of_formation = client["state_of_formation"]

    # c) Auto-determine domestic_foreign
    domestic_foreign = (
        "domestic" if state_of_formation.upper() == body.jurisdiction_code.upper()
        else "foreign"
    )

    # d) Fee lookup
    fee_data = await _lookup_state_fee(
        db, body.jurisdiction_code, body.filing_type,
        entity_type, domestic_foreign, body.speed_tier or "standard",
        body.county_or_locality,
    )
    state_fee = fee_data["state_fee"]

    # e) Elite fee
    elite_fee = await _get_elite_fee(db, body.filing_type)

    # f) Build order draft and run billing rules engine (ERA-304)
    from app.services.billing_rules import apply_billing_rules

    order_draft = {
        "client_id": body.client_id,
        "filing_type": body.filing_type,
        "jurisdiction_code": body.jurisdiction_code,
        "state_fee": float(state_fee),
        "elite_fee": float(elite_fee),
        "discount_amount": body.discount_amount or 0,
        "discount_type": body.discount_type,
        "discount_billing_code": body.discount_billing_code,
        "total_amount": 0,
        "requires_approval": False,
        "status": "pending_invoice",
        "notes": body.notes,
        "batch_id": getattr(body, "batch_id", None),
    }

    order_draft = await apply_billing_rules(db, order_draft)

    discount_amount = Decimal(str(order_draft.get("discount_amount") or 0))
    discount_type = order_draft.get("discount_type")
    discount_billing_code = order_draft.get("discount_billing_code")
    total = Decimal(str(order_draft.get("total_amount") or 0))

    # j) Pre-approval check (billing rules may have already set these)
    requires_approval = order_draft.get("requires_approval", False)
    order_status = order_draft.get("status", "pending_invoice")

    if body.filing_type in REQUIRES_APPROVAL_FILING_TYPES:
        requires_approval = True
        order_status = "pending_approval"
    elif body.filing_type == "miscellaneous":
        requires_approval = True
        order_status = "pending_approval"

    # k) status set above

    # l) Deadline engine — call if applicable
    due_date = None
    try:
        from app.services.deadline_engine import calculate_next_deadline
        deadline_types = {
            "corp_annual_report", "llc_annual_report", "registered_agent",
        }
        if body.filing_type in deadline_types:
            client_formation_date = client.get("formation_date")
            if not client_formation_date:
                logger.warning(
                    "Client %s has no formation_date — falling back to today for deadline calc",
                    body.client_id,
                )
                client_formation_date = date.today()
            deadline_result = await calculate_next_deadline(
                db,
                state_code=body.jurisdiction_code,
                entity_type=entity_type,
                formation_date=client_formation_date,
                filing_type=body.filing_type,
                domestic_or_foreign=domestic_foreign.upper(),
                fiscal_year_end_month=client.get("fiscal_year_end_month"),
            )
            if deadline_result and deadline_result.due_date:
                due_date = deadline_result.due_date.isoformat()
    except Exception as exc:
        logger.warning("Deadline calculation failed (non-blocking): %s", exc)

    # m) Create the record
    order_id = str(_uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    await db.execute(
        text("""
            INSERT INTO service_orders (
                id, tenant_id, client_id, filing_type, jurisdiction_code,
                jurisdiction_name, county_or_locality, entity_type, entity_name,
                domestic_foreign, speed_tier, dba_name,
                state_fee, elite_fee, discount_amount, discount_type,
                discount_billing_code, total_amount,
                status, requires_approval, priority, due_date,
                notes, created_by, created_at, updated_at
            ) VALUES (
                :id, :tenant_id, :client_id, :filing_type, :jurisdiction_code,
                :jurisdiction_name, :county_or_locality, :entity_type, :entity_name,
                :domestic_foreign, :speed_tier, :dba_name,
                :state_fee, :elite_fee, :discount_amount, :discount_type,
                :discount_billing_code, :total_amount,
                :status, :requires_approval, 'normal', :due_date,
                :notes, :created_by, :created_at, :updated_at
            )
        """),
        {
            "id": order_id,
            "tenant_id": getattr(current_user, "sub", None),
            "client_id": body.client_id,
            "filing_type": body.filing_type,
            "jurisdiction_code": body.jurisdiction_code.upper(),
            "jurisdiction_name": STATE_NAMES.get(body.jurisdiction_code.upper(), ""),
            "county_or_locality": body.county_or_locality,
            "entity_type": entity_type,
            "entity_name": entity_name,
            "domestic_foreign": domestic_foreign,
            "speed_tier": body.speed_tier or "standard",
            "dba_name": body.dba_name,
            "state_fee": float(state_fee),
            "elite_fee": float(elite_fee),
            "discount_amount": float(discount_amount),
            "discount_type": discount_type,
            "discount_billing_code": discount_billing_code,
            "total_amount": float(total),
            "status": order_status,
            "requires_approval": requires_approval,
            "due_date": due_date,
            "notes": order_draft.get("notes") or body.notes,
            "created_by": getattr(current_user, "sub", None),
            "created_at": now,
            "updated_at": now,
        },
    )
    await db.commit()

    # ── ERA-602: Notify if order requires approval ────────────────────
    if requires_approval:
        try:
            await notification_service.notify_approval_needed(
                db,
                service_order_id=order_id,
                filing_type=body.filing_type,
                client_name=entity_name or client.get("name", "Unknown"),
                reason="New order requires approval",
                total=str(float(total)),
                jurisdiction=STATE_NAMES.get(body.jurisdiction_code.upper(), ""),
            )
            await db.commit()
        except Exception as exc:
            logger.warning("Non-blocking notification failed for new order %s: %s", order_id, exc)

    return await _get_order_or_404(db, order_id)


# =====================================================================
#  2. GET /api/service-orders — List with filters
# =====================================================================


@router.get("")
async def list_service_orders(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created_at", pattern="^[a-z_]+$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    client_id: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    jurisdiction_code: Optional[str] = None,
    filing_type: Optional[str] = None,
    assigned_to: Optional[str] = None,
    priority: Optional[str] = None,
    due_before: Optional[str] = None,
    due_after: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List service orders with filters, pagination, and sorting.

    Returns enriched rows with client_name, assigned_to_name,
    days_until_due and is_overdue for the Filing Queue full-pipeline view.
    """
    conditions = ["so.deleted_at IS NULL", _TENANT_FILTER]
    params: dict[str, Any] = {}

    if client_id:
        conditions.append("so.client_id = :client_id")
        params["client_id"] = client_id
    if status_filter:
        conditions.append("so.status = :status")
        params["status"] = status_filter
    if jurisdiction_code:
        conditions.append("so.jurisdiction_code = :jurisdiction_code")
        params["jurisdiction_code"] = jurisdiction_code.upper()
    if filing_type:
        conditions.append("so.filing_type = :filing_type")
        params["filing_type"] = filing_type.lower()
    if assigned_to:
        conditions.append("so.assigned_to = :assigned_to")
        params["assigned_to"] = assigned_to
    if priority:
        conditions.append("so.priority = :priority")
        params["priority"] = priority
    if due_before:
        conditions.append("so.due_date <= :due_before")
        params["due_before"] = due_before
    if due_after:
        conditions.append("so.due_date >= :due_after")
        params["due_after"] = due_after

    where = " AND ".join(conditions)

    allowed_sorts = {
        "created_at", "due_date", "priority", "total_amount",
        "status", "filing_type", "jurisdiction_code",
    }
    order_col = f"so.{sort_by}" if sort_by in allowed_sorts else "so.created_at"
    order_dir = "DESC" if sort_dir == "desc" else "ASC"

    count_result = await db.execute(
        text(
            f"SELECT count(*) FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where}"
        ),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT so.*, "
            f"  c.name AS client_name, "
            f"  CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name, "
            f"  CASE WHEN so.due_date IS NOT NULL "
            f"    THEN (so.due_date::date - CURRENT_DATE) END AS days_until_due, "
            f"  CASE WHEN so.due_date IS NOT NULL "
            f"    THEN so.due_date::date < CURRENT_DATE ELSE false END AS is_overdue "
            f"FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"LEFT JOIN public_users u ON u.id = so.assigned_to "
            f"WHERE {where} "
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


# =====================================================================
#  3. GET /api/service-orders/{id} — Detail
# =====================================================================


@router.get("/{order_id:uuid}")
async def get_service_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Full order detail including related sos_filings data."""
    order = await _get_order_or_404(db, order_id)

    sos_result = await db.execute(
        text(
            "SELECT * FROM sos_filings "
            "WHERE state_code = :sc AND filing_type = :ft "
            "AND deleted_at IS NULL AND is_active = true "
            "LIMIT 1"
        ),
        {"sc": order["jurisdiction_code"], "ft": order["filing_type"]},
    )
    sos_row = sos_result.mappings().first()
    order["sos_filing"] = dict(sos_row) if sos_row else None

    return order


# =====================================================================
#  4. PUT /api/service-orders/{id} — Update with transition enforcement
# =====================================================================


@router.put("/{order_id:uuid}")
async def update_service_order(
    order_id: str,
    body: ServiceOrderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Update order. Enforces valid status transitions."""
    order = await _get_order_or_404(db, order_id)

    updates = body.model_dump(exclude_unset=True)
    if not updates:
        return order

    # Status transition validation
    if "status" in updates:
        requested_status = updates["status"]
        _validate_transition(order["status"], requested_status)

        # Side effects on specific transitions
        if requested_status == "assigned" and "assigned_to" in updates:
            updates["assigned_at"] = datetime.now(timezone.utc).isoformat()

        if requested_status == "completed":
            updates["completed_at"] = datetime.now(timezone.utc).isoformat()

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()

    set_clauses = []
    params: dict[str, Any] = {"id": order_id}
    for key, value in updates.items():
        set_clauses.append(f"{key} = :{key}")
        params[key] = value

    await db.execute(
        text(f"UPDATE service_orders SET {', '.join(set_clauses)} WHERE id = :id"),
        params,
    )

    # Log status change activity
    if "status" in body.model_dump(exclude_unset=True):
        final_status = updates.get("status", body.status)
        await _log_activity(
            db, order_id, "status_change",
            f"Status changed from '{order['status']}' to '{final_status}'",
            getattr(current_user, "sub", None),
            {"from_status": order["status"], "to_status": final_status},
        )

    # ── ERA-501: Completion handler on → completed ───────────────────
    completion_result = None
    if "status" in body.model_dump(exclude_unset=True):
        final_status = updates.get("status", body.status)
        if final_status == "completed":
            refreshed_for_handler = await _get_order_or_404(db, order_id)
            completion_result = await completion_handlers.handle_completion(
                db, refreshed_for_handler,
                performed_by=getattr(current_user, "sub", None),
            )

    await db.commit()

    # ── ERA-403: Task sync on status change ──────────────────────────
    if "status" in body.model_dump(exclude_unset=True):
        final_status = updates.get("status", body.status)
        refreshed = await _get_order_or_404(db, order_id)
        if final_status in service_order_task_sync.TASK_CREATION_TRIGGERS and not refreshed.get("task_id"):
            await service_order_task_sync.create_task_for_order(db, refreshed)
            await db.commit()
        else:
            await service_order_task_sync.sync_order_status_to_task(db, order_id, final_status)
            await db.commit()

    # ── ERA-602: Notification triggers on status transitions ─────────
    if "status" in body.model_dump(exclude_unset=True):
        final_status = updates.get("status", body.status)
        from_status = order["status"]
        try:
            refreshed = await _get_order_or_404(db, order_id)
            client_name = refreshed.get("client_name") or ""
            if not client_name:
                cr = await db.execute(
                    text("SELECT name FROM clients WHERE id = :cid AND deleted_at IS NULL"),
                    {"cid": str(refreshed["client_id"])},
                )
                client_name = (cr.scalar() or "Unknown")
            filing_type = refreshed.get("filing_type") or ""
            jurisdiction = refreshed.get("jurisdiction_name") or refreshed.get("jurisdiction_code") or ""
            so_id = str(refreshed["id"])

            # Order assigned → notify assignee
            if final_status == "assigned" and updates.get("assigned_to"):
                await notification_service.notify_assignment(
                    db,
                    service_order_id=so_id,
                    assigned_to_user_id=str(updates["assigned_to"]),
                    filing_type=filing_type,
                    jurisdiction=jurisdiction,
                    client_name=client_name,
                    due_date=str(refreshed.get("due_date") or ""),
                    priority=refreshed.get("priority") or "normal",
                )
                await db.commit()

            # Order completed → notify filing completed
            if final_status == "completed":
                await notification_service.notify_filing_completed(
                    db,
                    service_order_id=so_id,
                    filing_type=filing_type,
                    jurisdiction=jurisdiction,
                    client_name=client_name,
                    client_id=str(refreshed["client_id"]),
                    confirmation_number=refreshed.get("confirmation_number"),
                )
                await db.commit()

            # Order requires approval → notify approvers
            if final_status == "pending_approval":
                total = str(refreshed.get("total_amount") or "0")
                await notification_service.notify_approval_needed(
                    db,
                    service_order_id=so_id,
                    filing_type=filing_type,
                    client_name=client_name,
                    reason="Requires manager approval",
                    total=total,
                    jurisdiction=jurisdiction,
                )
                await db.commit()

            # Invoice sent → notify for tracking
            if final_status == "invoice_sent":
                await notification_service.notify_overdue_invoice(
                    db,
                    service_order_id=so_id,
                    client_name=client_name,
                    filing_type=filing_type,
                    jurisdiction=jurisdiction,
                    total=str(refreshed.get("total_amount") or "0"),
                    invoice_sent_date=datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                )
                await db.commit()

            # Status changed → notify order creator for general awareness
            if final_status in ("ready_to_file", "in_progress", "submitted_to_state"):
                creator_id = refreshed.get("created_by")
                if creator_id:
                    await notification_service.notify_payment_received(
                        db,
                        service_order_id=so_id,
                        client_name=client_name,
                        amount=str(refreshed.get("total_amount") or "0"),
                        filing_type=filing_type,
                        jurisdiction=jurisdiction,
                        order_creator_user_id=str(creator_id),
                    )
                    await db.commit()

        except Exception as exc:
            logger.warning("Non-blocking notification failed for order %s: %s", order_id, exc)

    return await _get_order_or_404(db, order_id)


# =====================================================================
#  5. GET /api/service-orders/client/{client_id} — Client orders
# =====================================================================


@router.get("/client/{client_id}")
async def get_client_orders(
    client_id: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """All orders for a client (active and completed)."""
    where = "so.client_id = :cid AND so.deleted_at IS NULL AND " + _TENANT_FILTER
    params: dict[str, Any] = {"cid": client_id}

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM service_orders so WHERE {where}"),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    result = await db.execute(
        text(
            f"SELECT * FROM service_orders so "
            f"WHERE {where} "
            f"ORDER BY so.created_at DESC "
            f"LIMIT :limit OFFSET :offset"
        ),
        params,
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


# =====================================================================
#  6. POST /api/service-orders/{id}/recalculate — Recalculate cost
# =====================================================================


@router.post("/{order_id}/recalculate")
async def recalculate_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Recalculate cost breakdown for an order."""
    order = await _get_order_or_404(db, order_id)

    fee_data = await _lookup_state_fee(
        db, order["jurisdiction_code"], order["filing_type"],
        order.get("entity_type") or "all",
        order.get("domestic_foreign") or "both",
        order.get("speed_tier") or "standard",
        order.get("county_or_locality"),
    )
    state_fee = fee_data["state_fee"]
    elite_fee = await _get_elite_fee(db, order["filing_type"])

    discount_amount = Decimal(str(order.get("discount_amount") or 0))

    # Re-check volume discount
    entity_count = await _count_client_active_entities(db, str(order["client_id"]))
    if entity_count >= 5 and discount_amount == 0:
        volume_pct = await _get_volume_discount(db, entity_count)
        if volume_pct > 0:
            discount_amount = (elite_fee * volume_pct / Decimal("100")).quantize(Decimal("0.01"))

    total = state_fee + elite_fee - discount_amount
    if total < 0:
        total = Decimal("0")

    now = datetime.now(timezone.utc).isoformat()
    await db.execute(
        text(
            "UPDATE service_orders SET state_fee = :sf, elite_fee = :ef, "
            "discount_amount = :da, total_amount = :ta, updated_at = :now "
            "WHERE id = :id"
        ),
        {
            "sf": float(state_fee),
            "ef": float(elite_fee),
            "da": float(discount_amount),
            "ta": float(total),
            "now": now,
            "id": order_id,
        },
    )
    await db.commit()

    return await _get_order_or_404(db, order_id)


# =====================================================================
#  7. GET /api/service-orders/queue — Filing Services Queue
# =====================================================================


@router.get("/queue")
async def get_filing_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sort_by: str = Query("due_date", pattern="^[a-z_]+$"),
    sort_dir: str = Query("asc", pattern="^(asc|desc)$"),
    client_id: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    jurisdiction_code: Optional[str] = None,
    filing_type: Optional[str] = None,
    assigned_to: Optional[str] = None,
    priority: Optional[str] = None,
    due_before: Optional[str] = None,
    due_after: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Filing Services Queue: orders in active processing statuses.

    Returns enriched rows with client_name, assigned_to_name,
    days_until_due and is_overdue.
    """
    conditions = ["so.deleted_at IS NULL", _TENANT_FILTER]
    params: dict[str, Any] = {}

    if status_filter and status_filter in QUEUE_STATUSES:
        conditions.append("so.status = :status")
        params["status"] = status_filter
    else:
        status_list = ", ".join(f"'{s}'" for s in QUEUE_STATUSES)
        conditions.append(f"so.status IN ({status_list})")

    if client_id:
        conditions.append("so.client_id = :client_id")
        params["client_id"] = client_id
    if jurisdiction_code:
        conditions.append("so.jurisdiction_code = :jurisdiction_code")
        params["jurisdiction_code"] = jurisdiction_code.upper()
    if filing_type:
        conditions.append("so.filing_type = :filing_type")
        params["filing_type"] = filing_type.lower()
    if assigned_to:
        conditions.append("so.assigned_to = :assigned_to")
        params["assigned_to"] = assigned_to
    if priority:
        conditions.append("so.priority = :priority")
        params["priority"] = priority
    if due_before:
        conditions.append("so.due_date <= :due_before")
        params["due_before"] = due_before
    if due_after:
        conditions.append("so.due_date >= :due_after")
        params["due_after"] = due_after

    where = " AND ".join(conditions)

    allowed_sorts = {"created_at", "due_date", "priority", "total_amount", "status"}
    order_col = f"so.{sort_by}" if sort_by in allowed_sorts else "so.due_date"
    order_dir = "DESC" if sort_dir == "desc" else "ASC"

    count_result = await db.execute(
        text(
            f"SELECT count(*) FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where}"
        ),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT so.*, "
            f"  c.name AS client_name, "
            f"  CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name, "
            f"  CASE WHEN so.due_date IS NOT NULL "
            f"    THEN (so.due_date::date - CURRENT_DATE) END AS days_until_due, "
            f"  CASE WHEN so.due_date IS NOT NULL "
            f"    THEN so.due_date::date < CURRENT_DATE ELSE false END AS is_overdue "
            f"FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"LEFT JOIN public_users u ON u.id = so.assigned_to "
            f"WHERE {where} "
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


# =====================================================================
#  8. GET /api/service-orders/billing — Billing view
# =====================================================================


def _billing_conditions(
    status_filter: Optional[str],
    client_id: Optional[str],
    filing_type: Optional[str],
    jurisdiction_code: Optional[str],
    date_from: Optional[str],
    date_to: Optional[str],
    search: Optional[str],
) -> tuple[list[str], dict[str, Any]]:
    """Build shared WHERE conditions for billing endpoints."""
    conditions = ["so.deleted_at IS NULL", _TENANT_FILTER]
    params: dict[str, Any] = {}

    if status_filter and status_filter in BILLING_STATUSES:
        conditions.append("so.status = :status")
        params["status"] = status_filter
    else:
        status_list = ", ".join(f"'{s}'" for s in BILLING_STATUSES)
        conditions.append(f"so.status IN ({status_list})")

    if client_id:
        conditions.append("so.client_id = :client_id")
        params["client_id"] = client_id
    if filing_type:
        conditions.append("so.filing_type = :filing_type")
        params["filing_type"] = filing_type.lower()
    if jurisdiction_code:
        conditions.append("so.jurisdiction_code = :jurisdiction_code")
        params["jurisdiction_code"] = jurisdiction_code.upper()
    if date_from:
        conditions.append("so.created_at >= :date_from")
        params["date_from"] = date_from
    if date_to:
        conditions.append("so.created_at <= :date_to")
        params["date_to"] = date_to
    if search:
        conditions.append(
            "(c.name ILIKE :search OR so.jurisdiction_name ILIKE :search "
            "OR so.entity_name ILIKE :search)"
        )
        params["search"] = f"%{search}%"

    return conditions, params


@router.get("/billing/summary")
async def get_billing_summary(
    client_id: Optional[str] = None,
    filing_type: Optional[str] = None,
    jurisdiction_code: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Aggregated billing totals by status for summary cards."""
    conditions, params = _billing_conditions(
        None, client_id, filing_type, jurisdiction_code, date_from, date_to, search,
    )
    # Override status filter — we want ALL billing statuses for aggregation
    status_list = ", ".join(f"'{s}'" for s in BILLING_STATUSES)
    conditions = [c for c in conditions if "so.status" not in c]
    conditions.append(f"so.status IN ({status_list})")

    where = " AND ".join(conditions)

    result = await db.execute(
        text(
            f"SELECT so.status, "
            f"  COUNT(*) as count, "
            f"  COALESCE(SUM(so.total_amount), 0) as total "
            f"FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where} "
            f"GROUP BY so.status"
        ),
        params,
    )
    rows = {r["status"]: {"count": r["count"], "total": float(r["total"])} for r in result.mappings().all()}

    return {
        "pending_invoice": rows.get("pending_invoice", {"count": 0, "total": 0}),
        "invoice_sent": rows.get("invoice_sent", {"count": 0, "total": 0}),
        "paid": rows.get("paid", {"count": 0, "total": 0}),
        "overdue": rows.get("overdue", {"count": 0, "total": 0}),
    }


@router.get("/billing")
async def get_billing_view(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created_at", pattern="^[a-z_]+$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    status_filter: Optional[str] = Query(None, alias="status"),
    client_id: Optional[str] = None,
    filing_type: Optional[str] = None,
    jurisdiction_code: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Billing view: orders with invoice status info, joined with client name."""
    conditions, params = _billing_conditions(
        status_filter, client_id, filing_type, jurisdiction_code,
        date_from, date_to, search,
    )
    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(
            f"SELECT count(*) FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where}"
        ),
        params,
    )
    total = count_result.scalar_one()

    allowed_sorts = {"created_at", "due_date", "total_amount", "status", "filing_type", "jurisdiction_code"}
    order_col = f"so.{sort_by}" if sort_by in allowed_sorts else "so.created_at"
    order_dir = "DESC" if sort_dir == "desc" else "ASC"

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT so.*, c.name as client_name "
            f"FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where} "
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


# =====================================================================
#  9. GET /api/service-orders/approvals — Approval Queue
# =====================================================================


@router.get("/approvals")
async def get_approval_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Approval Queue: orders requiring approval."""
    conditions = [
        "so.deleted_at IS NULL",
        _TENANT_FILTER,
        "so.requires_approval = true",
        "so.status = 'pending_approval'",
    ]
    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(
            f"SELECT count(*) FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where}"
        ),
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            f"SELECT so.*, c.name AS client_name "
            f"FROM service_orders so "
            f"LEFT JOIN clients c ON c.id = so.client_id "
            f"WHERE {where} "
            f"ORDER BY so.created_at ASC "
            f"LIMIT :limit OFFSET :offset"
        ),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )

    return {
        "items": [dict(r) for r in rows.mappings().all()],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


# =====================================================================
#  10. PUT /api/service-orders/{id}/assign
# =====================================================================


@router.put("/{order_id}/assign")
async def assign_order(
    order_id: str,
    body: AssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Assign an order to a team member."""
    order = await _get_order_or_404(db, order_id)

    # Validate user exists
    user_result = await db.execute(
        text("SELECT id FROM public_users WHERE id = :uid"),
        {"uid": body.assigned_to},
    )
    if not user_result.first():
        raise HTTPException(status_code=404, detail="Assigned user not found")

    # Transition to assigned if not already
    current_status = order["status"]
    if current_status != "assigned":
        _validate_transition(current_status, "assigned")

    now = datetime.now(timezone.utc).isoformat()
    params: dict[str, Any] = {
        "id": order_id,
        "assigned_to": body.assigned_to,
        "status": "assigned",
        "updated_at": now,
    }

    set_parts = [
        "assigned_to = :assigned_to",
        "status = :status",
        "updated_at = :updated_at",
    ]

    if body.priority:
        set_parts.append("priority = :priority")
        params["priority"] = body.priority
    if body.due_date:
        set_parts.append("due_date = :due_date")
        params["due_date"] = body.due_date

    await db.execute(
        text(f"UPDATE service_orders SET {', '.join(set_parts)} WHERE id = :id"),
        params,
    )

    # Log activity for the assignment
    await _log_activity(
        db, order_id, "assignment",
        f"Order assigned to user {body.assigned_to}",
        getattr(current_user, "sub", None),
        {"assigned_to": body.assigned_to},
    )

    # Emit notification event for the assigned user
    try:
        await db.execute(
            text("""
                INSERT INTO notifications (
                    id, user_id, title, message, type,
                    entity_type, entity_id, created_at
                ) VALUES (
                    :nid, :user_id, :title, :message, 'task_assigned',
                    'service_order', :entity_id, :created_at
                )
            """),
            {
                "nid": str(_uuid.uuid4()),
                "user_id": body.assigned_to,
                "title": "Service Order Assigned",
                "message": (
                    f"You have been assigned service order "
                    f"({order.get('filing_type', '')} — "
                    f"{order.get('jurisdiction_name', order.get('jurisdiction_code', ''))})"
                ),
                "entity_id": order_id,
                "created_at": now,
            },
        )
    except Exception as exc:
        logger.warning("Failed to create assignment notification (non-blocking): %s", exc)

    await db.commit()

    # ── ERA-403: Auto-create task on assignment ──────────────────────
    refreshed = await _get_order_or_404(db, order_id)
    if not refreshed.get("task_id"):
        await service_order_task_sync.create_task_for_order(db, refreshed)
        await db.commit()

    return await _get_order_or_404(db, order_id)


# =====================================================================
#  11. PUT /api/service-orders/{id}/approve
# =====================================================================


@router.put("/{order_id}/approve")
async def approve_order(
    order_id: str,
    body: ApproveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Approve or reject an order pending approval."""
    order = await _get_order_or_404(db, order_id)

    if order["status"] != "pending_approval":
        raise HTTPException(
            status_code=400,
            detail="Order is not pending approval",
        )

    now = datetime.now(timezone.utc).isoformat()
    if body.approved:
        new_status = "pending_invoice"
    else:
        new_status = "on_hold"

    params: dict[str, Any] = {
        "id": order_id,
        "status": new_status,
        "updated_at": now,
    }
    set_parts = ["status = :status", "updated_at = :updated_at"]

    if body.notes:
        set_parts.append("internal_notes = :notes")
        params["notes"] = body.notes

    await db.execute(
        text(f"UPDATE service_orders SET {', '.join(set_parts)} WHERE id = :id"),
        params,
    )
    await db.commit()

    return await _get_order_or_404(db, order_id)


# =====================================================================
#  12. POST /api/service-orders/bulk-update
# =====================================================================


@router.post("/bulk-update")
async def bulk_update_orders(
    body: BulkUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Bulk update multiple orders. Returns per-order results."""
    results = []

    for oid in body.order_ids:
        try:
            result = await db.execute(
                text(
                    "SELECT * FROM service_orders "
                    "WHERE id = :id AND deleted_at IS NULL "
                    "AND (tenant_id::text = current_setting('app.current_user_sub', true) "
                    "     OR current_setting('app.is_ease_team', true) = 'true')"
                ),
                {"id": oid},
            )
            row = result.mappings().first()
            if not row:
                results.append({"id": oid, "success": False, "error": "Not found"})
                continue

            order = dict(row)
            updates = dict(body.updates)

            # Validate status transition if present
            if "status" in updates:
                requested = updates["status"]
                allowed = STATUS_TRANSITIONS.get(order["status"], [])
                if requested not in allowed:
                    results.append({
                        "id": oid,
                        "success": False,
                        "error": (
                            f"Cannot transition from '{order['status']}' to '{requested}'. "
                            f"Valid: {', '.join(allowed)}"
                        ),
                    })
                    continue

                if requested == "completed":
                    updates["completed_at"] = datetime.now(timezone.utc).isoformat()

            updates["updated_at"] = datetime.now(timezone.utc).isoformat()

            set_clauses = []
            params: dict[str, Any] = {"id": oid}
            for key, value in updates.items():
                safe_key = f"u_{key}"
                set_clauses.append(f"{key} = :{safe_key}")
                params[safe_key] = value

            await db.execute(
                text(f"UPDATE service_orders SET {', '.join(set_clauses)} WHERE id = :id"),
                params,
            )
            results.append({"id": oid, "success": True})

        except Exception as exc:
            results.append({"id": oid, "success": False, "error": str(exc)})

    await db.commit()
    return {"results": results}


# =====================================================================
#  13. POST /api/service-orders/{id}/documents — Document upload
# =====================================================================


@router.post("/{order_id}/documents")
async def upload_document(
    order_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Upload/attach a document to the order.

    Validates: PDF, DOC, DOCX, JPG, PNG only. Max 10MB per file, 5 files per order.
    """
    order = await _get_order_or_404(db, order_id)

    # Validate file extension
    original_name = file.filename or "unknown"
    ext = os.path.splitext(original_name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext}' not allowed. Accepted: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    # Validate content type
    content_type = file.content_type or "application/octet-stream"
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Content type '{content_type}' not allowed. Accepted: PDF, DOC, DOCX, JPG, PNG.",
        )

    # Check existing document count
    existing_docs = order.get("documents") or []
    if isinstance(existing_docs, str):
        existing_docs = json.loads(existing_docs)
    if len(existing_docs) >= MAX_FILES_PER_ORDER:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_FILES_PER_ORDER} files per order. Remove a file before uploading.",
        )

    # Read and validate file size
    file_content = await file.read()
    file_size = len(file_content)
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds {MAX_FILE_SIZE // (1024 * 1024)}MB limit ({file_size} bytes).",
        )

    file_id = str(_uuid.uuid4())

    # Store to local uploads or S3
    upload_dir = os.environ.get("UPLOAD_DIR", "/tmp/uploads")
    os.makedirs(upload_dir, exist_ok=True)
    file_path = os.path.join(upload_dir, f"{file_id}_{original_name}")

    with open(file_path, "wb") as f:
        f.write(file_content)

    doc_entry = {
        "id": file_id,
        "filename": original_name,
        "content_type": content_type,
        "size": file_size,
        "path": file_path,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "uploaded_by": getattr(current_user, "sub", None),
    }

    existing_docs.append(doc_entry)

    now = datetime.now(timezone.utc).isoformat()
    await db.execute(
        text(
            "UPDATE service_orders SET documents = :docs::jsonb, updated_at = :now "
            "WHERE id = :id"
        ),
        {"docs": json.dumps(existing_docs), "now": now, "id": order_id},
    )

    await _log_activity(
        db, order_id, "document_uploaded",
        f"Document uploaded: {original_name} ({file_size} bytes)",
        getattr(current_user, "sub", None),
        {"filename": original_name, "content_type": content_type, "size": file_size},
    )

    await db.commit()

    return {
        "document": doc_entry,
        "total_documents": len(existing_docs),
    }


# =====================================================================
#  14. GET /api/service-orders/{id}/activity-log
# =====================================================================


@router.get("/{order_id}/activity-log")
async def get_activity_log(
    order_id: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return chronological activity log for a service order."""
    await _get_order_or_404(db, order_id)

    count_result = await db.execute(
        text(
            "SELECT count(*) FROM service_order_activity_log "
            "WHERE service_order_id = :oid"
        ),
        {"oid": order_id},
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            "SELECT al.*, "
            "  CONCAT(u.first_name, ' ', u.last_name) AS performed_by_name "
            "FROM service_order_activity_log al "
            "LEFT JOIN public_users u ON u.id::text = al.performed_by "
            "WHERE al.service_order_id = :oid "
            "ORDER BY al.created_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {"oid": order_id, "limit": per_page, "offset": (page - 1) * per_page},
    )

    items = []
    for r in rows.mappings().all():
        row = dict(r)
        if row.get("metadata") and isinstance(row["metadata"], str):
            try:
                row["metadata"] = json.loads(row["metadata"])
            except (json.JSONDecodeError, TypeError):
                pass
        items.append(row)

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }


# =====================================================================
#  15. POST /api/service-orders/{id}/notes
# =====================================================================


@router.post("/{order_id}/notes")
async def add_note(
    order_id: str,
    body: NoteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Add a note to the order. Internal notes visible only to team."""
    await _get_order_or_404(db, order_id)

    note_id = str(_uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    user_sub = getattr(current_user, "sub", None)

    await db.execute(
        text("""
            INSERT INTO service_order_notes (
                id, service_order_id, content, is_internal,
                created_by, created_at
            ) VALUES (
                :id, :order_id, :content, :is_internal,
                :created_by, :created_at
            )
        """),
        {
            "id": note_id,
            "order_id": order_id,
            "content": body.content,
            "is_internal": body.is_internal,
            "created_by": user_sub,
            "created_at": now,
        },
    )

    await _log_activity(
        db, order_id,
        "note_added",
        f"{'Internal' if body.is_internal else 'Client-visible'} note added",
        user_sub,
        {"note_id": note_id, "is_internal": body.is_internal},
    )

    await db.commit()

    # Fetch the inserted note with author name
    result = await db.execute(
        text(
            "SELECT n.*, "
            "  CONCAT(u.first_name, ' ', u.last_name) AS created_by_name "
            "FROM service_order_notes n "
            "LEFT JOIN public_users u ON u.id::text = n.created_by "
            "WHERE n.id = :nid"
        ),
        {"nid": note_id},
    )
    note = result.mappings().first()

    return dict(note) if note else {"id": note_id, "status": "created"}


# =====================================================================
#  16. GET /api/service-orders/{id}/notes
# =====================================================================


@router.get("/{order_id}/notes")
async def list_notes(
    order_id: str,
    include_internal: bool = Query(True),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List notes for a service order. Team members see all; future portal hides internal."""
    await _get_order_or_404(db, order_id)

    conditions = ["n.service_order_id = :oid"]
    params: dict[str, Any] = {"oid": order_id}
    if not include_internal:
        conditions.append("n.is_internal = false")
    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM service_order_notes n WHERE {where}"),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    rows = await db.execute(
        text(
            f"SELECT n.*, "
            f"  CONCAT(u.first_name, ' ', u.last_name) AS created_by_name "
            f"FROM service_order_notes n "
            f"LEFT JOIN public_users u ON u.id::text = n.created_by "
            f"WHERE {where} "
            f"ORDER BY n.created_at DESC "
            f"LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    items = [dict(r) for r in rows.mappings().all()]
    return paginated_response(items, total, page, per_page)


# =====================================================================
#  ERA-403: Service Order ↔ Task Integration
# =====================================================================


class TaskLinkRequest(BaseModel):
    task_id: str


@router.post("/{order_id}/link-task")
async def link_task(
    order_id: str,
    body: TaskLinkRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Manually link an existing task to a service order."""
    await _get_order_or_404(db, order_id)

    task_result = await db.execute(
        text("SELECT id FROM tasks WHERE id = :tid AND deleted_at IS NULL"),
        {"tid": body.task_id},
    )
    if not task_result.first():
        raise HTTPException(status_code=404, detail="Task not found")

    await service_order_task_sync.link_task_to_order(db, order_id, body.task_id)
    return {"linked": True, "order_id": order_id, "task_id": body.task_id}


@router.delete("/{order_id}/link-task")
async def unlink_task(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Remove task link from a service order."""
    await _get_order_or_404(db, order_id)
    await service_order_task_sync.unlink_task_from_order(db, order_id)
    return {"unlinked": True, "order_id": order_id}


@router.get("/{order_id}/task")
async def get_linked_task(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get the task linked to a service order, if any."""
    order = await _get_order_or_404(db, order_id)
    if not order.get("task_id"):
        return None

    result = await db.execute(
        text(
            "SELECT id, client_id, title, description, status, priority, "
            "due_date, assigned_to_id, service_order_id, created_at, updated_at "
            "FROM tasks WHERE id = :tid AND deleted_at IS NULL"
        ),
        {"tid": str(order["task_id"])},
    )
    row = result.first()
    if not row:
        return None
    return dict(row._mapping)


class TaskSettingUpdate(BaseModel):
    auto_create_tasks_for_orders: bool


@router.put("/settings/task-sync")
async def update_task_sync_setting(
    body: TaskSettingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Toggle auto-creation of tasks for service orders."""
    await db.execute(
        text(
            "INSERT INTO tenant_settings (id, key, value, updated_at) "
            "VALUES (gen_random_uuid(), 'auto_create_tasks_for_orders', :val, now()) "
            "ON CONFLICT (key) DO UPDATE SET value = :val, updated_at = now()"
        ),
        {"val": str(body.auto_create_tasks_for_orders).lower()},
    )
    await db.commit()
    return {"auto_create_tasks_for_orders": body.auto_create_tasks_for_orders}


@router.get("/settings/task-sync")
async def get_task_sync_setting(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get current task sync settings."""
    enabled = await service_order_task_sync.get_setting_auto_create(db)
    return {"auto_create_tasks_for_orders": enabled}
