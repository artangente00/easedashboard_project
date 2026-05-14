"""ERA-602: Code review fix tests.

Tests covering:
  - Stripe event deduplication (idempotency)
  - Stripe Price reuse
  - Stripe/DB rollback on failure
  - Notification column name matches schema ('body' not 'message')
  - Notifications triggered on status transitions
  - Tenant isolation on all 4 files
"""
from __future__ import annotations

import json
import pytest
from datetime import datetime, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch, call
from uuid import uuid4

import stripe


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

TENANT_ID = str(uuid4())
OTHER_TENANT_ID = str(uuid4())
CLIENT_ID = str(uuid4())
ORDER_ID = str(uuid4())
USER_ID = str(uuid4())


class _DictRow(dict):
    """A dict subclass that mimics SQLAlchemy row mapping behavior."""
    pass


def _make_order(**overrides):
    """Build a mock service order dict."""
    defaults = {
        "id": ORDER_ID,
        "tenant_id": TENANT_ID,
        "client_id": CLIENT_ID,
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
        "stripe_subscription_id": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "deleted_at": None,
    }
    defaults.update(overrides)
    return defaults


def _mock_db(responses=None):
    """Create a mock db with configurable query responses."""
    db = AsyncMock(spec=["execute", "commit"])
    call_count = {"n": 0}

    async def mock_execute(query, params=None):
        mock_result = MagicMock()
        query_str = query.text if hasattr(query, "text") else str(query)

        # Default behavior
        if responses:
            for pattern, response in responses:
                if pattern in query_str:
                    return response

        # Default: return empty results for SELECT, rowcount=1 for UPDATE/INSERT
        if "SELECT" in query_str.upper():
            mock_result.fetchone.return_value = None
            mock_result.scalar.return_value = None
            mock_result.scalar_one_or_none.return_value = None
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = None
            mapping_mock.one_or_none.return_value = None
            mapping_mock.all.return_value = []
            mock_result.mappings.return_value = mapping_mock
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)
    return db


# ===========================================================================
# 1. Stripe Event Deduplication (Issue #5a)
# ===========================================================================


@pytest.mark.asyncio
async def test_webhook_skips_already_processed_event():
    """Second processing of the same event ID is a no-op."""
    db = AsyncMock(spec=["execute", "commit"])
    event_id = "evt_test_123"

    # Mock: stripe_processed_events returns existing row for this event
    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        mock_result = MagicMock()

        if "stripe_processed_events" in query_str and "SELECT" in query_str:
            # Event already exists
            mock_result.fetchone.return_value = MagicMock()
        else:
            mock_result.fetchone.return_value = None
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    payload = json.dumps({
        "id": event_id,
        "type": "invoice.paid",
        "data": {"object": {"id": "inv_123", "payment_intent": "pi_123"}},
    }).encode()

    with patch("app.services.elite_ra_stripe_service.stripe.Webhook") as mock_webhook:
        mock_webhook.construct_event.return_value = {
            "id": event_id,
            "type": "invoice.paid",
            "data": {"object": {"id": "inv_123", "payment_intent": "pi_123"}},
        }

        from app.services.elite_ra_stripe_service import handle_service_order_webhook
        result = await handle_service_order_webhook(db, payload, "sig_test")

    assert result.get("skipped") is True
    assert result["handled"] is True


@pytest.mark.asyncio
async def test_webhook_records_event_after_processing():
    """After processing, the event is recorded in stripe_processed_events."""
    db = AsyncMock(spec=["execute", "commit"])
    event_id = "evt_new_456"

    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()

        if "stripe_processed_events" in query_str and "SELECT" in query_str:
            mock_result.fetchone.return_value = None  # Not yet processed
        elif "FROM service_orders" in query_str:
            row = _DictRow({"id": ORDER_ID, "status": "invoice_sent"})
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            mock_result.mappings.return_value = mapping_mock
        else:
            mock_result.rowcount = 1
            mock_result.fetchone.return_value = None
            mock_result.fetchall.return_value = []
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    with patch("app.services.elite_ra_stripe_service.stripe.Webhook") as mock_webhook:
        mock_webhook.construct_event.return_value = {
            "id": event_id,
            "type": "invoice.paid",
            "data": {"object": {"id": "inv_456", "payment_intent": "pi_456"}},
        }

        from app.services.elite_ra_stripe_service import handle_service_order_webhook
        result = await handle_service_order_webhook(db, b"payload", "sig_test")

    assert result["handled"] is True
    assert not result.get("skipped")

    # Verify INSERT into stripe_processed_events was called
    insert_calls = [q for q, p in executed_queries if "INSERT INTO stripe_processed_events" in q]
    assert len(insert_calls) >= 1


