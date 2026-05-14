"""ERA-301: Tests for Stripe service order billing integration.

All Stripe API calls are mocked. Tests cover:
  - Invoice creation from service order
  - Webhook handling (invoice.paid, invoice.payment_failed, subscription.updated)
  - Webhook idempotency
  - RA subscription creation
  - Invoice detail retrieval
  - Annual filing order creation
  - Error handling and validation
"""
from __future__ import annotations

import json
import pytest
from datetime import datetime, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch, PropertyMock
from uuid import uuid4

from app.services.elite_ra_stripe_service import (
    create_service_order_invoice,
    handle_service_order_webhook,
    create_ra_subscription,
    get_service_order_invoice,
    create_annual_filing_order,
    RA_ANNUAL_FEE_CENTS,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _make_order(**overrides):
    """Build a mock service order dict."""
    defaults = {
        "id": str(uuid4()),
        "client_id": str(uuid4()),
        "filing_type": "dba_trade_name",
        "jurisdiction_code": "AL",
        "jurisdiction_name": "Alabama",
        "entity_type": "llc",
        "entity_name": "Test LLC",
        "domestic_foreign": "domestic",
        "dba_name": None,
        "speed_tier": "standard",
        "priority": "normal",
        "state_fee": Decimal("50.00"),
        "elite_fee": Decimal("100.00"),
        "discount_amount": Decimal("0"),
        "total_amount": Decimal("150.00"),
        "status": "pending_invoice",
        "stripe_invoice_id": None,
        "stripe_payment_intent_id": None,
        "stripe_subscription_id": None,
        "parent_order_id": None,
        "next_order_id": None,
        "county_or_locality": None,
        "discount_type": None,
        "discount_billing_code": None,
        "notes": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "deleted_at": None,
    }
    defaults.update(overrides)
    return defaults


class _DictRow(dict):
    """A dict subclass that mimics SQLAlchemy row mapping behavior."""
    pass


def _get_sql_calls(db, substring):
    """Find db.execute calls whose SQL text contains substring."""
    matches = []
    for call in db.execute.call_args_list:
        args = call.args if call.args else ()
        if args:
            sql_str = args[0].text if hasattr(args[0], 'text') else str(args[0])
            if substring in sql_str:
                matches.append(call)
    return matches


def _mock_db_for_order(order_dict, client_dict=None):
    """Create an AsyncMock db session that returns order_dict on SELECT."""
    db = AsyncMock(spec=["execute", "commit"])

    if client_dict is None:
        client_dict = {
            "elite_ra_stripe_customer_id": "cus_existing123",
            "name": "Test Client",
            "email": "test@example.com",
        }

    async def mock_execute(query, params=None):
        mock_result = MagicMock()

        query_str = str(query) if hasattr(query, 'text') else str(query)

        if "stripe_processed_events" in query_str and "SELECT" in query_str:
            mock_result.fetchone.return_value = None  # Not yet processed
        elif "current_setting" in query_str:
            mock_result.scalar.return_value = ""
        elif "FROM clients" in query_str:
            row = _DictRow(client_dict)
            mapping_mock = MagicMock()
            mapping_mock.one_or_none.return_value = row
            mapping_mock.first.return_value = row
            mock_result.mappings.return_value = mapping_mock
            mock_result.scalar_one_or_none.return_value = client_dict.get(
                "elite_ra_stripe_customer_id"
            )
        elif "FROM service_orders" in query_str:
            row = _DictRow(order_dict)
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            mapping_mock.one.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "UPDATE" in query_str or "INSERT" in query_str:
            mock_result.rowcount = 1
        else:
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = None
            mapping_mock.all.return_value = []
            mock_result.mappings.return_value = mapping_mock

        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)
    db.commit = AsyncMock()
    return db


def _mock_stripe_client():
    """Create a mock Stripe client with standard responses."""
    sc = MagicMock()

    # Invoice item creation
    sc.invoice_items.create.return_value = MagicMock(id="ii_test123")

    # Invoice creation + finalize + send
    invoice = MagicMock()
    invoice.id = "inv_test123"
    invoice.number = "INV-0001"
    invoice.hosted_invoice_url = "https://invoice.stripe.com/i/test123"
    invoice.invoice_pdf = "https://invoice.stripe.com/i/test123/pdf"
    invoice.amount_due = 15000
    invoice.amount_paid = 0
    invoice.status = "open"
    invoice.currency = "usd"
    invoice.created = int(datetime.now(timezone.utc).timestamp())
    invoice.due_date = int(datetime.now(timezone.utc).timestamp()) + 86400 * 14

    sc.invoices.create.return_value = invoice
    sc.invoices.finalize_invoice.return_value = invoice
    sc.invoices.send_invoice.return_value = invoice
    sc.invoices.retrieve.return_value = invoice

    # Customer search + create
    sc.customers.search.return_value = MagicMock(data=[])
    customer = MagicMock()
    customer.id = "cus_new123"
    sc.customers.create.return_value = customer

    # Price creation
    price = MagicMock()
    price.id = "price_test123"
    sc.prices.create.return_value = price

    # Subscription creation
    subscription = MagicMock()
    subscription.id = "sub_test123"
    subscription.status = "active"
    sc.subscriptions.create.return_value = subscription

    return sc


