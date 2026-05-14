"""Stripe billing endpoints — subscriptions, invoices, portal, webhooks."""

from __future__ import annotations

import json
import logging
import time
import traceback
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.services import audit_service, stripe_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/billing", tags=["billing"])


# ── Request bodies ────────────────────────────────────────────────────────────


class SubscribeRequest(BaseModel):
    tier: str
    lo_band_price_id: Optional[str] = None


class PrepaidRequest(BaseModel):
    description: str
    amount: float
    category: str
    metadata: Optional[dict[str, str]] = None


class HourlyLineItem(BaseModel):
    description: str
    quantity: float
    unit_amount: float  # dollars


class HourlyRequest(BaseModel):
    line_items: list[HourlyLineItem]
    period_start: str  # ISO date
    period_end: str    # ISO date


# ── Helpers ───────────────────────────────────────────────────────────────────


async def _get_stripe_customer_id(db: AsyncSession, client_id: str) -> str:
    """Resolve client_id → stripe_customer_id, creating if needed."""
    row = await db.execute(
        text("SELECT stripe_customer_id, name, email, nmls_id FROM clients WHERE id = :cid"),
        {"cid": client_id},
    )
    client = row.mappings().one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    if client["stripe_customer_id"]:
        return client["stripe_customer_id"]

    # Auto-create customer in Stripe
    return await stripe_service.get_or_create_customer(
        db=db,
        client_id=client_id,
        name=client["name"],
        email=client["email"] or "",
        nmls_id=client["nmls_id"],
    )


# ── Endpoints ─────────────────────────────────────────────────────────────────