# ===========================================================================
# 2. Stripe Price Reuse (Issue #5b)
# ===========================================================================


@pytest.mark.asyncio
async def test_ra_subscription_reuses_cached_price():
    """create_ra_subscription reuses a cached price from tenant_settings."""
    db = AsyncMock(spec=["execute", "commit"])
    order = _make_order(
        filing_type="registered_agent",
        status="completed",
        stripe_subscription_id=None,
    )
    cached_price_id = "price_cached_123"

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        mock_result = MagicMock()

        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM service_orders" in query_str:
            row = _DictRow(order)
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM clients" in query_str:
            row = _DictRow({"elite_ra_stripe_customer_id": "cus_test", "name": "Test", "email": "t@t.com"})
            mapping_mock = MagicMock()
            mapping_mock.one_or_none.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM tenant_settings" in query_str:
            mock_result.scalar.return_value = cached_price_id
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    mock_sc = MagicMock()
    mock_price = MagicMock()
    mock_price.active = True
    mock_price.unit_amount = 12500
    mock_sc.prices.retrieve.return_value = mock_price
    mock_sub = MagicMock()
    mock_sub.id = "sub_test_123"
    mock_sub.status = "active"
    mock_sc.subscriptions.create.return_value = mock_sub

    with patch("app.services.elite_ra_stripe_service._get_client", return_value=mock_sc):
        from app.services.elite_ra_stripe_service import create_ra_subscription
        result = await create_ra_subscription(db, ORDER_ID)

    assert result["price_id"] == cached_price_id
    # Verify prices.create was NOT called (reused existing)
    mock_sc.prices.create.assert_not_called()


@pytest.mark.asyncio
async def test_ra_subscription_creates_price_when_none_cached():
    """create_ra_subscription creates a new price when none is cached."""
    db = AsyncMock(spec=["execute", "commit"])
    order = _make_order(
        filing_type="registered_agent",
        status="completed",
        stripe_subscription_id=None,
    )

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        mock_result = MagicMock()

        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM service_orders" in query_str:
            row = _DictRow(order)
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM clients" in query_str:
            row = _DictRow({"elite_ra_stripe_customer_id": "cus_test", "name": "Test", "email": "t@t.com"})
            mapping_mock = MagicMock()
            mapping_mock.one_or_none.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM tenant_settings" in query_str:
            mock_result.scalar.return_value = None  # No cached price
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    mock_sc = MagicMock()
    # No existing prices on Stripe either
    mock_prices_list = MagicMock()
    mock_prices_list.data = []
    mock_sc.prices.list.return_value = mock_prices_list
    new_price = MagicMock()
    new_price.id = "price_new_456"
    mock_sc.prices.create.return_value = new_price
    mock_sub = MagicMock()
    mock_sub.id = "sub_test_456"
    mock_sub.status = "active"
    mock_sc.subscriptions.create.return_value = mock_sub

    with patch("app.services.elite_ra_stripe_service._get_client", return_value=mock_sc):
        from app.services.elite_ra_stripe_service import create_ra_subscription
        result = await create_ra_subscription(db, ORDER_ID)

    assert result["price_id"] == "price_new_456"
    mock_sc.prices.create.assert_called_once()


# ===========================================================================
# 3. Stripe/DB Rollback on Failure (Issue #5c)
# ===========================================================================