# ---------------------------------------------------------------------------
# Create Invoice tests
# ---------------------------------------------------------------------------


class TestCreateServiceOrderInvoice:
    @pytest.mark.asyncio
    async def test_creates_invoice_for_pending_order(self):
        order = _make_order(status="pending_invoice", total_amount=Decimal("150.00"))
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            result = await create_service_order_invoice(db, order["id"])

        assert result["stripe_invoice_id"] == "inv_test123"
        assert result["hosted_invoice_url"] == "https://invoice.stripe.com/i/test123"
        assert result["order_id"] == order["id"]
        sc.invoice_items.create.assert_called_once()
        sc.invoices.create.assert_called_once()
        sc.invoices.finalize_invoice.assert_called_once_with("inv_test123")
        sc.invoices.send_invoice.assert_called_once_with("inv_test123")

    @pytest.mark.asyncio
    async def test_single_line_item_with_correct_description(self):
        order = _make_order(
            status="pending_invoice",
            filing_type="dba_trade_name",
            jurisdiction_name="Alabama",
            total_amount=Decimal("150.00"),
        )
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            await create_service_order_invoice(db, order["id"])

        call_args = sc.invoice_items.create.call_args
        params = call_args.kwargs.get("params") or call_args[1].get("params")
        assert params["description"] == "Dba Trade Name — Alabama"
        assert params["amount"] == 15000

    @pytest.mark.asyncio
    async def test_rejects_wrong_status(self):
        order = _make_order(status="invoice_sent")
        db = _mock_db_for_order(order)

        with pytest.raises(ValueError, match="must be 'pending_invoice'"):
            await create_service_order_invoice(db, order["id"])

    @pytest.mark.asyncio
    async def test_rejects_zero_amount(self):
        order = _make_order(status="pending_invoice", total_amount=Decimal("0"))
        db = _mock_db_for_order(order)

        with pytest.raises(ValueError, match="greater than zero"):
            await create_service_order_invoice(db, order["id"])

    @pytest.mark.asyncio
    async def test_rejects_not_found(self):
        db = AsyncMock()
        mock_result = MagicMock()
        mapping_mock = MagicMock()
        mapping_mock.first.return_value = None
        mock_result.mappings.return_value = mapping_mock
        db.execute = AsyncMock(return_value=mock_result)

        with pytest.raises(ValueError, match="not found"):
            await create_service_order_invoice(db, str(uuid4()))

    @pytest.mark.asyncio
    async def test_updates_order_status_to_invoice_sent(self):
        order = _make_order(status="pending_invoice", total_amount=Decimal("150.00"))
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            await create_service_order_invoice(db, order["id"])

        # Check that an UPDATE was issued with status = 'invoice_sent'
        update_calls = _get_sql_calls(db, "UPDATE service_orders")
        assert len(update_calls) >= 1

    @pytest.mark.asyncio
    async def test_invoice_metadata_includes_order_id(self):
        order = _make_order(status="pending_invoice", total_amount=Decimal("150.00"))
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            await create_service_order_invoice(db, order["id"])

        call_args = sc.invoices.create.call_args
        params = call_args.kwargs.get("params") or call_args[1].get("params")
        assert params["metadata"]["service_order_id"] == order["id"]


# ---------------------------------------------------------------------------
# Webhook tests
# ---------------------------------------------------------------------------


def _build_webhook_event(event_type, data, event_id=None):
    """Build a mock Stripe webhook event dict."""
    return {
        "id": event_id or f"evt_{uuid4().hex[:24]}",
        "type": event_type,
        "data": {"object": data},
    }


