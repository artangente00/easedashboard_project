"""Stripe billing service — subscriptions, invoices, portal, webhooks."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4

import stripe
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings

logger = logging.getLogger(__name__)

stripe.api_key = settings.STRIPE_SECRET_KEY

# ── Tier ↔ Stripe Price mapping ───────────────────────────────────────────────

TIER_PRICES: dict[str, str] = {
    "launch":          "price_1RLZcq2K5h7q8rVlXnPJER57",
    "grow":            "price_1RLZr32K5h7q8rVl2MGnWu4e",
    "scale":           "price_1RLZvu2K5h7q8rVlBC4c3Uwc",
    "thrive":          "price_1RLa3S2K5h7q8rVlbAF9YafK",
    "enterprise":      "price_1RLa9C2K5h7q8rVlx4G11Yzg",
    "enterprise_plus": "price_1RLaE42K5h7q8rVlVtzhtBQG",
}

PRICE_TO_TIER: dict[str, str] = {v: k for k, v in TIER_PRICES.items()}

TIER_AMOUNTS: dict[str, int] = {
    "launch": 99900,
    "grow": 149900,
    "scale": 259900,
    "thrive": 499900,
    "enterprise": 599900,
    "enterprise_plus": 799900,
}


# ── Customer management ───────────────────────────────────────────────────────


async def get_or_create_customer(
    db: AsyncSession,
    client_id: str,
    name: str,
    email: str,
    nmls_id: str | None = None,
) -> str:
    """Return Stripe customer ID for a client, creating one if needed."""
    # 1. Check DB first
    row = await db.execute(
        text("SELECT stripe_customer_id FROM clients WHERE id = :cid"),
        {"cid": client_id},
    )
    existing = row.scalar_one_or_none()
    if existing:
        return existing

    # 2. Search Stripe by email (skip if empty)
    cust_id: str | None = None
    if email:
        customers = stripe.Customer.search(query=f'email:"{email}"', limit=1)
        if customers.data:
            cust_id = customers.data[0].id

    # 3. Search by name
    if not cust_id and name:
        customers = stripe.Customer.search(query=f'name:"{name}"', limit=1)
        if customers.data:
            cust_id = customers.data[0].id

    # 4. Search by metadata (client_id, then nmls_id)
    if not cust_id:
        customers = stripe.Customer.search(
            query=f'metadata["client_id"]:"{client_id}"', limit=1,
        )
        if customers.data:
            cust_id = customers.data[0].id

    if not cust_id and nmls_id:
        customers = stripe.Customer.search(
            query=f'metadata["nmls_id"]:"{nmls_id}"', limit=1,
        )
        if customers.data:
            cust_id = customers.data[0].id

    # 5. Create new if not found
    if not cust_id:
        metadata: dict[str, str] = {"client_id": client_id}
        if nmls_id:
            metadata["nmls_id"] = nmls_id
        create_kwargs: dict[str, Any] = {
            "name": name,
            "metadata": metadata,
        }
        if email:
            create_kwargs["email"] = email
        customer = stripe.Customer.create(**create_kwargs)
        cust_id = customer.id

    # 5. Persist
    await db.execute(
        text("UPDATE clients SET stripe_customer_id = :sid WHERE id = :cid"),
        {"sid": cust_id, "cid": client_id},
    )
    return cust_id


# ── Subscriptions ─────────────────────────────────────────────────────────────


def get_customer_subscriptions(stripe_customer_id: str) -> list[dict[str, Any]]:
    """Return all subscriptions for a customer (all statuses)."""
    # NOTE: expand depth limited to 4 levels — can't do data.items.data.price.product (5 levels).
    # Fetch products separately after collecting product IDs.
    subs = stripe.Subscription.list(
        customer=stripe_customer_id,
        status="all",
        expand=["data.discount.coupon"],
    )

    # Collect all product IDs first, then batch-resolve names
    _product_cache: dict[str, str] = {}

    def _product_name(product_id: str) -> str:
        if product_id not in _product_cache:
            try:
                raw_prod = stripe.Product.retrieve(product_id)
                # Same StripeObject normalization pattern as the iterators above.
                prod = json.loads(str(raw_prod))
                _product_cache[product_id] = prod.get("name", "Unknown")
            except Exception:
                _product_cache[product_id] = "Unknown"
        return _product_cache[product_id]

    results: list[dict[str, Any]] = []
    for raw_sub in subs.auto_paging_iter():
        # StripeObject in this SDK does not expose .get(); dict(obj) fails
        # because __iter__ yields numeric indices. Round-trip via JSON.
        try:
            sub = json.loads(str(raw_sub))
        except Exception:
            logger.warning(f"Skipping subscription {getattr(raw_sub, 'id', '?')}: could not normalize")
            continue
        items = []
        tier_name: str | None = None
        total_amount = 0
        for item in sub["items"]["data"]:
            price = item.get("price") or {}
            product_ref = price.get("product", "")
            product_name = (
                _product_name(product_ref) if isinstance(product_ref, str) and product_ref
                else product_ref.get("name", "Unknown") if isinstance(product_ref, dict)
                else "Unknown"
            )
            price_id = price.get("id", "")
            amount = price.get("unit_amount", 0) or 0

            if price_id and price_id in PRICE_TO_TIER:
                tier_name = PRICE_TO_TIER[price_id]
            elif tier_name is None:
                tier_name = product_name  # legacy / LO band / custom

            total_amount += amount
            items.append({
                "price_id": price_id,
                "product_name": product_name,
                "amount": amount,
                "quantity": item.get("quantity", 1),
            })

        # Extract discount / coupon info
        discount_info: dict[str, Any] | None = None
        discount = sub.get("discount")
        if discount and discount.get("coupon"):
            coupon = discount["coupon"]
            discount_info = {
                "coupon_name": coupon.get("name") or coupon.get("id", "Discount"),
                "percent_off": coupon.get("percent_off"),
                "amount_off": coupon.get("amount_off"),  # in cents
            }

        # Safely extract interval
        interval = "month"
        if sub["items"]["data"]:
            recurring = sub["items"]["data"][0].get("price", {}).get("recurring") or {}
            interval = recurring.get("interval", "month")

        # Safe access — some subscriptions lack current_period_start/end
        period_start_ts = sub.get("current_period_start") or sub.get("start_date") or sub.get("billing_cycle_anchor")
        period_end_ts = sub.get("current_period_end")

        results.append({
            "id": sub["id"],
            "status": sub["status"],
            "tier_name": tier_name or "unknown",
            "amount": total_amount,
            "interval": interval,
            "period_start": datetime.fromtimestamp(period_start_ts, tz=timezone.utc).isoformat() if period_start_ts else None,
            "period_end": datetime.fromtimestamp(period_end_ts, tz=timezone.utc).isoformat() if period_end_ts else None,
            "cancel_at_period_end": sub.get("cancel_at_period_end", False),
            "billing_cycle_anchor": sub.get("billing_cycle_anchor"),
            "items": items,
            "discount": discount_info,
        })
    return results


def create_subscription(
    stripe_customer_id: str,
    tier: str,
    lo_band_price_id: str | None = None,
) -> dict[str, Any]:
    """Create a new subscription with base tier + optional LO band add-on."""
    price_id = TIER_PRICES.get(tier)
    if not price_id:
        raise ValueError(f"Unknown tier: {tier}")

    items: list[dict[str, str]] = [{"price": price_id}]
    if lo_band_price_id:
        items.append({"price": lo_band_price_id})

    sub = stripe.Subscription.create(
        customer=stripe_customer_id,
        items=items,
    )
    return dict(sub)


# ── Invoicing — prepaid ───────────────────────────────────────────────────────


def create_prepaid_invoice(
    stripe_customer_id: str,
    description: str,
    amount_cents: int,
    metadata: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Create, finalize, and send a one-off prepaid invoice."""
    stripe.InvoiceItem.create(
        customer=stripe_customer_id,
        amount=amount_cents,
        currency="usd",
        description=description,
        metadata=metadata or {},
    )
    invoice = stripe.Invoice.create(
        customer=stripe_customer_id,
        auto_advance=True,
        collection_method="send_invoice",
        days_until_due=14,
    )
    stripe.Invoice.finalize_invoice(invoice.id)
    stripe.Invoice.send_invoice(invoice.id)
    return {
        "invoice_id": invoice.id,
        "hosted_invoice_url": invoice.hosted_invoice_url,
        "pdf_url": invoice.invoice_pdf,
    }