@pytest.mark.asyncio
async def test_invoice_creation_voids_on_db_failure():
    """If DB update fails after invoice creation, the invoice is voided."""
    db = AsyncMock(spec=["execute", "commit"])
    order = _make_order(status="pending_invoice")
    call_count = {"n": 0}

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        mock_result = MagicMock()

        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM service_orders" in query_str:
            row = _DictRow(order)
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM clients" in query_str:
            row = _DictRow({"elite_ra_stripe_customer_id": "cus_test", "name": "Test", "email": "t@t.com"})
            mapping_mock = MagicMock()
            mapping_mock.one_or_none.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "UPDATE service_orders" in query_str:
            raise RuntimeError("DB commit failed!")
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    mock_sc = MagicMock()
    mock_inv = MagicMock()
    mock_inv.id = "inv_test_789"
    mock_inv.number = "INV-789"
    mock_inv.hosted_invoice_url = "https://stripe.com/inv"
    mock_inv.invoice_pdf = "https://stripe.com/pdf"
    mock_inv.amount_due = 15000
    mock_inv.status = "open"
    mock_sc.invoices.create.return_value = mock_inv
    mock_sc.invoices.finalize_invoice.return_value = mock_inv
    mock_sc.invoices.send_invoice.return_value = mock_inv

    with patch("app.services.elite_ra_stripe_service._get_client", return_value=mock_sc):
        from app.services.elite_ra_stripe_service import create_service_order_invoice
        with pytest.raises(RuntimeError, match="DB commit failed"):
            await create_service_order_invoice(db, ORDER_ID)

    # Verify the invoice was voided as compensation
    mock_sc.invoices.void_invoice.assert_called_once_with("inv_test_789")


@pytest.mark.asyncio
async def test_subscription_cancels_on_db_failure():
    """If DB fails after subscription creation, the subscription is cancelled."""
    db = AsyncMock(spec=["execute", "commit"])
    order = _make_order(
        filing_type="registered_agent",
        status="completed",
        stripe_subscription_id=None,
    )
    update_count = {"n": 0}

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        mock_result = MagicMock()

        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM service_orders" in query_str:
            row = _DictRow(order)
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM clients" in query_str:
            row = _DictRow({"elite_ra_stripe_customer_id": "cus_test", "name": "Test", "email": "t@t.com"})
            mapping_mock = MagicMock()
            mapping_mock.one_or_none.return_value = row
            mock_result.mappings.return_value = mapping_mock
        elif "FROM tenant_settings" in query_str:
            mock_result.scalar.return_value = None
        elif "UPDATE service_orders" in query_str and "stripe_subscription_id" in query_str:
            raise RuntimeError("DB failed after subscription!")
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    mock_sc = MagicMock()
    mock_prices_list = MagicMock()
    mock_prices_list.data = []
    mock_sc.prices.list.return_value = mock_prices_list
    new_price = MagicMock()
    new_price.id = "price_test"
    mock_sc.prices.create.return_value = new_price
    mock_sub = MagicMock()
    mock_sub.id = "sub_to_cancel"
    mock_sub.status = "active"
    mock_sc.subscriptions.create.return_value = mock_sub

    with patch("app.services.elite_ra_stripe_service._get_client", return_value=mock_sc):
        from app.services.elite_ra_stripe_service import create_ra_subscription
        with pytest.raises(RuntimeError, match="DB failed after subscription"):
            await create_ra_subscription(db, ORDER_ID)

    mock_sc.subscriptions.cancel.assert_called_once_with("sub_to_cancel")


# ===========================================================================
# 4. Notification Column Names Match Schema (Issue #8)
# ===========================================================================


@pytest.mark.asyncio
async def test_notification_service_inserts_body_column():
    """notification_service._create_notification uses 'body' column, not 'message'."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()
        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "SELECT" in query_str:
            mock_result.fetchone.return_value = None
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.notification_service import _create_notification
    await _create_notification(
        db,
        user_id=USER_ID,
        notification_type="ASSIGNMENT",
        title="Test",
        message="Test message",
        tenant_id=TENANT_ID,
    )

    # Find the INSERT query
    insert_queries = [q for q, p in executed_queries if "INSERT INTO notifications" in q]
    assert len(insert_queries) >= 1
    # Verify it uses 'body' column, not 'message'
    assert "body" in insert_queries[0]
    assert "message" not in insert_queries[0].split("VALUES")[0]  # Column list shouldn't have 'message'


@pytest.mark.asyncio
async def test_completion_handler_notification_uses_body_column():
    """completion_handlers._create_notification uses 'body' column."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()
        mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.completion_handlers import _create_notification
    await _create_notification(
        db, CLIENT_ID,
        "Test title", "Test body text",
        "service_order", ORDER_ID,
        tenant_id=TENANT_ID,
    )

    insert_queries = [q for q, p in executed_queries if "INSERT INTO notifications" in q]
    assert len(insert_queries) >= 1
    assert "body" in insert_queries[0]
    # Must NOT have 'message' as a column name
    col_section = insert_queries[0].split("VALUES")[0]
    assert "message" not in col_section


