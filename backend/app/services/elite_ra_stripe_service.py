"""Elite RA Stripe service — uses a SEPARATE Stripe account from EASE platform.

This service manages invoicing for Elite Registered Agent additional services
(DBA filings, RA annual fees, etc.) on the Elite RA Stripe account.
The payment flow:
  1. Billing items created in billing_items table (internal ledger)
  2. This service creates a Stripe invoice on the Elite RA account
  3. Client pays via Stripe-hosted invoice page
  4. Webhook fires → billing_item status → PAID_CLOSED
  5. Filing queue entry transitions to PENDING (ready for filing)
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from uuid import uuid4

import stripe
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings

logger = logging.getLogger(__name__)

# ── Tenant helper ─────────────────────────────────────────────────────────────


async def _get_tenant_id(db: AsyncSession) -> str:
    """Get the current tenant_id from the PostgreSQL session variable.

    Falls back to extracting it from the service order or client context.
    Used as defense-in-depth alongside RLS.
    """
    result = await db.execute(
        text("SELECT current_setting('app.current_tenant_ids', true)")
    )
    val = result.scalar()
    return val or ""

# ── Separate Stripe client for Elite RA account ─────────────────────────────

_elite_ra_stripe: stripe.StripeClient | None = None


def _get_client() -> stripe.StripeClient:
    """Lazy-init the Elite RA Stripe client."""
    global _elite_ra_stripe
    if _elite_ra_stripe is None:
        key = settings.STRIPE_SECRET_KEY_ELITE_RA
        if not key:
            raise RuntimeError(
                "STRIPE_SECRET_KEY_ELITE_RA not configured. "
                "Set it in environment variables or .env."
            )
        _elite_ra_stripe = stripe.StripeClient(key)
    return _elite_ra_stripe


# ── Customer management ──────────────────────────────────────────────────────


async def get_or_create_customer(
    db: AsyncSession,
    client_id: str,
    tenant_id: str | None = None,
) -> str:
    """Return Elite RA Stripe customer ID for a client, creating if needed."""
    # 1. Check DB for existing Elite RA customer (tenant-scoped)
    if not tenant_id:
        tenant_id = await _get_tenant_id(db)
    query = (
        "SELECT elite_ra_stripe_customer_id, name, email "
        "FROM clients WHERE id = :cid AND deleted_at IS NULL"
    )
    params: dict[str, Any] = {"cid": client_id}
    if tenant_id:
        query += " AND tenant_id = :tid"
        params["tid"] = tenant_id

    row = await db.execute(text(query), params)
    client = row.mappings().one_or_none()
    if not client:
        raise ValueError(f"Client {client_id} not found")

    if client["elite_ra_stripe_customer_id"]:
        return client["elite_ra_stripe_customer_id"]

    # 2. Create customer on Elite RA Stripe account
    sc = _get_client()
    name = client["name"] or "Unknown"
    email = client["email"] or ""

    # Search by email first
    existing = sc.customers.search(params={"query": f'email:"{email}"', "limit": 1})
    if existing.data:
        cust_id = existing.data[0].id
    else:
        customer = sc.customers.create(params={
            "name": name,
            "email": email,
            "metadata": {"client_id": client_id, "source": "ease_dashboard"},
        })
        cust_id = customer.id

    # 3. Persist (tenant-scoped update)
    update_query = "UPDATE clients SET elite_ra_stripe_customer_id = :sid WHERE id = :cid"
    update_params: dict[str, Any] = {"sid": cust_id, "cid": client_id}
    if tenant_id:
        update_query += " AND tenant_id = :tid"
        update_params["tid"] = tenant_id
    await db.execute(text(update_query), update_params)
    return cust_id


# ── Invoice creation ─────────────────────────────────────────────────────────


async def create_invoice_from_billing_items(
    db: AsyncSession,
    client_id: str,
    billing_item_ids: list[str],
) -> dict[str, Any]:
    """Create a Stripe invoice on the Elite RA account from billing items.

    Steps:
      1. Look up billing items from DB
      2. Get or create Elite RA Stripe customer
      3. Create invoice line items on Stripe
      4. Finalize and send the invoice
      5. Update billing_items with Stripe references
    """
    if not billing_item_ids:
        raise ValueError("No billing item IDs provided")

    tenant_id = await _get_tenant_id(db)

    # 1. Fetch billing items (tenant-scoped)
    placeholders = ", ".join(f":id_{i}" for i in range(len(billing_item_ids)))
    params: dict[str, Any] = {
        f"id_{i}": bid for i, bid in enumerate(billing_item_ids)
    }
    tenant_filter = ""
    if tenant_id:
        tenant_filter = " AND tenant_id = :tid"
        params["tid"] = tenant_id
    result = await db.execute(
        text(f"""
            SELECT billing_item_id, client_id, description,
                   total_amount, provider_cost, state_fee, elite_margin,
                   type, billing_status
            FROM billing_items
            WHERE billing_item_id IN ({placeholders}){tenant_filter}
        """),
        params,
    )
    items = [dict(r) for r in result.mappings().all()]

    if not items:
        raise ValueError("No billing items found for the given IDs")

    # Verify all items belong to the same client
    item_client_ids = {str(item["client_id"]) for item in items}
    if len(item_client_ids) > 1:
        raise ValueError("All billing items must belong to the same client")

    # 2. Get or create Elite RA Stripe customer
    cust_id = await get_or_create_customer(db, client_id)

    # 3. Create invoice line items on Stripe
    sc = _get_client()
    for item in items:
        amount_cents = int(float(item["total_amount"]) * 100)
        sc.invoice_items.create(params={
            "customer": cust_id,
            "amount": amount_cents,
            "currency": "usd",
            "description": item["description"],
            "metadata": {
                "billing_item_id": str(item["billing_item_id"]),
                "type": item["type"] or "OTHER",
            },
        })

    # 4. Create, finalize, and send the invoice
    invoice = sc.invoices.create(params={
        "customer": cust_id,
        "auto_advance": True,
        "collection_method": "send_invoice",
        "days_until_due": 14,
        "metadata": {
            "source": "ease_dashboard",
            "client_id": client_id,
        },
    })
    invoice = sc.invoices.finalize_invoice(invoice.id)
    invoice = sc.invoices.send_invoice(invoice.id)

    # 5. Update billing_items with Stripe references
    for item in items:
        await db.execute(
            text("""
                UPDATE billing_items
                SET stripe_invoice_id = :inv_id,
                    stripe_invoice_url = :inv_url,
                    stripe_payment_status = 'pending',
                    billing_status = 'INVOICE_SENT',
                    updated_at = NOW()
                WHERE billing_item_id = :bid
            """),
            {
                "inv_id": invoice.id,
                "inv_url": invoice.hosted_invoice_url,
                "bid": str(item["billing_item_id"]),
            },
        )

    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice.number,
        "hosted_invoice_url": invoice.hosted_invoice_url,
        "pdf_url": invoice.invoice_pdf,
        "amount_due": invoice.amount_due,
        "status": invoice.status,
    }


# ── Invoice listing ──────────────────────────────────────────────────────────


async def list_invoices(
    db: AsyncSession,
    client_id: str,
    limit: int = 20,
) -> list[dict[str, Any]]:
    """List Elite RA Stripe invoices for a client."""
    # Get the Elite RA customer ID (tenant-scoped)
    tenant_id = await _get_tenant_id(db)
    cust_query = "SELECT elite_ra_stripe_customer_id FROM clients WHERE id = :cid AND deleted_at IS NULL"
    cust_params: dict[str, Any] = {"cid": client_id}
    if tenant_id:
        cust_query += " AND tenant_id = :tid"
        cust_params["tid"] = tenant_id
    row = await db.execute(text(cust_query), cust_params)
    cust_id = row.scalar_one_or_none()
    if not cust_id:
        return []

    sc = _get_client()
    invoices = sc.invoices.list(params={
        "customer": cust_id,
        "limit": limit,
    })

    results: list[dict[str, Any]] = []
    for inv in invoices.data:
        results.append({
            "id": inv.id,
            "number": inv.number,
            "status": inv.status,
            "amount_due": inv.amount_due,
            "amount_paid": inv.amount_paid,
            "currency": inv.currency,
            "created": datetime.fromtimestamp(inv.created, tz=timezone.utc).isoformat(),
            "due_date": (
                datetime.fromtimestamp(inv.due_date, tz=timezone.utc).isoformat()
                if inv.due_date else None
            ),
            "hosted_url": inv.hosted_invoice_url,
            "pdf_url": inv.invoice_pdf,
        })
        if len(results) >= limit:
            break
    return results


# ── Portal ───────────────────────────────────────────────────────────────────


async def get_portal_url(
    db: AsyncSession,
    client_id: str,
) -> str:
    """Create a Stripe Customer Portal session on the Elite RA account."""
    cust_id = await get_or_create_customer(db, client_id)
    sc = _get_client()
    session = sc.billing_portal.sessions.create(params={
        "customer": cust_id,
        "return_url": "https://easecompliance.ai/billing",
    })
    return session.url


# ── Webhook handling ─────────────────────────────────────────────────────────


async def handle_webhook(
    db: AsyncSession,
    payload: bytes,
    sig_header: str,
) -> dict[str, Any]:
    """Verify and handle an Elite RA Stripe webhook event.

    Key event: invoice.payment_succeeded
      → Update billing_items to PAID_CLOSED
      → Transition linked filing_queue entries to PENDING
    """
    event = stripe.Webhook.construct_event(
        payload, sig_header, settings.STRIPE_WEBHOOK_SECRET_ELITE_RA
    )
    event_type = event["type"]
    data = event["data"]["object"]
    handled = True

    if event_type == "invoice.payment_succeeded":
        invoice_id = data["id"]
        logger.info("Elite RA invoice.payment_succeeded: %s", invoice_id)

        # 1. Update all billing_items linked to this Stripe invoice
        await db.execute(
            text("""
                UPDATE billing_items
                SET billing_status = 'PAID_CLOSED',
                    stripe_payment_status = 'paid',
                    updated_at = NOW()
                WHERE stripe_invoice_id = :inv_id
            """),
            {"inv_id": invoice_id},
        )

        # 2. Transition linked filing_queue entries to PENDING (ready for filing)
        #    Filing queue entries are linked via filing_request_id on billing_items
        await db.execute(
            text("""
                UPDATE filing_queue
                SET status = 'PENDING',
                    updated_at = NOW()
                WHERE filing_request_id IN (
                    SELECT filing_request_id
                    FROM billing_items
                    WHERE stripe_invoice_id = :inv_id
                      AND filing_request_id IS NOT NULL
                )
                AND status = 'PAYMENT_PENDING'
            """),
            {"inv_id": invoice_id},
        )

        # 3. Also transition RA service orders if linked
        await db.execute(
            text("""
                UPDATE registered_agent_services
                SET status = 'ACTIVE',
                    updated_at = NOW()
                WHERE ra_service_id IN (
                    SELECT ra_service_id
                    FROM billing_items
                    WHERE stripe_invoice_id = :inv_id
                      AND ra_service_id IS NOT NULL
                )
                AND status = 'PENDING_PAYMENT'
            """),
            {"inv_id": invoice_id},
        )

    elif event_type == "invoice.payment_failed":
        invoice_id = data["id"]
        logger.info("Elite RA invoice.payment_failed: %s", invoice_id)
        await db.execute(
            text("""
                UPDATE billing_items
                SET stripe_payment_status = 'failed',
                    billing_status = 'PAYMENT_PENDING',
                    updated_at = NOW()
                WHERE stripe_invoice_id = :inv_id
            """),
            {"inv_id": invoice_id},
        )

    else:
        handled = False

    return {"event_type": event_type, "handled": handled}


# ── Service Order Invoice ────────────────────────────────────────────────────


async def create_service_order_invoice(
    db: AsyncSession,
    order_id: str,
) -> dict[str, Any]:
    """Create and send a Stripe invoice for a service order.

    1. Verify order status is 'pending_invoice'
    2. Get or create Stripe customer from client email
    3. Create single invoice line item: "{Filing Type} — {Jurisdiction}"
    4. Finalize + send invoice
    5. Update service_order with stripe_invoice_id, status → invoice_sent
    """
    # 1. Fetch order (tenant-scoped)
    tenant_id = await _get_tenant_id(db)
    order_query = (
        "SELECT * FROM service_orders "
        "WHERE id = :oid AND deleted_at IS NULL"
    )
    order_params: dict[str, Any] = {"oid": order_id}
    if tenant_id:
        order_query += " AND tenant_id = :tid"
        order_params["tid"] = tenant_id

    result = await db.execute(text(order_query), order_params)
    order = result.mappings().first()
    if not order:
        raise ValueError(f"Service order {order_id} not found")

    order = dict(order)
    if order["status"] != "pending_invoice":
        raise ValueError(
            f"Order status must be 'pending_invoice', got '{order['status']}'"
        )

    if not order.get("total_amount") or Decimal(str(order["total_amount"])) <= 0:
        raise ValueError("Order total_amount must be greater than zero")

    # 2. Get or create Stripe customer
    client_id = str(order["client_id"])
    order_tenant_id = str(order.get("tenant_id", "")) or tenant_id
    cust_id = await get_or_create_customer(db, client_id, tenant_id=order_tenant_id)
    logger.info(
        "Creating invoice for service_order=%s client=%s customer=%s",
        order_id, client_id, cust_id,
    )

    # 3. Build description: "DBA Filing — Alabama"
    filing_type_display = (order.get("filing_type") or "Filing").replace("_", " ").title()
    jurisdiction_name = order.get("jurisdiction_name") or order.get("jurisdiction_code") or ""
    description = f"{filing_type_display} — {jurisdiction_name}"

    amount_cents = int(float(order["total_amount"]) * 100)

    sc = _get_client()
    invoice = None

    try:
        # Create single line item
        sc.invoice_items.create(params={
            "customer": cust_id,
            "amount": amount_cents,
            "currency": "usd",
            "description": description,
            "metadata": {
                "service_order_id": order_id,
                "filing_type": order.get("filing_type") or "",
                "jurisdiction_code": order.get("jurisdiction_code") or "",
            },
        })
        logger.info("Created invoice item: %s — %d cents", description, amount_cents)

        # 4. Create, finalize, send
        invoice = sc.invoices.create(params={
            "customer": cust_id,
            "auto_advance": True,
            "collection_method": "send_invoice",
            "days_until_due": 14,
            "metadata": {
                "source": "ease_dashboard",
                "service_order_id": order_id,
                "client_id": client_id,
            },
        })
        invoice = sc.invoices.finalize_invoice(invoice.id)
        invoice = sc.invoices.send_invoice(invoice.id)
        logger.info("Invoice finalized+sent: %s for order %s", invoice.id, order_id)

        # 5. Update service_order
        now = datetime.now(timezone.utc).isoformat()
        await db.execute(
            text("""
                UPDATE service_orders
                SET status = 'invoice_sent',
                    stripe_invoice_id = :inv_id,
                    updated_at = :now
                WHERE id = :oid
            """),
            {"inv_id": invoice.id, "now": now, "oid": order_id},
        )

    except stripe.StripeError:
        # Stripe failed — don't commit DB changes (caller's transaction rolls back)
        raise
    except Exception:
        # DB commit failed after Stripe invoice created — void the Stripe invoice
        if invoice and hasattr(invoice, "id"):
            try:
                sc.invoices.void_invoice(invoice.id)
                logger.info("Voided Stripe invoice %s after DB failure", invoice.id)
            except Exception as void_err:
                logger.error(
                    "MANUAL REVIEW: Failed to void Stripe invoice %s after DB error: %s",
                    invoice.id, void_err,
                )
        raise

    return {
        "order_id": order_id,
        "stripe_invoice_id": invoice.id,
        "invoice_number": invoice.number,
        "hosted_invoice_url": invoice.hosted_invoice_url,
        "pdf_url": invoice.invoice_pdf,
        "amount_due": invoice.amount_due,
        "status": invoice.status,
    }


# ── Service Order Webhook ────────────────────────────────────────────────────


async def handle_service_order_webhook(
    db: AsyncSession,
    payload: bytes,
    sig_header: str,
) -> dict[str, Any]:
    """Handle Elite RA Stripe webhooks for service order billing.

    Events:
      - invoice.paid → mark order paid, auto-transition to ready_to_file
      - invoice.payment_failed → mark order overdue
      - customer.subscription.updated → update RA renewal status

    Idempotent: checks current status before updating.
    """
    event = stripe.Webhook.construct_event(
        payload, sig_header, settings.STRIPE_WEBHOOK_SECRET_ELITE_RA
    )
    event_type = event["type"]
    event_id = event["id"]
    data = event["data"]["object"]
    handled = True

    logger.info("Elite RA webhook received: type=%s id=%s", event_type, event_id)

    # ── Event-level idempotency: skip already-processed events ────────
    existing = await db.execute(
        text("SELECT id FROM stripe_processed_events WHERE stripe_event_id = :eid"),
        {"eid": event_id},
    )
    if existing.fetchone():
        logger.info("Skipping already-processed event: %s", event_id)
        return {"event_type": event_type, "event_id": event_id, "handled": True, "skipped": True}

    if event_type == "invoice.paid":
        invoice_id = data["id"]
        payment_intent_id = data.get("payment_intent") or ""

        # Look up service_order by stripe_invoice_id
        result = await db.execute(
            text(
                "SELECT id, status FROM service_orders "
                "WHERE stripe_invoice_id = :inv_id AND deleted_at IS NULL"
            ),
            {"inv_id": invoice_id},
        )
        order = result.mappings().first()

        if order:
            order = dict(order)
            # Idempotent: skip if already past invoice_sent
            if order["status"] in ("invoice_sent", "overdue"):
                now = datetime.now(timezone.utc).isoformat()
                await db.execute(
                    text("""
                        UPDATE service_orders
                        SET status = 'ready_to_file',
                            stripe_payment_intent_id = :pi_id,
                            updated_at = :now
                        WHERE id = :oid
                    """),
                    {"pi_id": payment_intent_id, "now": now, "oid": str(order["id"])},
                )
                logger.info(
                    "Service order %s → ready_to_file (invoice.paid)",
                    order["id"],
                )
            else:
                logger.info(
                    "Service order %s already in status '%s', skipping",
                    order["id"], order["status"],
                )
        else:
            logger.warning(
                "No service_order found for stripe_invoice_id=%s", invoice_id,
            )

        # Also update billing_items (legacy flow)
        await db.execute(
            text("""
                UPDATE billing_items
                SET billing_status = 'PAID_CLOSED',
                    stripe_payment_status = 'paid',
                    updated_at = NOW()
                WHERE stripe_invoice_id = :inv_id
            """),
            {"inv_id": invoice_id},
        )

    elif event_type == "invoice.payment_failed":
        invoice_id = data["id"]
        logger.info("Elite RA invoice.payment_failed: %s", invoice_id)

        # Update service_order to overdue (idempotent)
        result = await db.execute(
            text(
                "SELECT id, status FROM service_orders "
                "WHERE stripe_invoice_id = :inv_id AND deleted_at IS NULL"
            ),
            {"inv_id": invoice_id},
        )
        order = result.mappings().first()

        if order:
            order = dict(order)
            if order["status"] == "invoice_sent":
                now = datetime.now(timezone.utc).isoformat()
                await db.execute(
                    text("""
                        UPDATE service_orders
                        SET status = 'overdue',
                            updated_at = :now
                        WHERE id = :oid
                    """),
                    {"now": now, "oid": str(order["id"])},
                )
                logger.info("Service order %s → overdue (payment_failed)", order["id"])

        # Also update billing_items (legacy flow)
        await db.execute(
            text("""
                UPDATE billing_items
                SET stripe_payment_status = 'failed',
                    billing_status = 'PAYMENT_PENDING',
                    updated_at = NOW()
                WHERE stripe_invoice_id = :inv_id
            """),
            {"inv_id": invoice_id},
        )

    elif event_type == "customer.subscription.updated":
        subscription_id = data["id"]
        sub_status = data.get("status", "")
        logger.info(
            "Elite RA subscription updated: %s → %s", subscription_id, sub_status,
        )

        # Update service_order with RA subscription
        result = await db.execute(
            text(
                "SELECT id FROM service_orders "
                "WHERE stripe_subscription_id = :sub_id AND deleted_at IS NULL"
            ),
            {"sub_id": subscription_id},
        )
        order = result.mappings().first()

        if order:
            now = datetime.now(timezone.utc).isoformat()
            notes = f"Subscription status updated to '{sub_status}'"
            await db.execute(
                text("""
                    UPDATE service_orders
                    SET internal_notes = COALESCE(internal_notes, '') || :note,
                        updated_at = :now
                    WHERE id = :oid
                """),
                {"note": f"\n[{now}] {notes}", "now": now, "oid": str(order["id"])},
            )
            logger.info("Updated RA subscription notes for order %s", order["id"])

    else:
        handled = False
        logger.info("Unhandled Elite RA webhook event: %s", event_type)

    # ── Record processed event for idempotency ────────────────────────
    if handled:
        await db.execute(
            text("""
                INSERT INTO stripe_processed_events
                    (id, stripe_event_id, event_type, processed_at, result_summary)
                VALUES
                    (:id, :eid, :etype, NOW(), :summary)
                ON CONFLICT (stripe_event_id) DO NOTHING
            """),
            {
                "id": str(uuid4()),
                "eid": event_id,
                "etype": event_type,
                "summary": f"handled={handled}",
            },
        )

    return {"event_type": event_type, "event_id": event_id, "handled": handled}


# ── RA Subscription ──────────────────────────────────────────────────────────


RA_ANNUAL_FEE_CENTS = 12500  # $125/year


async def create_ra_subscription(
    db: AsyncSession,
    order_id: str,
) -> dict[str, Any]:
    """Create a $125/year Stripe subscription for RA renewal.

    Only for filing_type='registered_agent' orders in 'completed' status.
    Stripe auto-invoices 60 days before each renewal.
    """
    # Tenant-scoped order lookup
    tenant_id = await _get_tenant_id(db)
    order_query = (
        "SELECT * FROM service_orders "
        "WHERE id = :oid AND deleted_at IS NULL"
    )
    order_params: dict[str, Any] = {"oid": order_id}
    if tenant_id:
        order_query += " AND tenant_id = :tid"
        order_params["tid"] = tenant_id

    result = await db.execute(text(order_query), order_params)
    order = result.mappings().first()
    if not order:
        raise ValueError(f"Service order {order_id} not found")
    order = dict(order)

    if order["filing_type"] != "registered_agent":
        raise ValueError("RA subscription only available for registered_agent orders")

    if order["status"] != "completed":
        raise ValueError(
            f"Order must be 'completed' to create subscription, got '{order['status']}'"
        )

    if order.get("stripe_subscription_id"):
        raise ValueError(
            f"Order already has subscription: {order['stripe_subscription_id']}"
        )

    # Get or create Stripe customer
    client_id = str(order["client_id"])
    order_tenant_id = str(order.get("tenant_id", "")) or tenant_id
    cust_id = await get_or_create_customer(db, client_id, tenant_id=order_tenant_id)

    sc = _get_client()

    # ── Price reuse: find existing price for RA product at this amount ──
    # Check if we already have a cached RA product/price in the DB
    cached_price_id = None
    cached = await db.execute(
        text(
            "SELECT value FROM tenant_settings "
            "WHERE key = 'ra_annual_price_id' AND deleted_at IS NULL "
            "LIMIT 1"
        ),
    )
    cached_row = cached.scalar()
    if cached_row:
        # Verify the price still exists and is active on Stripe
        try:
            existing_price = sc.prices.retrieve(cached_row)
            if existing_price.active and existing_price.unit_amount == RA_ANNUAL_FEE_CENTS:
                cached_price_id = cached_row
                logger.info("Reusing cached RA price: %s", cached_price_id)
        except stripe.StripeError:
            logger.warning("Cached RA price %s not found on Stripe, creating new", cached_row)

    if not cached_price_id:
        # Search Stripe for existing price with matching amount
        prices = sc.prices.list(params={
            "active": True,
            "currency": "usd",
            "type": "recurring",
            "limit": 100,
        })
        for p in prices.data:
            if p.unit_amount == RA_ANNUAL_FEE_CENTS and p.recurring and p.recurring.interval == "year":
                cached_price_id = p.id
                logger.info("Found existing RA price on Stripe: %s", cached_price_id)
                break

    if cached_price_id:
        price_id = cached_price_id
    else:
        # Create a new price for RA annual renewal
        price = sc.prices.create(params={
            "unit_amount": RA_ANNUAL_FEE_CENTS,
            "currency": "usd",
            "recurring": {"interval": "year"},
            "product_data": {
                "name": "RA Annual Renewal — $125/year",
                "metadata": {
                    "filing_type": "registered_agent",
                    "source": "ease_dashboard",
                },
            },
        })
        price_id = price.id
        logger.info("Created new RA renewal price: %s", price_id)

        # Cache the price ID for reuse
        try:
            await db.execute(
                text("""
                    INSERT INTO tenant_settings (id, tenant_id, key, value, created_at, updated_at)
                    VALUES (:id, :tid, 'ra_annual_price_id', :val, NOW(), NOW())
                    ON CONFLICT (tenant_id, key) DO UPDATE SET value = :val, updated_at = NOW()
                """),
                {
                    "id": str(uuid4()),
                    "tid": order_tenant_id or "00000000-0000-0000-0000-000000000001",
                    "val": price_id,
                },
            )
        except Exception as e:
            logger.warning("Failed to cache RA price ID: %s", e)

    subscription = None
    try:
        # Create subscription
        subscription = sc.subscriptions.create(params={
            "customer": cust_id,
            "items": [{"price": price_id}],
            "collection_method": "send_invoice",
            "days_until_due": 14,
            "metadata": {
                "source": "ease_dashboard",
                "service_order_id": order_id,
                "client_id": client_id,
                "type": "ra_annual_renewal",
            },
        })
        logger.info(
            "Created RA subscription: %s for order %s", subscription.id, order_id,
        )

        # Store subscription ID on the order
        now = datetime.now(timezone.utc).isoformat()
        await db.execute(
            text("""
                UPDATE service_orders
                SET stripe_subscription_id = :sub_id,
                    updated_at = :now
                WHERE id = :oid
            """),
            {"sub_id": subscription.id, "now": now, "oid": order_id},
        )

    except stripe.StripeError:
        raise
    except Exception:
        # DB failed after Stripe subscription created — cancel subscription
        if subscription and hasattr(subscription, "id"):
            try:
                sc.subscriptions.cancel(subscription.id)
                logger.info("Cancelled Stripe subscription %s after DB failure", subscription.id)
            except Exception as cancel_err:
                logger.error(
                    "MANUAL REVIEW: Failed to cancel subscription %s after DB error: %s",
                    subscription.id, cancel_err,
                )
        raise

    return {
        "order_id": order_id,
        "stripe_subscription_id": subscription.id,
        "price_id": price_id,
        "amount": RA_ANNUAL_FEE_CENTS,
        "interval": "year",
        "status": subscription.status,
    }


# ── Invoice details ──────────────────────────────────────────────────────────


async def get_service_order_invoice(
    db: AsyncSession,
    order_id: str,
) -> dict[str, Any]:
    """Fetch Stripe invoice details for a service order."""
    tenant_id = await _get_tenant_id(db)
    inv_query = (
        "SELECT stripe_invoice_id FROM service_orders "
        "WHERE id = :oid AND deleted_at IS NULL"
    )
    inv_params: dict[str, Any] = {"oid": order_id}
    if tenant_id:
        inv_query += " AND tenant_id = :tid"
        inv_params["tid"] = tenant_id
    result = await db.execute(text(inv_query), inv_params)
    row = result.mappings().first()
    if not row:
        raise ValueError(f"Service order {order_id} not found")
    if not row["stripe_invoice_id"]:
        raise ValueError(f"No invoice exists for order {order_id}")

    sc = _get_client()
    invoice = sc.invoices.retrieve(row["stripe_invoice_id"])
    logger.info("Retrieved invoice %s for order %s", invoice.id, order_id)

    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice.number,
        "status": invoice.status,
        "amount_due": invoice.amount_due,
        "amount_paid": invoice.amount_paid,
        "currency": invoice.currency,
        "hosted_invoice_url": invoice.hosted_invoice_url,
        "pdf_url": invoice.invoice_pdf,
        "created": (
            datetime.fromtimestamp(invoice.created, tz=timezone.utc).isoformat()
            if invoice.created else None
        ),
        "due_date": (
            datetime.fromtimestamp(invoice.due_date, tz=timezone.utc).isoformat()
            if invoice.due_date else None
        ),
    }


# ── Annual Filing Order ──────────────────────────────────────────────────────


async def create_annual_filing_order(
    db: AsyncSession,
    parent_order_id: str,
    new_due_date: str | None = None,
) -> dict[str, Any]:
    """Create a child service order from a parent for annual filing renewal.

    Called by billing automation (ERA-303) when a deadline approaches.
    Copies fields from parent, links via parent_order_id, sets pending_invoice.
    """
    tenant_id = await _get_tenant_id(db)
    parent_query = (
        "SELECT * FROM service_orders "
        "WHERE id = :oid AND deleted_at IS NULL"
    )
    parent_params: dict[str, Any] = {"oid": parent_order_id}
    if tenant_id:
        parent_query += " AND tenant_id = :tid"
        parent_params["tid"] = tenant_id

    result = await db.execute(text(parent_query), parent_params)
    parent = result.mappings().first()
    if not parent:
        raise ValueError(f"Parent order {parent_order_id} not found")
    parent = dict(parent)

    new_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    order_tenant_id = str(parent.get("tenant_id", "")) or tenant_id

    await db.execute(
        text("""
            INSERT INTO service_orders (
                id, tenant_id, client_id, filing_type, jurisdiction_code,
                jurisdiction_name, county_or_locality, entity_type,
                entity_name, domestic_foreign, dba_name,
                speed_tier, priority,
                state_fee, elite_fee, discount_amount,
                discount_type, discount_billing_code, total_amount,
                status, parent_order_id, due_date,
                notes, created_at, updated_at
            ) VALUES (
                :id, :tenant_id, :client_id, :filing_type, :jurisdiction_code,
                :jurisdiction_name, :county_or_locality, :entity_type,
                :entity_name, :domestic_foreign, :dba_name,
                :speed_tier, :priority,
                :state_fee, :elite_fee, :discount_amount,
                :discount_type, :discount_billing_code, :total_amount,
                'pending_invoice', :parent_order_id, :due_date,
                :notes, :now, :now
            )
        """),
        {
            "id": new_id,
            "tenant_id": order_tenant_id,
            "client_id": str(parent["client_id"]),
            "filing_type": parent["filing_type"],
            "jurisdiction_code": parent["jurisdiction_code"],
            "jurisdiction_name": parent.get("jurisdiction_name"),
            "county_or_locality": parent.get("county_or_locality"),
            "entity_type": parent.get("entity_type"),
            "entity_name": parent.get("entity_name"),
            "domestic_foreign": parent.get("domestic_foreign"),
            "dba_name": parent.get("dba_name"),
            "speed_tier": parent.get("speed_tier") or "standard",
            "priority": parent.get("priority") or "normal",
            "state_fee": float(parent["state_fee"]) if parent.get("state_fee") else 0,
            "elite_fee": float(parent["elite_fee"]) if parent.get("elite_fee") else 0,
            "discount_amount": float(parent["discount_amount"]) if parent.get("discount_amount") else 0,
            "discount_type": parent.get("discount_type"),
            "discount_billing_code": parent.get("discount_billing_code"),
            "total_amount": float(parent["total_amount"]) if parent.get("total_amount") else 0,
            "parent_order_id": parent_order_id,
            "due_date": new_due_date,
            "notes": f"Annual renewal from order {parent_order_id}",
            "now": now,
        },
    )

    # Link parent → child
    await db.execute(
        text(
            "UPDATE service_orders SET next_order_id = :nid, updated_at = :now "
            "WHERE id = :pid"
        ),
        {"nid": new_id, "now": now, "pid": parent_order_id},
    )

    logger.info(
        "Created annual filing order %s from parent %s", new_id, parent_order_id,
    )

    # Return the new order
    new_result = await db.execute(
        text("SELECT * FROM service_orders WHERE id = :oid"),
        {"oid": new_id},
    )
    return dict(new_result.mappings().one())