# ── Invoicing — hourly ───────────────────────────────────────────────────────


def create_hourly_invoice(
    stripe_customer_id: str,
    line_items: list[dict[str, Any]],
    period_start: int,
    period_end: int,
) -> dict[str, Any]:
    """Create a usage/hourly invoice with multiple line items."""
    for item in line_items:
        stripe.InvoiceItem.create(
            customer=stripe_customer_id,
            amount=int(item["unit_amount_cents"] * item["quantity"]),
            currency="usd",
            description=item["description"],
            period={"start": period_start, "end": period_end},
        )
    invoice = stripe.Invoice.create(
        customer=stripe_customer_id,
        auto_advance=True,
        collection_method="send_invoice",
        days_until_due=14,
    )
    stripe.Invoice.finalize_invoice(invoice.id)
    stripe.Invoice.send_invoice(invoice.id)
    return {
        "invoice_id": invoice.id,
        "total": invoice.total,
        "hosted_invoice_url": invoice.hosted_invoice_url,
    }


# ── Customer Portal ──────────────────────────────────────────────────────────


def get_customer_portal_url(stripe_customer_id: str, return_url: str) -> str:
    """Create a Stripe Customer Portal session."""
    session = stripe.billing_portal.Session.create(
        customer=stripe_customer_id,
        return_url=return_url,
    )
    return session.url