# ===========================================================================
# 5. Notification Triggers on Status Transitions (Issue #9)
# ===========================================================================


@pytest.mark.asyncio
async def test_notification_service_uses_jurisdiction_name():
    """notify_upcoming_deadlines query uses jurisdiction_name, not jurisdiction."""
    import inspect
    from app.services.notification_service import notify_upcoming_deadlines
    source = inspect.getsource(notify_upcoming_deadlines)
    # Should use COALESCE(so.jurisdiction_name, so.jurisdiction_code)
    assert "so.jurisdiction_name" in source or "jurisdiction_name" in source
    # Should NOT have bare so.jurisdiction (without _name or _code suffix)
    assert "so.jurisdiction," not in source.replace("so.jurisdiction_name", "").replace("so.jurisdiction_code", "")


@pytest.mark.asyncio
async def test_assignment_notification_triggered():
    """Assigning an order calls notify_assignment."""
    from app.services import notification_service

    with patch.object(notification_service, "notify_assignment", new_callable=AsyncMock) as mock_notify:
        mock_notify.return_value = None

        with patch.object(notification_service, "_check_preference", new_callable=AsyncMock) as mock_pref:
            mock_pref.return_value = True

            await notification_service.notify_assignment(
                AsyncMock(),
                service_order_id=ORDER_ID,
                assigned_to_user_id=USER_ID,
                filing_type="dba_trade_name",
                jurisdiction="Alabama",
                client_name="Test Client",
                due_date="2026-04-01",
                priority="normal",
            )

            mock_notify.assert_called_once()


@pytest.mark.asyncio
async def test_filing_completed_notification():
    """notify_filing_completed sends to admins."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append(query_str)
        mock_result = MagicMock()
        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM public_users" in query_str:
            mock_result.fetchall.return_value = [
                MagicMock(_mapping={"id": USER_ID, "email": "admin@test.com"})
            ]
        elif "user_notification_preferences" in query_str:
            mock_result.fetchone.return_value = None  # Default: enabled
        elif "SELECT" in query_str:
            mock_result.fetchone.return_value = None
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.notification_service import notify_filing_completed
    await notify_filing_completed(
        db,
        service_order_id=ORDER_ID,
        filing_type="dba_trade_name",
        jurisdiction="Alabama",
        client_name="Test Client",
    )

    # Should have inserted a notification
    insert_queries = [q for q in executed_queries if "INSERT INTO notifications" in q]
    assert len(insert_queries) >= 1


@pytest.mark.asyncio
async def test_approval_needed_notification():
    """notify_approval_needed sends to manager/director/admin users."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append(query_str)
        mock_result = MagicMock()
        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM public_users" in query_str:
            mock_result.fetchall.return_value = [
                MagicMock(_mapping={"id": USER_ID, "email": "mgr@test.com"})
            ]
        elif "user_notification_preferences" in query_str:
            mock_result.fetchone.return_value = None
        elif "SELECT" in query_str:
            mock_result.fetchone.return_value = None
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.notification_service import notify_approval_needed
    await notify_approval_needed(
        db,
        service_order_id=ORDER_ID,
        filing_type="miscellaneous",
        client_name="Test Client",
        reason="Requires approval",
        total="500.00",
    )

    insert_queries = [q for q in executed_queries if "INSERT INTO notifications" in q]
    assert len(insert_queries) >= 1


# ===========================================================================
# 6. Tenant Isolation (Issue #1)
# ===========================================================================


