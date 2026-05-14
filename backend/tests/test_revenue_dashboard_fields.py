"""Tests for revenue dashboard additional fields (REV-009, REV-018)."""

import sys
import time
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

# Mock stripe before any app imports
stripe_mock = MagicMock()
sys.modules.setdefault("stripe", stripe_mock)


# ── Helpers to build fake Stripe subscription objects ────────────────────────


def _make_sub(
    sub_id="sub_1",
    customer="cus_1",
    status="active",
    items=None,
    discount=None,
    current_period_end=None,
):
    """Build a dict mimicking a Stripe Subscription object."""
    return {
        "id": sub_id,
        "customer": customer,
        "status": status,
        "items": {"data": items or []},
        "discount": discount,
        "current_period_end": current_period_end,
    }


def _make_item(
    unit_amount=5000,
    quantity=1,
    interval="month",
    interval_count=1,
    product_name="Growth",
):
    """Build a subscription item with an expanded price+product."""
    return {
        "price": {
            "unit_amount": unit_amount,
            "recurring": {
                "interval": interval,
                "interval_count": interval_count,
            },
            "product": {"name": product_name},
        },
        "quantity": quantity,
    }


# ── Extraction logic tests ──────────────────────────────────────────────────

# We import the module-level function and exercise the per-subscription
# processing logic by calling the endpoint with mocked DB + Stripe.

from app.api.v1.endpoints import billing as billing_mod


def _make_fake_db_result(rows):
    """Build a mock async DB session that returns given client rows."""
    mapping_rows = []
    for r in rows:
        mapping_rows.append(r)
    result_mock = MagicMock()
    result_mock.mappings.return_value.all.return_value = mapping_rows
    db = AsyncMock()
    db.execute.return_value = result_mock
    return db


def _make_sub_list(subs):
    """Build a mock Stripe Subscription.list result."""
    mock_list = MagicMock()
    mock_list.auto_paging_iter.return_value = iter(subs)
    return mock_list


@pytest.fixture(autouse=True)
def clear_cache():
    """Clear the revenue cache before each test."""
    billing_mod._revenue_cache["data"] = None
    billing_mod._revenue_cache["ts"] = 0.0
    yield


@pytest.mark.asyncio
async def test_service_tier_from_product_name():
    """service_tier should be the product name of the highest-MRR item."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[
            _make_item(unit_amount=2000, product_name="Starter"),
            _make_item(unit_amount=8000, product_name="Enterprise"),
        ],
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    client = result["clients"][0]
    assert client["service_tier"] == "Enterprise"


@pytest.mark.asyncio
async def test_service_tier_product_as_string():
    """When product is a string ID (not expanded), service_tier should be that string."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    item = _make_item(product_name="Growth")
    # Override product to be a string ID instead of dict
    item["price"]["product"] = "prod_abc123"
    sub = _make_sub(
        customer="cus_1",
        items=[item],
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["service_tier"] == "prod_abc123"


@pytest.mark.asyncio
async def test_billing_type_monthly():
    """Monthly interval should map to billing_type 'Monthly'."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item(interval="month")],
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["billing_type"] == "Monthly"
    assert result["billing_type_breakdown"]["monthly"] == 1


@pytest.mark.asyncio
async def test_billing_type_annual():
    """Yearly interval should map to billing_type 'Annual'."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item(interval="year", unit_amount=60000)],
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["billing_type"] == "Annual"
    assert result["billing_type_breakdown"]["annual"] == 1


@pytest.mark.asyncio
async def test_discount_pct_percent_off():
    """discount_pct should use coupon.percent_off when present."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item(unit_amount=10000)],
        discount={"coupon": {"percent_off": 20, "amount_off": None}, "end": None},
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["discount_pct"] == 20.0


@pytest.mark.asyncio
async def test_discount_pct_amount_off():
    """discount_pct should calculate from amount_off when percent_off is absent."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    # item: 10000 cents/month → sub_mrr_cents = 10000
    # coupon: amount_off = 2000 cents → 2000/10000*100 = 20%
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item(unit_amount=10000)],
        discount={"coupon": {"percent_off": None, "amount_off": 2000}, "end": None},
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["discount_pct"] == 20.0