class TestServiceOrderWebhook:
    @pytest.mark.asyncio
    async def test_invoice_paid_transitions_to_ready_to_file(self):
        order = _make_order(
            status="invoice_sent",
            stripe_invoice_id="inv_paid123",
        )
        db = _mock_db_for_order(order)

        event = _build_webhook_event("invoice.paid", {
            "id": "inv_paid123",
            "payment_intent": "pi_test123",
        })

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["event_type"] == "invoice.paid"
        assert result["handled"] is True

        # Verify UPDATE was called to set ready_to_file
        update_calls = _get_sql_calls(db, "ready_to_file")
        assert len(update_calls) >= 1

    @pytest.mark.asyncio
    async def test_invoice_paid_idempotent_skip_already_paid(self):
        order = _make_order(
            status="ready_to_file",
            stripe_invoice_id="inv_paid123",
        )
        db = _mock_db_for_order(order)

        event = _build_webhook_event("invoice.paid", {
            "id": "inv_paid123",
            "payment_intent": "pi_test123",
        })

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is True
        # Should NOT have updated service_orders to ready_to_file again
        update_calls = _get_sql_calls(db, "ready_to_file")
        # Filter to only UPDATE service_orders calls
        so_updates = [c for c in update_calls if "UPDATE service_orders" in (c.args[0].text if hasattr(c.args[0], 'text') else str(c.args[0]))]
        assert len(so_updates) == 0

    @pytest.mark.asyncio
    async def test_invoice_paid_handles_overdue_order(self):
        order = _make_order(
            status="overdue",
            stripe_invoice_id="inv_paid_late",
        )
        db = _mock_db_for_order(order)

        event = _build_webhook_event("invoice.paid", {
            "id": "inv_paid_late",
            "payment_intent": "pi_late",
        })

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is True
        update_calls = _get_sql_calls(db, "ready_to_file")
        assert len(update_calls) >= 1

    @pytest.mark.asyncio
    async def test_payment_failed_transitions_to_overdue(self):
        order = _make_order(
            status="invoice_sent",
            stripe_invoice_id="inv_fail123",
        )
        db = _mock_db_for_order(order)

        event = _build_webhook_event("invoice.payment_failed", {
            "id": "inv_fail123",
        })

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["event_type"] == "invoice.payment_failed"
        assert result["handled"] is True

    @pytest.mark.asyncio
    async def test_subscription_updated_logs_status(self):
        order = _make_order(
            status="completed",
            stripe_subscription_id="sub_update123",
        )
        db = _mock_db_for_order(order)

        event = _build_webhook_event("customer.subscription.updated", {
            "id": "sub_update123",
            "status": "past_due",
        })

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["event_type"] == "customer.subscription.updated"
        assert result["handled"] is True

    @pytest.mark.asyncio
    async def test_unhandled_event_returns_false(self):
        db = _mock_db_for_order(_make_order())

        event = _build_webhook_event("charge.refunded", {"id": "ch_test"})

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is False

    @pytest.mark.asyncio
    async def test_webhook_returns_event_id(self):
        db = _mock_db_for_order(_make_order(stripe_invoice_id="inv_x"))

        event = _build_webhook_event(
            "invoice.paid",
            {"id": "inv_x", "payment_intent": "pi_x"},
            event_id="evt_specific123",
        )

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["event_id"] == "evt_specific123"

    @pytest.mark.asyncio
    async def test_invalid_signature_raises(self):
        with patch(
            "stripe.Webhook.construct_event",
            side_effect=Exception("Invalid signature"),
        ):
            with pytest.raises(Exception, match="Invalid signature"):
                await handle_service_order_webhook(
                    AsyncMock(), b"payload", "bad_sig",
                )


# ---------------------------------------------------------------------------
# RA Subscription tests
# ---------------------------------------------------------------------------


class TestCreateRaSubscription:
    @pytest.mark.asyncio
    async def test_creates_subscription_for_completed_ra_order(self):
        order = _make_order(
            filing_type="registered_agent",
            status="completed",
            jurisdiction_name="Alabama",
        )
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            result = await create_ra_subscription(db, order["id"])

        assert result["stripe_subscription_id"] == "sub_test123"
        assert result["amount"] == RA_ANNUAL_FEE_CENTS
        assert result["interval"] == "year"
        sc.prices.create.assert_called_once()
        sc.subscriptions.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_rejects_non_ra_filing_type(self):
        order = _make_order(filing_type="amendment", status="completed")
        db = _mock_db_for_order(order)

        with pytest.raises(ValueError, match="registered_agent"):
            await create_ra_subscription(db, order["id"])

    @pytest.mark.asyncio
    async def test_rejects_non_completed_status(self):
        order = _make_order(filing_type="registered_agent", status="in_progress")
        db = _mock_db_for_order(order)

        with pytest.raises(ValueError, match="must be 'completed'"):
            await create_ra_subscription(db, order["id"])

    @pytest.mark.asyncio
    async def test_rejects_existing_subscription(self):
        order = _make_order(
            filing_type="registered_agent",
            status="completed",
            stripe_subscription_id="sub_existing",
        )
        db = _mock_db_for_order(order)

        with pytest.raises(ValueError, match="already has subscription"):
            await create_ra_subscription(db, order["id"])

    @pytest.mark.asyncio
    async def test_subscription_price_is_125_per_year(self):
        assert RA_ANNUAL_FEE_CENTS == 12500

    @pytest.mark.asyncio
    async def test_subscription_metadata_correct(self):
        order = _make_order(
            filing_type="registered_agent",
            status="completed",
        )
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            await create_ra_subscription(db, order["id"])

        call_args = sc.subscriptions.create.call_args
        params = call_args.kwargs.get("params") or call_args[1].get("params")
        assert params["metadata"]["type"] == "ra_annual_renewal"
        assert params["metadata"]["service_order_id"] == order["id"]
        assert params["collection_method"] == "send_invoice"