@router.get("/summary/{client_id}")
async def billing_summary(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Billing summary card data for a client."""
    return await stripe_service.get_billing_summary(db, client_id)


@router.get("/subscriptions/{client_id}")
async def get_subscriptions(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List all Stripe subscriptions for a client."""
    cust_id = await _get_stripe_customer_id(db, client_id)
    try:
        return stripe_service.get_customer_subscriptions(cust_id)
    except Exception as exc:
        import traceback
        tb = traceback.format_exc()
        logging.error("get_customer_subscriptions failed for %s:\n%s", cust_id, tb)
        raise HTTPException(status_code=502, detail=f"{type(exc).__name__}: {exc}\n{tb}")


@router.get("/invoices/{client_id}")
async def get_invoices(
    client_id: str,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List Stripe invoices for a client."""
    cust_id = await _get_stripe_customer_id(db, client_id)
    return stripe_service.list_invoices(cust_id, limit=limit)


@router.get("/portal/{client_id}")
async def get_portal_url(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Generate a Stripe Customer Portal URL."""
    cust_id = await _get_stripe_customer_id(db, client_id)
    url = stripe_service.get_customer_portal_url(
        cust_id, return_url="https://easecompliance.ai/billing"
    )
    return {"url": url}


@router.get("/portal/{client_id}/payment-method")
async def get_payment_method_portal_url(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Generate a restricted Stripe portal URL for payment method update only."""
    cust_id = await _get_stripe_customer_id(db, client_id)
    url = stripe_service.get_payment_method_portal_url(
        cust_id, return_url="https://easecompliance.ai/billing"
    )
    return {"url": url}


@router.post("/subscribe/{client_id}")
async def create_subscription(
    client_id: str,
    body: SubscribeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new Stripe subscription for a client."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create subscriptions")
    cust_id = await _get_stripe_customer_id(db, client_id)
    sub = stripe_service.create_subscription(
        cust_id, body.tier, body.lo_band_price_id
    )
    # Update local DB
    await db.execute(
        text(
            "UPDATE clients SET stripe_subscription_id = :sid, "
            "subscription_status = 'active', tier = :tier "
            "WHERE id = :cid"
        ),
        {"sid": sub["id"], "tier": body.tier.upper(), "cid": client_id},
    )
    # SOC2 / dispute trail — capture actor + tier + Stripe ids per audit F-206.
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="stripe_subscription",
        entity_id=sub.get("id"),
        user_id=current_user.sub,
        user_email=getattr(current_user, "email", None),
        client_id=client_id,
        details={
            "tier": body.tier,
            "lo_band_price_id": body.lo_band_price_id,
            "stripe_customer_id": cust_id,
            "stripe_subscription_id": sub.get("id"),
        },
    )
    await db.commit()
    return sub


@router.post("/prepaid/{client_id}")
async def create_prepaid(
    client_id: str,
    body: PrepaidRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a prepaid invoice (state license orders, RA services, etc.)."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create prepaid invoices")
    cust_id = await _get_stripe_customer_id(db, client_id)
    amount_cents = int(body.amount * 100)
    metadata = body.metadata or {}
    metadata["category"] = body.category
    metadata["client_id"] = client_id
    invoice = stripe_service.create_prepaid_invoice(
        cust_id, body.description, amount_cents, metadata
    )
    # SOC2 / dispute trail — admin can issue an invoice for any amount;
    # without this row there's no way to attribute who did it (F-206).
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="stripe_invoice_prepaid",
        entity_id=invoice.get("id") if isinstance(invoice, dict) else None,
        user_id=current_user.sub,
        user_email=getattr(current_user, "email", None),
        client_id=client_id,
        details={
            "description": body.description,
            "amount_cents": amount_cents,
            "category": body.category,
            "stripe_customer_id": cust_id,
        },
    )
    await db.commit()
    return invoice


@router.post("/invoice/hourly/{client_id}")
async def create_hourly(
    client_id: str,
    body: HourlyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a monthly hourly aggregation invoice."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create hourly invoices")
    cust_id = await _get_stripe_customer_id(db, client_id)
    line_items = [
        {
            "description": li.description,
            "quantity": li.quantity,
            "unit_amount_cents": int(li.unit_amount * 100),
        }
        for li in body.line_items
    ]
    period_start = int(datetime.fromisoformat(body.period_start).replace(tzinfo=timezone.utc).timestamp())
    period_end = int(datetime.fromisoformat(body.period_end).replace(tzinfo=timezone.utc).timestamp())
    invoice = stripe_service.create_hourly_invoice(
        cust_id, line_items, period_start, period_end
    )
    total_cents = sum(int(li["quantity"] * li["unit_amount_cents"]) for li in line_items)
    # SOC2 / dispute trail (F-206) — capture the dollar total + period so
    # disputes can be reconstructed without round-tripping to Stripe.
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="stripe_invoice_hourly",
        entity_id=invoice.get("id") if isinstance(invoice, dict) else None,
        user_id=current_user.sub,
        user_email=getattr(current_user, "email", None),
        client_id=client_id,
        details={
            "line_item_count": len(line_items),
            "total_cents": total_cents,
            "period_start": body.period_start,
            "period_end": body.period_end,
            "stripe_customer_id": cust_id,
        },
    )
    await db.commit()
    return invoice


# ── Revenue dashboard (Stripe-powered with 5-min cache) ──────────────────────

_revenue_cache: dict[str, Any] = {"data": None, "ts": 0.0}
_CACHE_TTL = 300  # 5 minutes


@router.get("/revenue/dashboard")
async def revenue_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Aggregate revenue dashboard powered by live Stripe subscription data.

    Queries Stripe for all active subscriptions, matches each to an EASE client
    via stripe_customer_id, and computes per-client MRR from subscription item
    amounts.  Results are cached in-memory for 5 minutes.
    """
    now = time.time()
    if _revenue_cache["data"] and (now - _revenue_cache["ts"]) < _CACHE_TTL:
        return _revenue_cache["data"]

    try:
        # 1. Build stripe_customer_id → client lookup from DB
        try:
            result = await db.execute(text("""
                SELECT c.id, c.name, c.stripe_customer_id,
                       NULLIF(TRIM(COALESCE(ro.first_name, '') || ' ' || COALESCE(ro.last_name, '')), '')
                           AS relationship_owner
                FROM clients c
                LEFT JOIN public_users ro ON ro.id = c.relationship_owner_id
                WHERE c.stripe_customer_id IS NOT NULL
                  AND c.deleted_at IS NULL
            """))
            client_rows = result.mappings().all()
        except Exception as e:
            logger.warning(f"relationship_owner JOIN failed, falling back to simple query: {e}")
            result = await db.execute(text("""
                SELECT c.id, c.name, c.stripe_customer_id,
                       NULL AS relationship_owner
                FROM clients c
                WHERE c.stripe_customer_id IS NOT NULL
                  AND c.deleted_at IS NULL
            """))
            client_rows = result.mappings().all()

        cust_to_client: dict[str, dict] = {
            row["stripe_customer_id"]: {
                "id": str(row["id"]),
                "name": row["name"],
                "relationship_owner": row["relationship_owner"],
            }
            for row in client_rows
        }

        # 2. Fetch all active subscriptions from Stripe.
        # NOTE: Stripe caps expand depth at 4 levels, so data.items.data.price.product
        # (5 levels) is rejected. We pre-load every product in one paginated call
        # and look names up in memory — far cheaper than per-item Product.retrieve.
        _product_name_cache: dict[str, str] = {}
        try:
            for prod in stripe_service.stripe.Product.list(
                active=True, limit=100
            ).auto_paging_iter():
                if prod.get("id"):
                    _product_name_cache[prod["id"]] = prod.get("name", "Unknown")
        except Exception as e:
            logger.warning(f"Product pre-load failed, names will be unresolved: {e}")

        def _resolve_product_name(product_ref: Any) -> str | None:
            if isinstance(product_ref, dict):
                return product_ref.get("name")
            if not isinstance(product_ref, str) or not product_ref:
                return None
            # Fall back to the raw ID when not cached so support staff have
            # something to grep on; better than silently dropping to None.
            return _product_name_cache.get(product_ref, product_ref)

        subscriptions = stripe_service.stripe.Subscription.list(
            status="active",
            limit=100,
            expand=["data.discount.coupon"],
        )

        clients_arr: list[dict] = []
        total_mrr_cents = 0
        now_dt = datetime.now(timezone.utc)

        # Summary counters
        billing_type_counts = {"monthly": 0, "annual": 0, "unknown": 0}
        discount_counts = {"active_discounts": 0, "expired_discounts": 0, "no_discount": 0}
        renewal_counts = {"next_30_days": 0, "next_90_days": 0}

        for raw_sub in subscriptions.auto_paging_iter():
            # StripeObject in this SDK does not expose .get(), and dict(obj)
            # fails because __iter__ yields numeric indices. Round-trip via
            # JSON — same proven pattern as /billing/subscriptions-debug.
            # Accept dicts directly so tests can mock with plain Python dicts.
            if isinstance(raw_sub, dict):
                sub = raw_sub
            else:
                try:
                    sub = json.loads(str(raw_sub))
                except Exception:
                    logger.warning(
                        f"Skipping subscription {getattr(raw_sub, 'id', '?')}: "
                        f"could not normalize"
                    )
                    continue
            cust_id = sub["customer"]
            client = cust_to_client.get(cust_id)

            # Track per-item MRR, billing interval, and product name for highest-MRR selection
            sub_mrr_cents = 0
            best_item_mrr = -1
            best_product_name: str | None = None
            best_interval: str | None = None
            product_ids: set[str] = set()

            for item in sub.get("items", {}).get("data", []):
                price = item.get("price", {})
                amount = price.get("unit_amount", 0) or 0
                qty = item.get("quantity", 1) or 1
                recurring = price.get("recurring") or {}
                interval = recurring.get("interval", "month")
                interval_count = recurring.get("interval_count", 1) or 1

                # Normalize to monthly
                if interval == "year":
                    monthly = (amount * qty) / (12 * interval_count)
                elif interval == "month":
                    monthly = (amount * qty) / interval_count
                else:
                    monthly = amount * qty
                sub_mrr_cents += monthly

                # Track distinct product IDs for num_svc_contracted
                product = price.get("product")
                if isinstance(product, dict) and product.get("id"):
                    product_ids.add(product["id"])
                elif isinstance(product, str):
                    product_ids.add(product)

                # Track highest-MRR item for service_tier and billing_type
                if monthly > best_item_mrr:
                    best_item_mrr = monthly
                    best_interval = interval
                    best_product_name = _resolve_product_name(price.get("product"))

            # service_tier: product name of highest-MRR item
            service_tier = best_product_name

            # billing_type: map interval of highest-MRR item
            if best_interval == "month":
                billing_type = "Monthly"
            elif best_interval == "year":
                billing_type = "Annual"
            else:
                billing_type = "Unknown"

            # discount_pct: check subscription-level discount
            discount_pct: float = 0.0
            discount_obj = sub.get("discount")
            try:
                if discount_obj and discount_obj.get("coupon"):
                    coupon = discount_obj["coupon"]
                    if coupon.get("percent_off"):
                        discount_pct = float(coupon["percent_off"])
                    elif coupon.get("amount_off") and sub_mrr_cents > 0:
                        discount_pct = round(
                            (coupon["amount_off"] / sub_mrr_cents) * 100, 1
                        )
            except Exception:
                logger.warning(f"Failed to parse discount for sub {sub.get('id')}: {traceback.format_exc()}")
                discount_pct = 0.0

            # contract_renewal_date: current_period_end as ISO date
            period_end_ts = sub.get("current_period_end")
            contract_renewal_date: str | None = None
            if period_end_ts:
                renewal_dt = datetime.fromtimestamp(period_end_ts, tz=timezone.utc)
                contract_renewal_date = renewal_dt.strftime("%Y-%m-%d")
                days_until = (renewal_dt - now_dt).days
                if 0 <= days_until <= 30:
                    renewal_counts["next_30_days"] += 1
                if 0 <= days_until <= 90:
                    renewal_counts["next_90_days"] += 1

            # Billing type breakdown
            billing_type_counts[billing_type.lower()] = billing_type_counts.get(billing_type.lower(), 0) + 1

            # Discount summary
            if discount_obj:
                end_ts = discount_obj.get("end")
                if end_ts and end_ts < now_dt.timestamp():
                    discount_counts["expired_discounts"] += 1
                else:
                    discount_counts["active_discounts"] += 1
            else:
                discount_counts["no_discount"] += 1

            sub_mrr = round(sub_mrr_cents / 100, 2)
            total_mrr_cents += sub_mrr_cents

            clients_arr.append({
                "client_id": client["id"] if client else None,
                "client_name": client["name"] if client else f"Unknown ({cust_id})",
                "stripe_customer_id": cust_id,
                "mrr": sub_mrr,
                "arr": round(sub_mrr * 12, 2),
                "subscription_id": sub["id"],
                "status": sub["status"],
                "relationship_owner": client["relationship_owner"] if client else None,
                "service_tier": service_tier,
                "billing_type": billing_type,
                "discount_pct": discount_pct,
                "contract_renewal_date": contract_renewal_date,
                "num_svc_contracted": len(product_ids),
            })

        total_mrr = round(total_mrr_cents / 100, 2)
        total_arr = round(total_mrr * 12, 2)
        arr_goal = 1750000
        arr_progress_pct = round((total_arr / arr_goal * 100) if arr_goal else 0, 1)

        # Aggregate revenue by relationship owner
        owner_agg: dict[str, dict] = {}
        for c in clients_arr:
            owner = c.get("relationship_owner") or "Unassigned"
            if owner not in owner_agg:
                owner_agg[owner] = {"relationship_owner": owner, "mrr": 0.0, "clients": 0}
            owner_agg[owner]["mrr"] = round(owner_agg[owner]["mrr"] + c["mrr"], 2)
            owner_agg[owner]["clients"] += 1
        revenue_by_owner = sorted(owner_agg.values(), key=lambda o: o["mrr"], reverse=True)

        payload = {
            "total_mrr": total_mrr,
            "total_arr": total_arr,
            "arr_goal": arr_goal,
            "arr_progress_pct": arr_progress_pct,
            "active_subscriptions": len(clients_arr),
            "clients": sorted(clients_arr, key=lambda c: c["mrr"], reverse=True),
            "revenue_by_owner": revenue_by_owner,
            "billing_type_breakdown": billing_type_counts,
            "discount_summary": discount_counts,
            "upcoming_renewals": renewal_counts,
        }

        _revenue_cache["data"] = payload
        _revenue_cache["ts"] = now
        return payload

    except Exception as e:
        tb = traceback.format_exc()
        logger.error(f"revenue_dashboard FAILED: {e}")
        logger.error(tb)
        # Surface error class + message + traceback so the frontend debug
        # probe can identify the root cause without ECS log access.
        raise HTTPException(
            status_code=500,
            detail=f"{type(e).__name__}: {e}\n{tb}",
        )


# ── Webhook (NO AUTH — validated via Stripe signature) ────────────────────────


@router.post("/webhooks/stripe")
async def stripe_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Handle Stripe webhook events. No auth — signature-verified."""
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")
    if not sig_header:
        raise HTTPException(status_code=400, detail="Missing stripe-signature header")
    try:
        result = await stripe_service.handle_webhook(db, payload, sig_header)
    except Exception as exc:
        logger.error("Webhook error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc))
    return result
