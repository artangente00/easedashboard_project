"""Elite RA Billing endpoints — Stripe invoicing on the Elite RA account.

Separate from the main /billing endpoints which use the EASE platform Stripe account.
These endpoints handle Elite Registered Agent service invoicing:
  - Create Stripe invoices from billing_items
  - List Elite RA invoices for a client
  - Customer portal for the Elite RA Stripe account
  - Webhook handler (signature-verified, no auth)
"""

from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.services import elite_ra_stripe_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/elite-ra-billing", tags=["elite-ra-billing"])


# ── Request bodies ────────────────────────────────────────────────────────────


class CreateInvoiceRequest(BaseModel):
    billing_item_ids: list[str]


# ── Endpoints ─────────────────────────────────────────────────────────────────


@router.post("/invoice/{client_id}")
async def create_invoice(
    client_id: str,
    body: CreateInvoiceRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create a Stripe invoice on the Elite RA account from billing items."""
    try:
        result = await elite_ra_stripe_service.create_invoice_from_billing_items(
            db=db,
            client_id=client_id,
            billing_item_ids=body.billing_item_ids,
        )
        await db.commit()
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception as exc:
        logger.error("Elite RA invoice creation failed: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to create invoice")


@router.get("/invoices/{client_id}")
async def list_invoices(
    client_id: str,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List Elite RA Stripe invoices for a client."""
    return await elite_ra_stripe_service.list_invoices(db, client_id, limit=limit)


@router.get("/portal/{client_id}")
async def get_portal_url(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Generate a Stripe Customer Portal URL on the Elite RA account."""
    try:
        url = await elite_ra_stripe_service.get_portal_url(db, client_id)
        return {"url": url}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))


# ── Webhook (NO AUTH — validated via Elite RA Stripe signature) ───────────────


@router.post("/webhooks/stripe")
async def elite_ra_stripe_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Handle Elite RA Stripe webhook events. No auth — signature-verified."""
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")
    if not sig_header:
        raise HTTPException(status_code=400, detail="Missing stripe-signature header")
    try:
        result = await elite_ra_stripe_service.handle_webhook(db, payload, sig_header)
        await db.commit()
        return result
    except Exception as exc:
        logger.error("Elite RA webhook error: %s", exc, exc_info=True)
        raise HTTPException(status_code=400, detail=str(exc))