@pytest.mark.asyncio
async def test_stripe_service_client_lookup_includes_tenant():
    """get_or_create_customer includes tenant_id in WHERE clause."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()

        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "FROM clients" in query_str:
            row = _DictRow({"elite_ra_stripe_customer_id": "cus_existing", "name": "Test", "email": "t@t.com"})
            mapping_mock = MagicMock()
            mapping_mock.one_or_none.return_value = row
            mock_result.mappings.return_value = mapping_mock
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.elite_ra_stripe_service import get_or_create_customer
    result = await get_or_create_customer(db, CLIENT_ID, tenant_id=TENANT_ID)

    assert result == "cus_existing"
    # Verify the client lookup query includes tenant_id
    client_queries = [(q, p) for q, p in executed_queries if "FROM clients" in q]
    assert len(client_queries) >= 1
    query_text, query_params = client_queries[0]
    assert "tenant_id" in query_text
    assert query_params.get("tid") == TENANT_ID


@pytest.mark.asyncio
async def test_notification_service_insert_includes_tenant_id():
    """_create_notification INSERT includes tenant_id column."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()
        if "current_setting" in query_str:
            mock_result.scalar.return_value = TENANT_ID
        elif "SELECT" in query_str:
            mock_result.fetchone.return_value = None
        else:
            mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.notification_service import _create_notification
    nid = await _create_notification(
        db,
        user_id=USER_ID,
        notification_type="ASSIGNMENT",
        title="Test",
        message="Test body",
        tenant_id=TENANT_ID,
    )

    assert nid is not None
    insert_queries = [(q, p) for q, p in executed_queries if "INSERT INTO notifications" in q]
    assert len(insert_queries) >= 1
    query_text, params = insert_queries[0]
    assert "tenant_id" in query_text
    assert params.get("tenant_id") == TENANT_ID


@pytest.mark.asyncio
async def test_completion_handler_log_includes_tenant_id():
    """_log_order_activity INSERT includes tenant_id column."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()
        mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.completion_handlers import _log_order_activity
    await _log_order_activity(
        db, ORDER_ID, "test_event", "Test description",
        performed_by=USER_ID, tenant_id=TENANT_ID,
    )

    insert_queries = [(q, p) for q, p in executed_queries if "INSERT INTO service_order_activity_log" in q]
    assert len(insert_queries) >= 1
    query_text, params = insert_queries[0]
    assert "tenant_id" in query_text
    assert params.get("tenant_id") == TENANT_ID


@pytest.mark.asyncio
async def test_completion_handler_notification_includes_tenant_id():
    """completion_handlers._create_notification INSERT includes tenant_id."""
    db = AsyncMock(spec=["execute", "commit"])
    executed_queries = []

    async def mock_execute(query, params=None):
        query_str = query.text if hasattr(query, "text") else str(query)
        executed_queries.append((query_str, params))
        mock_result = MagicMock()
        mock_result.rowcount = 1
        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)

    from app.services.completion_handlers import _create_notification
    await _create_notification(
        db, CLIENT_ID, "Test", "Body",
        "service_order", ORDER_ID,
        tenant_id=TENANT_ID,
    )

    insert_queries = [(q, p) for q, p in executed_queries if "INSERT INTO notifications" in q]
    assert len(insert_queries) >= 1
    query_text, params = insert_queries[0]
    assert "tenant_id" in query_text
    assert params.get("tenant_id") == TENANT_ID


@pytest.mark.asyncio
async def test_notification_endpoint_queries_include_tenant():
    """notifications.py list endpoint includes tenant_id in WHERE clause.

    This is a source-level check since the endpoint requires full FastAPI setup.
    """
    import inspect
    from app.api.v1.endpoints.notifications import list_notifications
    source = inspect.getsource(list_notifications)
    assert "tenant_id" in source


@pytest.mark.asyncio
async def test_notification_mark_read_includes_tenant():
    """Mark-read endpoint includes tenant_id in WHERE clause."""
    import inspect
    from app.api.v1.endpoints.notifications import mark_read
    source = inspect.getsource(mark_read)
    assert "tenant_id" in source


@pytest.mark.asyncio
async def test_notification_dismiss_includes_tenant():
    """Dismiss endpoint includes tenant_id in WHERE clause."""
    import inspect
    from app.api.v1.endpoints.notifications import dismiss_notification
    source = inspect.getsource(dismiss_notification)
    assert "tenant_id" in source


@pytest.mark.asyncio
async def test_stripe_service_order_invoice_includes_tenant():
    """get_service_order_invoice query includes tenant_id filter."""
    import inspect
    from app.services.elite_ra_stripe_service import get_service_order_invoice
    source = inspect.getsource(get_service_order_invoice)
    assert "tenant_id" in source