@pytest.mark.asyncio
async def test_discount_pct_no_discount():
    """discount_pct should default to 0 when no discount is present."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item()],
        discount=None,
        current_period_end=int(datetime(2026, 6, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["discount_pct"] == 0.0
    assert result["discount_summary"]["no_discount"] == 1


@pytest.mark.asyncio
async def test_contract_renewal_date_iso_format():
    """contract_renewal_date should be YYYY-MM-DD from current_period_end."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    # 2026-07-15 00:00:00 UTC
    ts = int(datetime(2026, 7, 15, tzinfo=timezone.utc).timestamp())
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item()],
        current_period_end=ts,
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["contract_renewal_date"] == "2026-07-15"


@pytest.mark.asyncio
async def test_upcoming_renewals_within_30_days():
    """Subscriptions renewing within 30 days should count in next_30_days and next_90_days."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    # Renewal 10 days from now
    from datetime import timedelta
    renewal = datetime.now(timezone.utc) + timedelta(days=10)
    ts = int(renewal.timestamp())
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item()],
        current_period_end=ts,
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["upcoming_renewals"]["next_30_days"] == 1
    assert result["upcoming_renewals"]["next_90_days"] == 1


@pytest.mark.asyncio
async def test_upcoming_renewals_within_90_days_only():
    """Subscriptions renewing in 31-90 days should only count in next_90_days."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    from datetime import timedelta
    renewal = datetime.now(timezone.utc) + timedelta(days=60)
    ts = int(renewal.timestamp())
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item()],
        current_period_end=ts,
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["upcoming_renewals"]["next_30_days"] == 0
    assert result["upcoming_renewals"]["next_90_days"] == 1


@pytest.mark.asyncio
async def test_billing_type_breakdown_mixed():
    """billing_type_breakdown should count all subscription types correctly."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
        {"id": "c2", "name": "Client B", "stripe_customer_id": "cus_2", "relationship_owner": None},
        {"id": "c3", "name": "Client C", "stripe_customer_id": "cus_3", "relationship_owner": None},
    ])
    ts = int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp())
    subs = [
        _make_sub(sub_id="sub_1", customer="cus_1", items=[_make_item(interval="month")], current_period_end=ts),
        _make_sub(sub_id="sub_2", customer="cus_2", items=[_make_item(interval="year", unit_amount=60000)], current_period_end=ts),
        _make_sub(sub_id="sub_3", customer="cus_3", items=[_make_item(interval="month")], current_period_end=ts),
    ]

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list(subs)
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["billing_type_breakdown"] == {"monthly": 2, "annual": 1, "unknown": 0}


@pytest.mark.asyncio
async def test_discount_summary_mixed():
    """discount_summary should correctly categorize active, expired, and no-discount."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
        {"id": "c2", "name": "Client B", "stripe_customer_id": "cus_2", "relationship_owner": None},
        {"id": "c3", "name": "Client C", "stripe_customer_id": "cus_3", "relationship_owner": None},
    ])
    ts = int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp())
    past_ts = int(datetime(2025, 1, 1, tzinfo=timezone.utc).timestamp())  # expired
    subs = [
        _make_sub(sub_id="sub_1", customer="cus_1", items=[_make_item()],
                  discount={"coupon": {"percent_off": 10, "amount_off": None}, "end": None},
                  current_period_end=ts),  # active discount (no end)
        _make_sub(sub_id="sub_2", customer="cus_2", items=[_make_item()],
                  discount={"coupon": {"percent_off": 5, "amount_off": None}, "end": past_ts},
                  current_period_end=ts),  # expired discount
        _make_sub(sub_id="sub_3", customer="cus_3", items=[_make_item()],
                  discount=None, current_period_end=ts),  # no discount
    ]

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list(subs)
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["discount_summary"]["active_discounts"] == 1
    assert result["discount_summary"]["expired_discounts"] == 1
    assert result["discount_summary"]["no_discount"] == 1


@pytest.mark.asyncio
async def test_highest_mrr_item_determines_tier_and_billing():
    """With multiple items, the highest-MRR one should determine service_tier and billing_type."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[
            _make_item(unit_amount=1000, interval="month", product_name="Add-on"),
            _make_item(unit_amount=120000, interval="year", product_name="Enterprise Annual"),
        ],
        current_period_end=int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp()),
    )
    # Enterprise Annual: 120000/12 = 10000 cents/month
    # Add-on: 1000 cents/month
    # Enterprise Annual wins → service_tier="Enterprise Annual", billing_type="Annual"

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    client = result["clients"][0]
    assert client["service_tier"] == "Enterprise Annual"
    assert client["billing_type"] == "Annual"