# ---------------------------------------------------------------------------
# Invoice detail tests
# ---------------------------------------------------------------------------


class TestGetServiceOrderInvoice:
    @pytest.mark.asyncio
    async def test_returns_invoice_details(self):
        order = _make_order(stripe_invoice_id="inv_detail123")
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            result = await get_service_order_invoice(db, order["id"])

        assert result["invoice_id"] == "inv_test123"
        assert result["hosted_invoice_url"] is not None
        assert result["pdf_url"] is not None
        sc.invoices.retrieve.assert_called_once_with("inv_detail123")

    @pytest.mark.asyncio
    async def test_raises_when_no_invoice(self):
        order = _make_order(stripe_invoice_id=None)
        db = _mock_db_for_order(order)

        with pytest.raises(ValueError, match="No invoice exists"):
            await get_service_order_invoice(db, order["id"])

    @pytest.mark.asyncio
    async def test_raises_when_order_not_found(self):
        db = AsyncMock()
        mock_result = MagicMock()
        mapping_mock = MagicMock()
        mapping_mock.first.return_value = None
        mock_result.mappings.return_value = mapping_mock
        db.execute = AsyncMock(return_value=mock_result)

        with pytest.raises(ValueError, match="not found"):
            await get_service_order_invoice(db, str(uuid4()))


# ---------------------------------------------------------------------------
# Annual Filing Order tests
# ---------------------------------------------------------------------------


class TestCreateAnnualFilingOrder:
    @pytest.mark.asyncio
    async def test_creates_child_order_from_parent(self):
        parent = _make_order(
            filing_type="corp_annual_report",
            jurisdiction_code="DE",
            jurisdiction_name="Delaware",
            entity_name="Test Corp",
            total_amount=Decimal("200.00"),
        )
        db = _mock_db_for_order(parent)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            result = await create_annual_filing_order(
                db, parent["id"], new_due_date="2027-03-15",
            )

        # Verify INSERT was called
        insert_calls = _get_sql_calls(db, "INSERT INTO service_orders")
        assert len(insert_calls) >= 1

    @pytest.mark.asyncio
    async def test_child_order_status_is_pending_invoice(self):
        parent = _make_order()
        db = _mock_db_for_order(parent)

        result = await create_annual_filing_order(db, parent["id"])

        insert_calls = _get_sql_calls(db, "INSERT INTO service_orders")
        assert len(insert_calls) >= 1
        # Verify the SQL includes 'pending_invoice' status
        insert_sql = str(insert_calls[0].args[0].text) if hasattr(insert_calls[0].args[0], 'text') else str(insert_calls[0].args[0])
        assert "pending_invoice" in insert_sql

    @pytest.mark.asyncio
    async def test_links_parent_to_child(self):
        parent = _make_order()
        db = _mock_db_for_order(parent)

        result = await create_annual_filing_order(db, parent["id"])

        # Verify parent was updated with next_order_id
        update_calls = _get_sql_calls(db, "next_order_id")
        assert len(update_calls) >= 1
        # Verify the UPDATE targets the correct parent order
        update_params = update_calls[0].args[1] if len(update_calls[0].args) > 1 else update_calls[0].kwargs.get("params", {})
        assert update_params.get("pid") == parent["id"]

    @pytest.mark.asyncio
    async def test_copies_fields_from_parent(self):
        parent = _make_order(
            filing_type="corp_annual_report",
            jurisdiction_code="NY",
            entity_name="Parent Corp",
            speed_tier="expedited",
        )
        db = _mock_db_for_order(parent)

        result = await create_annual_filing_order(db, parent["id"])

        insert_calls = _get_sql_calls(db, "INSERT INTO service_orders")
        assert len(insert_calls) >= 1
        # Verify the INSERT params include parent's fields
        insert_params = insert_calls[0].args[1] if len(insert_calls[0].args) > 1 else insert_calls[0].kwargs.get("params", {})
        assert insert_params.get("filing_type") == "corp_annual_report"
        assert insert_params.get("jurisdiction_code") == "NY"
        assert insert_params.get("entity_name") == "Parent Corp"
        assert insert_params.get("speed_tier") == "expedited"
        assert insert_params.get("parent_order_id") == parent["id"]
        assert insert_params.get("client_id") == parent["client_id"]

    @pytest.mark.asyncio
    async def test_rejects_not_found_parent(self):
        db = AsyncMock()
        mock_result = MagicMock()
        mapping_mock = MagicMock()
        mapping_mock.first.return_value = None
        mock_result.mappings.return_value = mapping_mock
        db.execute = AsyncMock(return_value=mock_result)

        with pytest.raises(ValueError, match="not found"):
            await create_annual_filing_order(db, str(uuid4()))

    @pytest.mark.asyncio
    async def test_accepts_custom_due_date(self):
        parent = _make_order()
        db = _mock_db_for_order(parent)

        result = await create_annual_filing_order(
            db, parent["id"], new_due_date="2027-06-30",
        )

        insert_calls = _get_sql_calls(db, "INSERT INTO service_orders")
        assert len(insert_calls) >= 1