def get_payment_method_portal_url(stripe_customer_id: str, return_url: str) -> str:
    """Create a restricted Stripe portal session for payment method update only."""
    session = stripe.billing_portal.Session.create(
        customer=stripe_customer_id,
        return_url=return_url,
        flow_data={"type": "payment_method_update"},
    )
    return session.url


# ── Invoice listing ──────────────────────────────────────────────────────────


def list_invoices(stripe_customer_id: str, limit: int = 20) -> list[dict[str, Any]]:
    """Fetch recent invoices for a customer from Stripe."""
    invoices = stripe.Invoice.list(
        customer=stripe_customer_id,
        limit=limit,
        expand=["data.subscription"],
    )
    results: list[dict[str, Any]] = []
    for raw_inv in invoices.auto_paging_iter():
        # StripeObject in this SDK does not expose .get(); round-trip via JSON.
        try:
            inv = json.loads(str(raw_inv))
        except Exception:
            logger.warning(f"Skipping invoice {getattr(raw_inv, 'id', '?')}: could not normalize")
            continue
        subscription_ref = inv.get("subscription")
        if isinstance(subscription_ref, str):
            subscription_id = subscription_ref
        elif isinstance(subscription_ref, dict):
            subscription_id = subscription_ref.get("id")
        else:
            subscription_id = None
        created_ts = inv.get("created")
        due_ts = inv.get("due_date")
        results.append({
            "id": inv.get("id"),
            "number": inv.get("number"),
            "status": inv.get("status"),
            "amount_due": inv.get("amount_due"),
            "amount_paid": inv.get("amount_paid"),
            "currency": inv.get("currency"),
            "created": datetime.fromtimestamp(created_ts, tz=timezone.utc).isoformat() if created_ts else None,
            "due_date": datetime.fromtimestamp(due_ts, tz=timezone.utc).isoformat() if due_ts else None,
            "hosted_invoice_url": inv.get("hosted_invoice_url"),
            "invoice_pdf": inv.get("invoice_pdf"),
            "description": inv.get("description"),
            "billing_reason": inv.get("billing_reason"),
            "subscription_id": subscription_id,
        })
        if len(results) >= limit:
            break
    return results


# ── Billing summary ──────────────────────────────────────────────────────────


async def get_billing_summary(db: AsyncSession, client_id: str) -> dict[str, Any]:
    """Build a billing summary card for a client."""
    row = await db.execute(
        text(
            "SELECT stripe_customer_id, stripe_subscription_id, "
            "subscription_status, subscription_current_period_end, "
            "tier, billing_status "
            "FROM clients WHERE id = :cid"
        ),
        {"cid": client_id},
    )
    client = row.mappings().one_or_none()
    if not client:
        return {"error": "Client not found"}

    cust_id = client["stripe_customer_id"]
    tier = client["tier"]
    sub_status = client["subscription_status"]
    period_end = client["subscription_current_period_end"]

    # If no tier in DB but Stripe customer exists, live-query Stripe and backfill
    if not tier and cust_id:
        try:
            subs = get_customer_subscriptions(cust_id)
            active = next(
                (s for s in subs if s["status"] in ("active", "trialing", "past_due")),
                None,
            )
            if active:
                tier_key = active.get("tier_name", "")
                tier_upper = (
                    tier_key.upper()
                    if tier_key and tier_key.lower() in TIER_PRICES
                    else None
                )
                sub_status = active["status"]
                period_end_iso = active.get("period_end")
                period_end_dt = (
                    datetime.fromisoformat(period_end_iso) if period_end_iso else None
                )

                # Backfill the DB so future requests are fast
                if tier_upper:
                    try:
                        await db.execute(
                            text(
                                "UPDATE clients SET tier = :tier, "
                                "subscription_status = :status, "
                                "subscription_current_period_end = :period_end "
                                "WHERE id = :cid AND tier IS NULL"
                            ),
                            {
                                "tier": tier_upper,
                                "status": sub_status,
                                "period_end": period_end_dt,
                                "cid": client_id,
                            },
                        )
                    except Exception as backfill_err:
                        logger.warning("Backfill tier failed for %s: %s", client_id, backfill_err)

                tier = tier_upper or tier_key
                period_end = period_end_dt or period_end

                # Use live amount from Stripe if tier doesn't map to a known amount
                mrr_live = active.get("amount", 0)
                mrr = TIER_AMOUNTS.get(str(tier).lower(), 0) if tier else 0
                if not mrr and mrr_live:
                    mrr = mrr_live

                return {
                    "stripe_customer_id": cust_id,
                    "tier": str(tier) if tier else None,
                    "subscription_status": sub_status,
                    "mrr": mrr,
                    "next_billing_date": period_end.isoformat() if period_end else None,
                    "balance": 0,
                }
        except Exception as exc:
            logger.warning("Live Stripe query failed for %s: %s", client_id, exc)

    mrr = TIER_AMOUNTS.get(str(tier).lower(), 0) if tier else 0

    return {
        "stripe_customer_id": cust_id,
        "tier": str(tier) if tier else None,
        "subscription_status": sub_status or client.get("billing_status"),
        "mrr": mrr,
        "next_billing_date": period_end.isoformat() if period_end else None,
        "balance": 0,
    }


