"""Elite RA Additional Services — fee lookup, CoGS, misc filings, no-charge rules, service orders."""
from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_internal
from app.schemas.common import paginated_response

router = APIRouter(prefix="/elite-ra", tags=["elite-ra-additional"])

DEFAULT_SERVICE_FEE = Decimal("100.00")


# ── Schemas ─────────────────────────────────────────────────────────────


class FeeLookupResponse(BaseModel):
    state_fee: Optional[float] = None
    service_fee: float = 100.0
    total_fee: float = 0.0
    speed_options: list[dict] = []
    billing_code_if_comp: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class CogsResponse(BaseModel):
    state_code: str
    document_name: str
    standard_fee: Optional[float] = None
    expedited_fee: Optional[float] = None
    online_available: bool = False
    portal_url: Optional[str] = None
    standard_processing: Optional[str] = None
    expedited_processing: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class MiscFilingResponse(BaseModel):
    id: str
    category: Optional[str] = None
    filing_type: str
    description: Optional[str] = None
    common_states: Optional[str] = None
    state_fee_range: Optional[str] = None
    service_fee: Optional[float] = None
    handling_instructions: Optional[str] = None
    requires_pre_approval: bool = False
    turnaround_time: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class NoChargeRuleResponse(BaseModel):
    id: str
    scenario_category: Optional[str] = None
    scenario_description: str
    waive_service_fee: bool = False
    waive_state_fee: bool = False
    approval_required: bool = False
    approval_authority: Optional[str] = None
    conditions: Optional[str] = None
    billing_code: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class CreateServiceOrderBody(BaseModel):
    service_type: str
    entity_type: Optional[str] = None
    state_code: Optional[str] = None
    speed_tier: str = "STANDARD"
    filing_type: Optional[str] = None
    notes: Optional[str] = None


class ServiceOrderResponse(BaseModel):
    id: str
    client_id: str
    service_type: str
    entity_type: Optional[str] = None
    state_code: Optional[str] = None
    filing_type: Optional[str] = None
    domestic_foreign: str = "DOMESTIC"
    speed_tier: str = "STANDARD"
    state_fee: Optional[float] = None
    service_fee: Optional[float] = None
    total_fee: Optional[float] = None
    billing_code: Optional[str] = None
    pre_approval_required: bool = False
    pre_approval_status: str = "not_required"
    pre_approval_notes: Optional[str] = None
    notes: Optional[str] = None
    status: str = "DRAFT"
    model_config = ConfigDict(from_attributes=True)


class ApprovalAction(BaseModel):
    action: str  # 'approve' or 'deny'
    notes: Optional[str] = None


# ── Helpers ─────────────────────────────────────────────────────────────


def _volume_discount(entity_count: int, service_fee: Decimal) -> Decimal:
    """Apply volume discount to service fee only."""
    if entity_count >= 25:
        return service_fee * Decimal("0.80")
    if entity_count >= 10:
        return service_fee * Decimal("0.85")
    if entity_count >= 5:
        return service_fee * Decimal("0.90")
    return service_fee


async def _detect_domestic_foreign(
    db: AsyncSession, client_id: str, state_code: str
) -> str:
    """If entity's formation_state == state_code → DOMESTIC, else FOREIGN."""
    result = await db.execute(
        text("""
            SELECT jurisdiction FROM registered_agent_services
            WHERE client_id = :client_id AND status = 'ACTIVE'
            LIMIT 1
        """),
        {"client_id": client_id},
    )
    row = result.first()
    if row and row[0] and row[0].upper() == state_code.upper():
        return "DOMESTIC"
    return "FOREIGN"


async def _is_existing_ra_client(db: AsyncSession, client_id: str) -> bool:
    """Check if client has an active RA service."""
    result = await db.execute(
        text("""
            SELECT 1 FROM registered_agent_services
            WHERE client_id = :client_id AND status = 'ACTIVE'
            LIMIT 1
        """),
        {"client_id": client_id},
    )
    return result.first() is not None


async def _client_entity_count(db: AsyncSession, client_id: str) -> int:
    """Count active RA entities for volume discount."""
    result = await db.execute(
        text("""
            SELECT COUNT(*) FROM registered_agent_services
            WHERE client_id = :client_id AND status = 'ACTIVE'
        """),
        {"client_id": client_id},
    )
    return result.scalar() or 0


# ── Endpoints ───────────────────────────────────────────────────────────


