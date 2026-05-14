"""Tests for REV-015: num_svc_contracted and num_svc_performing fields."""

import sys
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

# Mock stripe before any app imports
stripe_mock = MagicMock()
sys.modules.setdefault("stripe", stripe_mock)


# ── Helpers ──────────────────────────────────────────────────────────────────


def _make_sub(
    sub_id="sub_1",
    customer="cus_1",
    status="active",
    items=None,
    discount=None,
    current_period_end=None,
):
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
    product_id="prod_growth",
):
    return {
        "price": {
            "unit_amount": unit_amount,
            "recurring": {
                "interval": interval,
                "interval_count": interval_count,
            },
            "product": {"name": product_name, "id": product_id},
        },
        "quantity": quantity,
    }


def _make_fake_db_result(rows):
    mapping_rows = list(rows)
    result_mock = MagicMock()
    result_mock.mappings.return_value.all.return_value = mapping_rows
    db = AsyncMock()
    db.execute.return_value = result_mock
    return db


def _make_sub_list(subs):
    mock_list = MagicMock()
    mock_list.auto_paging_iter.return_value = iter(subs)
    return mock_list


from app.api.v1.endpoints import billing as billing_mod


@pytest.fixture(autouse=True)
def clear_cache():
    billing_mod._revenue_cache["data"] = None
    billing_mod._revenue_cache["ts"] = 0.0
    yield


# ── num_svc_contracted tests (billing.py) ───────────────────────────────────


@pytest.mark.asyncio
async def test_num_svc_contracted_single_product():
    """One subscription item → num_svc_contracted = 1."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[_make_item(product_id="prod_lic")],
        current_period_end=int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["num_svc_contracted"] == 1



@pytest.mark.asyncio
async def test_num_svc_contracted_multiple_products():
    """Three distinct product IDs → num_svc_contracted = 3."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[
            _make_item(product_id="prod_lic", product_name="Licensing"),
            _make_item(product_id="prod_obl", product_name="Obligations"),
            _make_item(product_id="prod_train", product_name="Training"),
        ],
        current_period_end=int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["num_svc_contracted"] == 3



@pytest.mark.asyncio
async def test_num_svc_contracted_duplicate_products():
    """Two items with the same product ID → num_svc_contracted = 1 (distinct)."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[
            _make_item(product_id="prod_lic", product_name="Licensing"),
            _make_item(product_id="prod_lic", product_name="Licensing Add-on"),
        ],
        current_period_end=int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["num_svc_contracted"] == 1



@pytest.mark.asyncio
async def test_num_svc_contracted_no_items():
    """Subscription with no items → num_svc_contracted = 0."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    sub = _make_sub(
        customer="cus_1",
        items=[],
        current_period_end=int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["num_svc_contracted"] == 0



@pytest.mark.asyncio
async def test_num_svc_contracted_product_as_string():
    """When product is a string ID (not expanded), it should still be counted."""
    db = _make_fake_db_result([
        {"id": "c1", "name": "Client A", "stripe_customer_id": "cus_1", "relationship_owner": None},
    ])
    item = _make_item(product_id="prod_a")
    item["price"]["product"] = "prod_a"  # string, not dict
    item2 = _make_item(product_id="prod_b")
    item2["price"]["product"] = "prod_b"
    sub = _make_sub(
        customer="cus_1",
        items=[item, item2],
        current_period_end=int(datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp()),
    )

    with patch.object(billing_mod.stripe_service, "stripe") as mock_stripe:
        mock_stripe.Subscription.list.return_value = _make_sub_list([sub])
        result = await billing_mod.revenue_dashboard(db=db, current_user=MagicMock())

    assert result["clients"][0]["num_svc_contracted"] == 2


# ── num_svc_performing tests (revenue.py — SQL logic) ───────────────────────


@pytest.mark.asyncio
async def test_num_svc_performing_returned_in_clients():
    """The /revenue/clients endpoint should include num_svc_performing per row."""
    from app.api.v1.endpoints import revenue as revenue_mod

    fake_row = MagicMock()
    fake_row._mapping = {
        "id": "c1",
        "company_name": "Test Corp",
        "nmls_number": "12345",
        "status": "Active",
        "service_tier": "Grow",
        "total_monthly_revenue": 1499.0,
        "annual_value": 17988.0,
        "relationship_owner": None,
        "handles_registered_agent": False,
        "talentlms_branch_id": None,
        "num_los": 5,
        "num_states_licensed": 3,
        "num_svc_contracted": 2,
        "num_svc_performing": 4,
        "billing_type": "Monthly",
        "discount_pct": 0,
        "contract_renewal_date": None,
    }

    db = AsyncMock()
    rows_result = MagicMock()
    rows_result.fetchall.return_value = [fake_row]
    count_result = MagicMock()
    count_result.scalar.return_value = 1
    db.execute.side_effect = [rows_result, count_result]

    result = await revenue_mod.get_revenue_clients(
        tier=None, search=None, limit=100, offset=0, db=db, _=MagicMock()
    )

    assert len(result["items"]) == 1
    assert result["items"][0]["num_svc_performing"] == 4
    assert result["items"][0]["num_svc_contracted"] == 2


@pytest.mark.asyncio
async def test_num_svc_performing_zero_when_no_activity():
    """num_svc_performing should be 0 when client has no module activity."""
    from app.api.v1.endpoints import revenue as revenue_mod

    fake_row = MagicMock()
    fake_row._mapping = {
        "id": "c2",
        "company_name": "Empty Corp",
        "nmls_number": None,
        "status": "Active",
        "service_tier": "Launch",
        "total_monthly_revenue": 999.0,
        "annual_value": 11988.0,
        "relationship_owner": None,
        "handles_registered_agent": False,
        "talentlms_branch_id": None,
        "num_los": 0,
        "num_states_licensed": 0,
        "num_svc_contracted": 0,
        "num_svc_performing": 0,
        "billing_type": None,
        "discount_pct": 0,
        "contract_renewal_date": None,
    }

    db = AsyncMock()
    rows_result = MagicMock()
    rows_result.fetchall.return_value = [fake_row]
    count_result = MagicMock()
    count_result.scalar.return_value = 1
    db.execute.side_effect = [rows_result, count_result]

    result = await revenue_mod.get_revenue_clients(
        tier=None, search=None, limit=100, offset=0, db=db, _=MagicMock()
    )

    assert result["items"][0]["num_svc_performing"] == 0