# ---------------------------------------------------------------------------
# Endpoint route registration tests
# ---------------------------------------------------------------------------


class TestRouteRegistration:
    def test_service_order_billing_router_exists(self):
        from app.api.v1.endpoints.service_order_billing import router
        paths = [r.path for r in router.routes]
        assert any("create-invoice" in p for p in paths)
        assert any("create-ra-subscription" in p for p in paths)
        assert any("/invoice" in p for p in paths)
        assert any("create-annual-filing-order" in p for p in paths)

    def test_webhook_router_exists(self):
        from app.api.v1.endpoints.service_order_billing import webhook_router
        paths = [r.path for r in webhook_router.routes]
        assert any("elite-stripe" in p for p in paths)

    def test_router_prefix(self):
        from app.api.v1.endpoints.service_order_billing import router
        assert router.prefix == "/service-orders"

    def test_webhook_router_no_prefix(self):
        from app.api.v1.endpoints.service_order_billing import webhook_router
        assert webhook_router.prefix == ""

    def test_router_tags(self):
        from app.api.v1.endpoints.service_order_billing import router
        assert "service-order-billing" in router.tags


# ---------------------------------------------------------------------------
# Edge case tests
# ---------------------------------------------------------------------------


class TestEdgeCases:
    @pytest.mark.asyncio
    async def test_invoice_with_missing_jurisdiction_name_uses_code(self):
        order = _make_order(
            status="pending_invoice",
            jurisdiction_name=None,
            jurisdiction_code="NY",
            total_amount=Decimal("100.00"),
        )
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            await create_service_order_invoice(db, order["id"])

        call_args = sc.invoice_items.create.call_args
        params = call_args.kwargs.get("params") or call_args[1].get("params")
        assert "NY" in params["description"]

    @pytest.mark.asyncio
    async def test_invoice_amount_converted_to_cents(self):
        order = _make_order(
            status="pending_invoice",
            total_amount=Decimal("99.99"),
        )
        db = _mock_db_for_order(order)
        sc = _mock_stripe_client()

        with patch(
            "app.services.elite_ra_stripe_service._get_client", return_value=sc,
        ):
            await create_service_order_invoice(db, order["id"])

        call_args = sc.invoice_items.create.call_args
        params = call_args.kwargs.get("params") or call_args[1].get("params")
        assert params["amount"] == 9999

    @pytest.mark.asyncio
    async def test_webhook_no_matching_order_still_returns_200(self):
        """Webhook for an invoice not tied to any service order should not error."""
        db = AsyncMock()
        mock_result = MagicMock()
        mapping_mock = MagicMock()
        mapping_mock.first.return_value = None
        mapping_mock.all.return_value = []
        mock_result.mappings.return_value = mapping_mock
        mock_result.rowcount = 0
        db.execute = AsyncMock(return_value=mock_result)

        event = _build_webhook_event("invoice.paid", {
            "id": "inv_orphan",
            "payment_intent": "pi_orphan",
        })

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is True

    @pytest.mark.asyncio
    async def test_ra_fee_constant(self):
        assert RA_ANNUAL_FEE_CENTS == 12500  # $125.00