# ── Webhook handling ─────────────────────────────────────────────────────────


async def handle_webhook(
    db: AsyncSession,
    payload: bytes,
    sig_header: str,
) -> dict[str, Any]:
    """Verify and handle a Stripe webhook event.

    Idempotency: Stripe retries on network/timeouts can replay the same
    event. We dedupe via stripe_processed_events keyed on event.id, so
    a replay returns early without re-running side effects. Mirrors the
    elite_ra_stripe_service.handle_webhook pattern (2026-05-06 audit
    finding #3 — main billing webhook was a regression on this)."""
    event = stripe.Webhook.construct_event(
        payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
    )
    event_id = event["id"]
    event_type = event["type"]
    data = event["data"]["object"]

    # ── Event-level idempotency: skip already-processed events ────────
    existing = await db.execute(
        text("SELECT id FROM stripe_processed_events WHERE stripe_event_id = :eid"),
        {"eid": event_id},
    )
    if existing.fetchone():
        logger.info("Skipping already-processed Stripe event: %s", event_id)
        return {
            "event_type": event_type,
            "event_id": event_id,
            "handled": True,
            "skipped": True,
        }

    handled = True

    if event_type == "invoice.payment_succeeded":
        cust_id = data["customer"]
        await db.execute(
            text("UPDATE clients SET billing_status = 'current' WHERE stripe_customer_id = :cid"),
            {"cid": cust_id},
        )
        logger.info("invoice.payment_succeeded for %s", cust_id)

    elif event_type == "invoice.payment_failed":
        cust_id = data["customer"]
        await db.execute(
            text("UPDATE clients SET billing_status = 'past_due' WHERE stripe_customer_id = :cid"),
            {"cid": cust_id},
        )
        logger.info("invoice.payment_failed for %s", cust_id)

    elif event_type == "customer.subscription.deleted":
        cust_id = data["customer"]
        await db.execute(
            text(
                "UPDATE clients SET billing_status = 'cancelled', "
                "subscription_status = 'cancelled', tier = NULL "
                "WHERE stripe_customer_id = :cid"
            ),
            {"cid": cust_id},
        )
        logger.info("customer.subscription.deleted for %s", cust_id)

    elif event_type == "customer.subscription.updated":
        cust_id = data["customer"]
        sub_status = data["status"]
        # Try to extract tier from price_id
        tier_val = None
        for item in data.get("items", {}).get("data", []):
            pid = item.get("price", {}).get("id")
            if pid and pid in PRICE_TO_TIER:
                tier_val = PRICE_TO_TIER[pid].upper()
                break

        period_end = data.get("current_period_end")
        period_end_dt = (
            datetime.fromtimestamp(period_end, tz=timezone.utc) if period_end else None
        )

        await db.execute(
            text(
                "UPDATE clients SET subscription_status = :status, "
                "tier = :tier, subscription_current_period_end = :period_end "
                "WHERE stripe_customer_id = :cid"
            ),
            {
                "status": sub_status,
                "tier": tier_val,
                "period_end": period_end_dt,
                "cid": cust_id,
            },
        )
        logger.info("customer.subscription.updated for %s → %s / %s", cust_id, sub_status, tier_val)

    else:
        handled = False

    # ── Record processed event for idempotency ────────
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
        await db.commit()

    return {"event_type": event_type, "event_id": event_id, "handled": handled}
