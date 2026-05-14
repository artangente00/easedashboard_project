"""ERA-301: Stripe billing endpoints for Elite RA service orders.

Five endpoints:
  1. POST /service-orders/{id}/create-invoice — Create + send Stripe invoice
  2. POST /webhooks/elite-stripe — Webhook handler (no auth, signature-verified)
  3. POST /service-orders/{id}/create-ra-subscription — $125/yr RA renewal
  4. GET  /service-orders/{id}/invoice — Invoice details from Stripe
  5. POST /service-orders/{id}/create-annual-filing-order — Child order for renewal

Uses the ELITE RA Stripe account (STRIPE_SECRET_KEY_ELITE_RA),
separate from the main EASE platform billing account.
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

router = APIRouter(prefix="/service-orders", tags=["service-order-billing"])


# ── Schemas ──────────────────────────────────────────────────────────────────


class AnnualFilingRequest(BaseModel):
    due_date: Optional[str] = None


# ── 1. POST /service-orders/{id}/create-invoice ─────────────────────────────


@router.post("/{order_id}/create-invoice")
async def create_invoice(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create and send a Stripe invoice for a service order.

    Order must be in 'pending_invoice' status. Creates a single line item
    with description "{Filing Type} — {Jurisdiction}". Transitions order
    to 'invoice_sent' and stores the stripe_invoice_id.
    """
    try:
        result = await elite_ra_stripe_service.create_service_order_invoice(
            db=db, order_id=order_id,
        )
        await db.commit()
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception as exc:
        logger.error(
            "Failed to create invoice for order %s: %s",
            order_id, exc, exc_info=True,
        )
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create invoice: {exc}",
        )


# ── 2. POST /webhooks/elite-stripe ──────────────────────────────────────────

webhook_router = APIRouter(tags=["elite-stripe-webhook"])


@webhook_router.post("/webhooks/elite-stripe")
async def elite_stripe_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Handle Elite RA Stripe webhook events for service order billing.

    NO AUTH — validated via Stripe webhook signature.
    Must be idempotent (safe to receive duplicate events).

    Handles:
      - invoice.paid → order status → ready_to_file
      - invoice.payment_failed → order status → overdue
      - customer.subscription.updated → RA renewal status update
    """
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")
    if not sig_header:
        raise HTTPException(
            status_code=400, detail="Missing stripe-signature header",
        )
    try:
        result = await elite_ra_stripe_service.handle_service_order_webhook(
            db, payload, sig_header,
        )
        await db.commit()
        return result
    except Exception as exc:
        logger.error(
            "Elite Stripe webhook error: %s", exc, exc_info=True,
        )
        raise HTTPException(status_code=400, detail=str(exc))


# ── 3. POST /service-orders/{id}/create-ra-subscription ─────────────────────


@router.post("/{order_id}/create-ra-subscription")
async def create_ra_subscription(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create a $125/year Stripe subscription for RA renewal.

    Only for filing_type='registered_agent' orders with status='completed'.
    Sets up annual billing with auto-invoice 60 days before renewal.
    """
    try:
        result = await elite_ra_stripe_service.create_ra_subscription(
            db=db, order_id=order_id,
        )
        await db.commit()
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception as exc:
        logger.error(
            "Failed to create RA subscription for order %s: %s",
            order_id, exc, exc_info=True,
        )
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create RA subscription: {exc}",
        )


# ── 4. GET /service-orders/{id}/invoice ──────────────────────────────────────


@router.get("/{order_id}/invoice")
async def get_invoice(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get Stripe invoice details for a service order.

    Returns invoice URL, status, amount, and PDF link.
    """
    try:
        return await elite_ra_stripe_service.get_service_order_invoice(
            db=db, order_id=order_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception as exc:
        logger.error(
            "Failed to get invoice for order %s: %s",
            order_id, exc, exc_info=True,
        )
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve invoice: {exc}",
        )


# ── 5. POST /service-orders/{id}/create-annual-filing-order ─────────────────


@router.post("/{order_id}/create-annual-filing-order")
async def create_annual_filing_order(
    order_id: str,
    body: AnnualFilingRequest = AnnualFilingRequest(),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Create a child service order for annual filing renewal.

    Called by billing automation (ERA-303) when deadline approaches.
    Copies all fields from parent order, links via parent_order_id,
    and sets status='pending_invoice' for normal billing flow.
    """
    try:
        result = await elite_ra_stripe_service.create_annual_filing_order(
            db=db,
            parent_order_id=order_id,
            new_due_date=body.due_date,
        )
        await db.commit()
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error(
            "Failed to create annual filing order from %s: %s",
            order_id, exc, exc_info=True,
        )
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create annual filing order: {exc}",
        )
