"""Billing Items API — CRUD for RA billing line items."""
from __future__ import annotations

import logging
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

router = APIRouter(prefix="/billing-items", tags=["billing-items"])


# ── Schemas ─────────────────────────────────────────────────────────────


class BillingItemCreate(BaseModel):
    client_id: str
    filing_request_id: Optional[str] = None
    ra_service_id: Optional[str] = None
    description: str
    type: str  # FILING, RA_ANNUAL, OTHER
    provider_cost: Optional[float] = None
    state_fee: Optional[float] = None
    elite_margin: float
    total_amount: float


# ── Endpoints ───────────────────────────────────────────────────────────


@router.get("")
async def list_billing_items(
    client_id: Optional[str] = Query(None),
    invoice_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List billing items, optionally filtered by client_id, invoice_id, type."""
    conditions = ["1=1"]
    params: dict = {}

    if client_id:
        conditions.append("bi.client_id = :client_id")
        params["client_id"] = client_id
    if invoice_id:
        conditions.append("bi.invoice_id = :invoice_id")
        params["invoice_id"] = invoice_id
    if type:
        conditions.append("bi.type = :type")
        params["type"] = type

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT COUNT(*) FROM billing_items bi WHERE {where}"),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    result = await db.execute(
        text(f"""
            SELECT bi.*
            FROM billing_items bi
            WHERE {where}
            ORDER BY bi.created_at DESC
            LIMIT :limit OFFSET :offset
        """),
        params,
    )
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)


@router.post("", status_code=201)
async def create_billing_item(
    body: BillingItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new billing item."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create billing items")
    result = await db.execute(
        text("""
            INSERT INTO billing_items
                (client_id, filing_request_id, ra_service_id, description,
                 type, provider_cost, state_fee, elite_margin, total_amount,
                 billing_status)
            VALUES
                (:client_id, :filing_request_id, :ra_service_id, :description,
                 :type, :provider_cost, :state_fee, :elite_margin, :total_amount,
                 'READY_FOR_BILLING')
            RETURNING *
        """),
        {
            "client_id": body.client_id,
            "filing_request_id": body.filing_request_id,
            "ra_service_id": body.ra_service_id,
            "description": body.description,
            "type": body.type,
            "provider_cost": body.provider_cost,
            "state_fee": body.state_fee,
            "elite_margin": body.elite_margin,
            "total_amount": body.total_amount,
        },
    )
    await db.commit()
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=500, detail="Failed to create billing item")
    return dict(row)
