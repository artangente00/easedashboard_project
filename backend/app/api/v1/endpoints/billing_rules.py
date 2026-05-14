"""ERA-304: Billing Rules API — preview and reporting endpoints.

GET /api/v1/billing-rules/check  — preview applicable rules for a hypothetical order
GET /api/v1/billing-rules/report — comp/waiver report for finance review
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.services.billing_rules import preview_billing_rules, get_comp_report

router = APIRouter(prefix="/billing-rules", tags=["billing-rules"])


@router.get("/check")
async def check_billing_rules(
    client_id: str = Query(..., description="Client UUID"),
    filing_type: str = Query(..., description="Filing type"),
    jurisdiction_code: str = Query(..., description="2-letter jurisdiction code"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Preview what billing rules would apply to a hypothetical order."""
    filing_type = filing_type.lower().strip()
    jurisdiction_code = jurisdiction_code.upper().strip()

    result = await preview_billing_rules(
        db,
        client_id=client_id,
        filing_type=filing_type,
        jurisdiction_code=jurisdiction_code,
    )
    return result


@router.get("/report")
async def billing_rules_report(
    start_date: str = Query(..., description="Start date (ISO 8601, e.g. 2026-01-01)"),
    end_date: str = Query(..., description="End date (ISO 8601, e.g. 2026-04-01)"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Comp/waiver report grouped by billing_code for finance review."""
    result = await get_comp_report(db, start_date=start_date, end_date=end_date)
    return result