@router.get("/fee-lookup")
async def fee_lookup(
    state_code: str = Query(...),
    service_type: str = Query(...),
    entity_type: str = Query("LLC"),
    domestic_foreign: str = Query("DOMESTIC"),
    speed_tier: str = Query("STANDARD"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Look up fee for a given service configuration."""
    state_fee: Optional[Decimal] = None
    service_fee = DEFAULT_SERVICE_FEE
    billing_code: Optional[str] = None
    speed_options: list[dict] = []

    if service_type in ("AMENDMENT", "CHANGE_OF_AGENT", "DISSOLUTION", "WITHDRAWAL"):
        result = await db.execute(
            text("""
                SELECT standard_fee, expedited_fee, same_day_fee,
                       standard_days, expedited_days, same_day_available
                FROM additional_service_rules
                WHERE state_code = :sc AND service_type = :st
                  AND entity_type = :et AND domestic_foreign = :df
            """),
            {"sc": state_code, "st": service_type, "et": entity_type, "df": domestic_foreign},
        )
        row = result.first()
        if row:
            state_fee = row.standard_fee
            speed_options.append({"tier": "STANDARD", "fee": float(row.standard_fee or 0), "days": row.standard_days})
            if row.expedited_fee is not None:
                speed_options.append({"tier": "EXPEDITED", "fee": float(row.expedited_fee), "days": row.expedited_days})
            if row.same_day_available and row.same_day_fee is not None:
                speed_options.append({"tier": "SAME_DAY", "fee": float(row.same_day_fee), "days": 0})
            if speed_tier == "EXPEDITED" and row.expedited_fee is not None:
                state_fee = row.expedited_fee
            elif speed_tier == "SAME_DAY" and row.same_day_fee is not None:
                state_fee = row.same_day_fee

    elif service_type == "CERTIFICATE_OF_GOOD_STANDING":
        result = await db.execute(
            text("SELECT standard_fee, expedited_fee FROM cogs_rules WHERE state_code = :sc"),
            {"sc": state_code},
        )
        row = result.first()
        if row:
            state_fee = row.standard_fee
            speed_options.append({"tier": "STANDARD", "fee": float(row.standard_fee or 0)})
            if row.expedited_fee is not None:
                speed_options.append({"tier": "EXPEDITED", "fee": float(row.expedited_fee)})
            if speed_tier == "EXPEDITED" and row.expedited_fee is not None:
                state_fee = row.expedited_fee

    elif service_type == "MISCELLANEOUS":
        # No state fee from this table — it varies
        state_fee = Decimal("0")
        service_fee = DEFAULT_SERVICE_FEE

    total = (state_fee or Decimal("0")) + service_fee

    return FeeLookupResponse(
        state_fee=float(state_fee) if state_fee is not None else None,
        service_fee=float(service_fee),
        total_fee=float(total),
        speed_options=speed_options,
        billing_code_if_comp=billing_code,
    )


@router.get("/cogs/{state_code}")
async def get_cogs_rule(
    state_code: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return CoGS rule for a state."""
    result = await db.execute(
        text("SELECT * FROM cogs_rules WHERE state_code = :sc"),
        {"sc": state_code.upper()},
    )
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail=f"No CoGS rule for {state_code}")
    return dict(row)


@router.get("/misc-filings")
async def list_misc_filings(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return all 17 misc filing categories."""
    count_result = await db.execute(text("SELECT COUNT(*) FROM misc_filing_rules"))
    total = count_result.scalar() or 0

    result = await db.execute(
        text("SELECT * FROM misc_filing_rules ORDER BY category, filing_type LIMIT :limit OFFSET :offset"),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.get("/no-charge-rules")
async def list_no_charge_rules(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return all 14 no-charge scenarios."""
    count_result = await db.execute(text("SELECT COUNT(*) FROM no_charge_rules"))
    total = count_result.scalar() or 0

    result = await db.execute(
        text("SELECT * FROM no_charge_rules ORDER BY scenario_category LIMIT :limit OFFSET :offset"),
        {"limit": per_page, "offset": (page - 1) * per_page},
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.get("/service-orders")
async def list_service_orders(
    status: Optional[str] = Query(None),
    pre_approval_status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List service orders, optionally filtered by status or pre-approval status."""
    clauses = ["1=1"]
    params: dict = {}

    if status:
        clauses.append("so.status = :status")
        params["status"] = status
    if pre_approval_status:
        clauses.append("so.pre_approval_status = :pas")
        params["pas"] = pre_approval_status

    where = " AND ".join(clauses)

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM service_order so WHERE {where}"),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    result = await db.execute(
        text(f"""
            SELECT so.*, c.name AS client_name
            FROM service_order so
            LEFT JOIN clients c ON c.id = so.client_id
            WHERE {where}
            ORDER BY so.created_at DESC
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.post("/clients/{client_id}/service-orders")
async def create_service_order(
    client_id: UUID,
    body: CreateServiceOrderBody,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create a new service order with automatic fee calculation."""
    state_code = body.state_code or ""
    service_type = body.service_type
    entity_type = body.entity_type or "LLC"
    speed_tier = body.speed_tier

    # Auto-detect domestic/foreign
    domestic_foreign = "DOMESTIC"
    if state_code:
        domestic_foreign = await _detect_domestic_foreign(db, str(client_id), state_code)

    # Calculate fees
    state_fee = Decimal("0")
    service_fee = DEFAULT_SERVICE_FEE
    billing_code: Optional[str] = None
    pre_approval_required = False
    pre_approval_status = "not_required"
    filing_type = body.filing_type

    if service_type in ("AMENDMENT", "CHANGE_OF_AGENT", "DISSOLUTION", "WITHDRAWAL"):
        result = await db.execute(
            text("""
                SELECT standard_fee, expedited_fee, same_day_fee
                FROM additional_service_rules
                WHERE state_code = :sc AND service_type = :st
                  AND entity_type = :et AND domestic_foreign = :df
            """),
            {"sc": state_code, "st": service_type, "et": entity_type, "df": domestic_foreign},
        )
        row = result.first()
        if row:
            if speed_tier == "EXPEDITED" and row.expedited_fee is not None:
                state_fee = row.expedited_fee
            elif speed_tier == "SAME_DAY" and row.same_day_fee is not None:
                state_fee = row.same_day_fee
            else:
                state_fee = row.standard_fee or Decimal("0")

        # Change of Agent for existing RA client → waive service fee
        if service_type == "CHANGE_OF_AGENT":
            is_existing = await _is_existing_ra_client(db, str(client_id))
            if is_existing:
                service_fee = Decimal("0")
                billing_code = "COMP-BUNDLE-COA"

    elif service_type == "CERTIFICATE_OF_GOOD_STANDING":
        result = await db.execute(
            text("SELECT standard_fee, expedited_fee FROM cogs_rules WHERE state_code = :sc"),
            {"sc": state_code},
        )
        row = result.first()
        if row:
            if speed_tier == "EXPEDITED" and row.expedited_fee is not None:
                state_fee = row.expedited_fee
            else:
                state_fee = row.standard_fee or Decimal("0")

    elif service_type == "MISCELLANEOUS" and filing_type:
        result = await db.execute(
            text("""
                SELECT service_fee, requires_pre_approval
                FROM misc_filing_rules
                WHERE filing_type = :ft
            """),
            {"ft": filing_type},
        )
        row = result.first()
        if row:
            if row.service_fee is not None:
                service_fee = row.service_fee
            if row.requires_pre_approval:
                pre_approval_required = True
                pre_approval_status = "pending"
        # state fee varies — set to 0, user can override
        state_fee = Decimal("0")

    # Apply no-charge rules
    # Check for CoGS bundled with Foreign Qualification
    if service_type == "CERTIFICATE_OF_GOOD_STANDING":
        nc = await db.execute(
            text("SELECT billing_code FROM no_charge_rules WHERE billing_code = 'COMP-BUNDLE-COGS'"),
        )
        nc_row = nc.first()
        if nc_row:
            # Check if client has a pending foreign qual order
            fq_check = await db.execute(
                text("""
                    SELECT 1 FROM service_order
                    WHERE client_id = :cid AND service_type = 'MISCELLANEOUS'
                      AND filing_type = 'Foreign Registration'
                      AND status NOT IN ('CANCELLED', 'COMPLETED')
                    LIMIT 1
                """),
                {"cid": str(client_id)},
            )
            if fq_check.first():
                service_fee = Decimal("0")
                billing_code = "COMP-BUNDLE-COGS"

    # Volume discount on service fee
    if service_fee > 0:
        entity_count = await _client_entity_count(db, str(client_id))
        service_fee = _volume_discount(entity_count, service_fee)

    total_fee = state_fee + service_fee

    # Insert the service order
    result = await db.execute(
        text("""
            INSERT INTO service_order
                (client_id, service_type, entity_type, state_code, filing_type,
                 domestic_foreign, speed_tier, state_fee, service_fee, total_fee,
                 billing_code, pre_approval_required, pre_approval_status,
                 notes, status, created_by)
            VALUES
                (:client_id, :service_type, :entity_type, :state_code, :filing_type,
                 :domestic_foreign, :speed_tier, :state_fee, :service_fee, :total_fee,
                 :billing_code, :pre_approval_required, :pre_approval_status,
                 :notes, :status, :created_by)
            RETURNING *
        """),
        {
            "client_id": str(client_id),
            "service_type": service_type,
            "entity_type": entity_type,
            "state_code": state_code,
            "filing_type": filing_type,
            "domestic_foreign": domestic_foreign,
            "speed_tier": speed_tier,
            "state_fee": float(state_fee),
            "service_fee": float(service_fee),
            "total_fee": float(total_fee),
            "billing_code": billing_code,
            "pre_approval_required": pre_approval_required,
            "pre_approval_status": pre_approval_status,
            "notes": body.notes,
            "status": "PENDING_APPROVAL" if pre_approval_required else "DRAFT",
            "created_by": await resolve_internal_user_id(db, current_user),
        },
    )
    await db.commit()
    order = result.mappings().first()
    return dict(order)


@router.patch("/service-orders/{order_id}/approval")
async def handle_approval(
    order_id: UUID,
    body: ApprovalAction,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Approve or deny a service order that requires pre-approval."""
    new_status = "approved" if body.action == "approve" else "denied"
    order_status = "DRAFT" if body.action == "approve" else "CANCELLED"

    result = await db.execute(
        text("""
            UPDATE service_order
            SET pre_approval_status = :pas,
                pre_approval_notes = :notes,
                status = :order_status,
                updated_at = NOW()
            WHERE id = :oid AND pre_approval_status = 'pending'
            RETURNING *
        """),
        {
            "pas": new_status,
            "notes": body.notes,
            "order_status": order_status,
            "oid": str(order_id),
        },
    )
    await db.commit()
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Order not found or already processed")
    return dict(row)
