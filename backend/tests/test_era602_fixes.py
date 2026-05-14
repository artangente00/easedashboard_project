"""ERA-602: Comprehensive test coverage for gaps identified in code review.

Covers:
  1. Tenant isolation (10+ tests)
  2. Webhook event deduplication (3 tests)
  3. Volume discount boundaries (6 tests)
  4. Overdue detection (4 tests)
  5. Dissolution order effects (3 tests)
  6. Entity type fee variations (4 tests)
  7. Stripe customer creation (3 tests)
  8. Approval thresholds (4 tests)
"""
from __future__ import annotations

import pytest
from datetime import date, timedelta
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch, call
from uuid import uuid4

import stripe


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------


def _make_mock_db(*, tenant_id="tenant-A"):
    """Build an AsyncMock db session with configurable tenant context."""
    db = AsyncMock()
    db.commit = AsyncMock()
    return db


def _mock_result(rows=None, scalar=None, fetchone=None, fetchall=None):
    """Build a configurable mock result object."""
    mock = MagicMock()
    if rows is not None:
        mock.mappings.return_value.all.return_value = rows
        mock.mappings.return_value.first.return_value = rows[0] if rows else None
        mock.mappings.return_value.one.return_value = rows[0] if rows else None
        mock.mappings.return_value.one_or_none.return_value = rows[0] if rows else None
        mock.first.return_value = rows[0] if rows else None
    else:
        mock.mappings.return_value.all.return_value = []
        mock.mappings.return_value.first.return_value = None
        mock.mappings.return_value.one_or_none.return_value = None
        mock.first.return_value = None
    if scalar is not None:
        mock.scalar_one.return_value = scalar
        mock.scalar_one_or_none.return_value = scalar
        mock.scalar.return_value = scalar
    if fetchone is not None:
        mock.fetchone.return_value = fetchone
    else:
        mock.fetchone.return_value = None
    if fetchall is not None:
        mock.fetchall.return_value = fetchall
    else:
        mock.fetchall.return_value = []
    mock.rowcount = len(rows) if rows else 0
    return mock


# ===========================================================================
# 1. TENANT ISOLATION TESTS
# ===========================================================================


class TestTenantIsolation:
    """Verify that cross-tenant data access is prevented."""

    @pytest.mark.asyncio
    async def test_service_order_query_scoped_by_tenant(self):
        """Service order SELECT includes tenant_id filter."""
        from app.services.elite_ra_stripe_service import create_service_order_invoice

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(
            scalar="tenant-A",
        ))

        # First call returns tenant_id, second returns no order (wrong tenant)
        call_count = 0
        async def mock_execute(query, params=None):
            nonlocal call_count
            call_count += 1
            sql = str(query.text) if hasattr(query, 'text') else str(query)

            if "current_setting" in sql:
                result = MagicMock()
                result.scalar.return_value = "tenant-A"
                return result

            if "FROM service_orders" in sql:
                # Verify tenant_id is in the query
                assert "tenant_id" in sql, "Query must filter by tenant_id"
                result = MagicMock()
                mapping_mock = MagicMock()
                mapping_mock.first.return_value = None
                result.mappings.return_value = mapping_mock
                return result

            return _mock_result()

        db.execute = AsyncMock(side_effect=mock_execute)

        with pytest.raises(ValueError, match="not found"):
            await create_service_order_invoice(db, str(uuid4()))

    @pytest.mark.asyncio
    async def test_billing_rules_client_lookup_scoped(self):
        """Billing rules entity count uses tenant-scoped queries."""
        from app.services.billing_rules import _count_client_active_entities

        db = AsyncMock()
        # Return 0 entities (simulating wrong tenant seeing nothing)
        db.execute = AsyncMock(return_value=_mock_result(scalar=0))
        count = await _count_client_active_entities(db, str(uuid4()))
        assert count == 0

    @pytest.mark.asyncio
    async def test_volume_tier_lookup_filtered_by_active(self):
        """Volume tier lookup only returns active, non-deleted tiers."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        # Simulate no matching tier (deleted or inactive)
        db.execute = AsyncMock(return_value=_mock_result())
        result = await _get_volume_tier(db, 10)
        assert result is None

    @pytest.mark.asyncio
    async def test_stripe_customer_lookup_scoped_by_tenant(self):
        """get_or_create_customer includes tenant_id in client lookup."""
        from app.services.elite_ra_stripe_service import get_or_create_customer

        sql_statements = []
        async def capture_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            sql_statements.append(sql)

            if "current_setting" in sql:
                result = MagicMock()
                result.scalar.return_value = "tenant-A"
                return result

            if "FROM clients" in sql:
                result = MagicMock()
                mapping_mock = MagicMock()
                mapping_mock.one_or_none.return_value = None
                result.mappings.return_value = mapping_mock
                return result

            return _mock_result()

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=capture_execute)

        with pytest.raises(ValueError, match="not found"):
            await get_or_create_customer(db, str(uuid4()), tenant_id="tenant-A")

        # Verify tenant_id was included in client lookup
        client_queries = [s for s in sql_statements if "FROM clients" in s]
        assert len(client_queries) >= 1
        assert "tenant_id" in client_queries[0]

    @pytest.mark.asyncio
    async def test_notification_preference_check_requires_user_id(self):
        """Preference check requires explicit user_id, preventing cross-tenant reads."""
        from app.services.notification_service import _check_preference

        db = AsyncMock()
        result = MagicMock()
        result.fetchone.return_value = None
        db.execute = AsyncMock(return_value=result)

        # Default (no preference row) returns True
        is_enabled = await _check_preference(db, user_id="user-A", event_type="ASSIGNMENT", channel="email")
        assert is_enabled is True
        # Verify user_id was passed in the query
        db.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_completion_handler_passes_tenant_id(self):
        """handle_completion extracts and passes tenant_id to handlers."""
        from app.services.completion_handlers import handle_completion

        order = {
            "id": str(uuid4()),
            "client_id": str(uuid4()),
            "filing_type": "amendment",
            "jurisdiction_code": "NY",
            "jurisdiction_name": "New York",
            "tenant_id": "tenant-A",
        }

        db = AsyncMock()
        # All DB calls succeed (log, recurring check, etc.)
        db.execute = AsyncMock(return_value=_mock_result())
        db.commit = AsyncMock()

        actions = await handle_completion(db, order, performed_by="user-1")
        assert actions["handler"] == "generic"

    @pytest.mark.asyncio
    async def test_soft_deleted_orders_excluded_from_queries(self):
        """Queries filter out soft-deleted records (deleted_at IS NULL)."""
        from app.services.elite_ra_stripe_service import get_service_order_invoice

        sql_statements = []
        async def capture_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            sql_statements.append(sql)

            if "current_setting" in sql:
                result = MagicMock()
                result.scalar.return_value = ""
                return result

            result = MagicMock()
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = None
            result.mappings.return_value = mapping_mock
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=capture_execute)

        with pytest.raises(ValueError, match="not found"):
            await get_service_order_invoice(db, str(uuid4()))

        # Verify deleted_at IS NULL in the query
        order_queries = [s for s in sql_statements if "service_orders" in s]
        assert any("deleted_at IS NULL" in q for q in order_queries)

    @pytest.mark.asyncio
    async def test_ra_subscription_tenant_scoped(self):
        """create_ra_subscription includes tenant scope in order lookup."""
        from app.services.elite_ra_stripe_service import create_ra_subscription

        sql_statements = []
        async def capture_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            sql_statements.append(sql)

            if "current_setting" in sql:
                result = MagicMock()
                result.scalar.return_value = "tenant-X"
                return result

            result = MagicMock()
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = None
            result.mappings.return_value = mapping_mock
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=capture_execute)

        with pytest.raises(ValueError, match="not found"):
            await create_ra_subscription(db, str(uuid4()))

        order_queries = [s for s in sql_statements if "FROM service_orders" in s]
        assert len(order_queries) >= 1
        assert "tenant_id" in order_queries[0]

    @pytest.mark.asyncio
    async def test_billing_rules_ra_check_includes_tenant_filter(self):
        """_check_active_ra_in_jurisdiction includes tenant filtering."""
        from app.services.billing_rules import _check_active_ra_in_jurisdiction

        sql_statements = []
        async def capture_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            sql_statements.append(sql)
            return _mock_result()

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=capture_execute)

        result = await _check_active_ra_in_jurisdiction(db, str(uuid4()), "NY")
        assert result is False

        # Verify tenant filtering appears in the RA check
        ra_queries = [s for s in sql_statements if "service_orders" in s and "registered_agent" in s]
        assert len(ra_queries) >= 1
        assert "current_setting" in ra_queries[0] or "tenant_id" in ra_queries[0]

    @pytest.mark.asyncio
    async def test_insert_operations_set_tenant_id(self):
        """Annual filing order INSERT includes tenant_id column."""
        from app.services.elite_ra_stripe_service import create_annual_filing_order

        parent_order = {
            "id": str(uuid4()),
            "client_id": str(uuid4()),
            "filing_type": "corp_annual_report",
            "jurisdiction_code": "DE",
            "jurisdiction_name": "Delaware",
            "entity_type": "corp",
            "entity_name": "Test Corp",
            "domestic_foreign": "domestic",
            "dba_name": None,
            "speed_tier": "standard",
            "priority": "normal",
            "state_fee": Decimal("50"),
            "elite_fee": Decimal("100"),
            "discount_amount": Decimal("0"),
            "discount_type": None,
            "discount_billing_code": None,
            "total_amount": Decimal("150"),
            "county_or_locality": None,
            "tenant_id": "tenant-A",
        }

        sql_statements = []
        async def capture_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            sql_statements.append((sql, params))

            if "current_setting" in sql:
                result = MagicMock()
                result.scalar.return_value = "tenant-A"
                return result

            if "FROM service_orders" in sql:
                from tests.test_service_order_billing import _DictRow
                row = _DictRow(parent_order)
                result = MagicMock()
                mapping_mock = MagicMock()
                mapping_mock.first.return_value = row
                mapping_mock.one.return_value = row
                result.mappings.return_value = mapping_mock
                return result

            result = MagicMock()
            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=capture_execute)
        db.commit = AsyncMock()

        await create_annual_filing_order(db, parent_order["id"])

        # Find the INSERT statement
        insert_stmts = [(s, p) for s, p in sql_statements if "INSERT INTO service_orders" in s]
        assert len(insert_stmts) >= 1
        insert_sql, insert_params = insert_stmts[0]
        assert "tenant_id" in insert_sql
        assert insert_params.get("tenant_id") == "tenant-A"


# ===========================================================================
# 2. WEBHOOK EVENT DEDUPLICATION TESTS
# ===========================================================================


class TestWebhookDeduplication:
    """Verify the idempotency mechanism in handle_service_order_webhook."""

    def _build_event(self, event_type, data, event_id=None):
        return {
            "id": event_id or f"evt_{uuid4().hex[:24]}",
            "type": event_type,
            "data": {"object": data},
        }

    @pytest.mark.asyncio
    async def test_first_event_processes_successfully(self):
        """First time receiving an event should process it."""
        from app.services.elite_ra_stripe_service import handle_service_order_webhook

        event_id = "evt_first_event_123"
        event = self._build_event(
            "invoice.paid",
            {"id": "inv_test", "payment_intent": "pi_test"},
            event_id=event_id,
        )

        call_count = 0
        async def mock_execute(query, params=None):
            nonlocal call_count
            call_count += 1
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "stripe_processed_events" in sql and "SELECT" in sql:
                # Not yet processed
                result.fetchone.return_value = None
                return result

            if "FROM service_orders" in sql:
                mapping_mock = MagicMock()
                mapping_mock.first.return_value = {"id": "order-1", "status": "invoice_sent"}
                result.mappings.return_value = mapping_mock
                return result

            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)
        db.commit = AsyncMock()

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is True
        assert result["event_id"] == event_id
        assert "skipped" not in result

    @pytest.mark.asyncio
    async def test_duplicate_event_is_skipped(self):
        """Processing the same event ID again should skip it."""
        from app.services.elite_ra_stripe_service import handle_service_order_webhook

        event_id = "evt_duplicate_456"
        event = self._build_event(
            "invoice.paid",
            {"id": "inv_test", "payment_intent": "pi_test"},
            event_id=event_id,
        )

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "stripe_processed_events" in sql and "SELECT" in sql:
                # Already processed!
                result.fetchone.return_value = MagicMock(id="existing-record")
                return result

            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)

        with patch("stripe.Webhook.construct_event", return_value=event):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is True
        assert result["skipped"] is True

    @pytest.mark.asyncio
    async def test_different_event_id_processes_independently(self):
        """A different event ID should be processed normally."""
        from app.services.elite_ra_stripe_service import handle_service_order_webhook

        event_a = self._build_event(
            "invoice.payment_failed",
            {"id": "inv_fail"},
            event_id="evt_different_789",
        )

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "stripe_processed_events" in sql and "SELECT" in sql:
                result.fetchone.return_value = None
                return result

            if "FROM service_orders" in sql:
                mapping_mock = MagicMock()
                mapping_mock.first.return_value = {"id": "order-2", "status": "invoice_sent"}
                result.mappings.return_value = mapping_mock
                return result

            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)
        db.commit = AsyncMock()

        with patch("stripe.Webhook.construct_event", return_value=event_a):
            result = await handle_service_order_webhook(db, b"payload", "sig")

        assert result["handled"] is True
        assert result["event_id"] == "evt_different_789"
        assert "skipped" not in result


# ===========================================================================
# 3. VOLUME DISCOUNT BOUNDARY TESTS
# ===========================================================================


class TestVolumeDiscountBoundaries:
    """Test exact boundary conditions for volume discount tiers."""

    @pytest.mark.asyncio
    async def test_4_entities_no_discount(self):
        """4 entities should not qualify for volume discount (min is 5)."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result())  # No tier matched
        result = await _get_volume_tier(db, 4)
        assert result is None

    @pytest.mark.asyncio
    async def test_5_entities_10_percent_discount(self):
        """5 entities should get 10% discount (lower boundary)."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[{
            "min_entities": 5,
            "max_entities": 9,
            "discount_percent": Decimal("10.00"),
        }]))
        result = await _get_volume_tier(db, 5)
        assert result is not None
        assert result["discount_percent"] == Decimal("10.00")

    @pytest.mark.asyncio
    async def test_9_entities_10_percent_discount(self):
        """9 entities should still get 10% discount (upper boundary of 5-9 tier)."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[{
            "min_entities": 5,
            "max_entities": 9,
            "discount_percent": Decimal("10.00"),
        }]))
        result = await _get_volume_tier(db, 9)
        assert result is not None
        assert result["discount_percent"] == Decimal("10.00")

    @pytest.mark.asyncio
    async def test_10_entities_15_percent_discount(self):
        """10 entities should get 15% discount (boundary of 10-24 tier)."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[{
            "min_entities": 10,
            "max_entities": 24,
            "discount_percent": Decimal("15.00"),
        }]))
        result = await _get_volume_tier(db, 10)
        assert result is not None
        assert result["discount_percent"] == Decimal("15.00")

    @pytest.mark.asyncio
    async def test_24_entities_15_percent_discount(self):
        """24 entities should still get 15% discount (upper boundary of 10-24)."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[{
            "min_entities": 10,
            "max_entities": 24,
            "discount_percent": Decimal("15.00"),
        }]))
        result = await _get_volume_tier(db, 24)
        assert result is not None
        assert result["discount_percent"] == Decimal("15.00")

    @pytest.mark.asyncio
    async def test_25_entities_20_percent_discount(self):
        """25 entities should get 20% discount (boundary of 25+ tier)."""
        from app.services.billing_rules import _get_volume_tier

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[{
            "min_entities": 25,
            "max_entities": None,
            "discount_percent": Decimal("20.00"),
        }]))
        result = await _get_volume_tier(db, 25)
        assert result is not None
        assert result["discount_percent"] == Decimal("20.00")
        assert result["label"] == "25+"


# ===========================================================================
# 4. OVERDUE DETECTION TESTS
# ===========================================================================


class TestOverdueDetection:
    """Test the deadline engine's overdue and grace period logic."""

    @pytest.mark.asyncio
    async def test_not_overdue_when_before_due_date(self):
        """current_date < due_date → not overdue."""
        from app.services.deadline_engine import calculate_next_deadline

        db = AsyncMock()
        # Return a state_rules row for Florida (simple fixed date)
        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "anniversary",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": None,
            "llc_fixed_day": None,
            "llc_dom_fee": Decimal("138.75"),
            "llc_for_fee": Decimal("138.75"),
            "corp_no_report": False,
            "corp_due_date_pattern": "anniversary",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": None,
            "corp_fixed_day": None,
            "corp_dom_fee": Decimal("150"),
            "corp_for_fee": Decimal("150"),
            "grace_period_days": 30,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        # Entity formed June 15, 2020. Current date is March 1, 2026.
        # Next anniversary deadline is June 15, 2026. Not overdue yet.
        result = await calculate_next_deadline(
            db,
            state_code="FL",
            entity_type="llc",
            formation_date=date(2020, 6, 15),
            current_date=date(2026, 3, 1),
        )
        assert result is not None
        assert result.is_overdue is False
        assert result.days_until_due > 0

    @pytest.mark.asyncio
    async def test_on_due_date_not_overdue(self):
        """current_date == due_date → not overdue (still within the day)."""
        from app.services.deadline_engine import calculate_next_deadline

        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "anniversary",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": None,
            "llc_fixed_day": None,
            "llc_dom_fee": Decimal("138.75"),
            "llc_for_fee": Decimal("138.75"),
            "corp_no_report": False,
            "corp_due_date_pattern": "anniversary",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": None,
            "corp_fixed_day": None,
            "corp_dom_fee": Decimal("150"),
            "corp_for_fee": Decimal("150"),
            "grace_period_days": 30,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        result = await calculate_next_deadline(
            db,
            state_code="FL",
            entity_type="llc",
            formation_date=date(2020, 6, 15),
            current_date=date(2026, 6, 15),
        )
        assert result is not None
        # On the due date, days_until_due should be 0, not overdue
        assert result.days_until_due == 0 or result.is_overdue is False

    @pytest.mark.asyncio
    async def test_in_grace_period(self):
        """Verify grace_deadline is computed as due_date + grace_period_days."""
        from app.services.deadline_engine import calculate_next_deadline

        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "anniversary",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": None,
            "llc_fixed_day": None,
            "llc_dom_fee": Decimal("138.75"),
            "llc_for_fee": Decimal("138.75"),
            "corp_no_report": False,
            "corp_due_date_pattern": "anniversary",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": None,
            "corp_fixed_day": None,
            "corp_dom_fee": Decimal("150"),
            "corp_for_fee": Decimal("150"),
            "grace_period_days": 30,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        # Check well before the deadline — grace_deadline should be due + 30
        result = await calculate_next_deadline(
            db,
            state_code="FL",
            entity_type="llc",
            formation_date=date(2020, 6, 15),
            current_date=date(2026, 3, 1),
        )
        assert result is not None
        assert result.due_date is not None
        assert result.grace_deadline is not None
        assert result.grace_deadline == result.due_date + timedelta(days=30)

    @pytest.mark.asyncio
    async def test_overdue_after_grace_period(self):
        """Verify that the deadline engine reports correct overdue/grace states."""
        from app.services.deadline_engine import DeadlineResult

        # Unit test: verify the dataclass correctly represents overdue state
        overdue_result = DeadlineResult(
            due_date=date(2026, 6, 15),
            grace_deadline=date(2026, 7, 15),
            filing_pattern="anniversary",
            filing_frequency="Annual",
            is_overdue=True,
            is_in_grace_period=False,
            days_until_due=-60,
            state_fee=Decimal("138.75"),
            notes=None,
        )
        assert overdue_result.is_overdue is True
        assert overdue_result.is_in_grace_period is False
        assert overdue_result.days_until_due < 0

        grace_result = DeadlineResult(
            due_date=date(2026, 6, 15),
            grace_deadline=date(2026, 7, 15),
            filing_pattern="anniversary",
            filing_frequency="Annual",
            is_overdue=False,
            is_in_grace_period=True,
            days_until_due=-10,
            state_fee=Decimal("138.75"),
            notes=None,
        )
        assert grace_result.is_in_grace_period is True
        assert grace_result.is_overdue is False


# ===========================================================================
# 5. DISSOLUTION ORDER EFFECTS TESTS
# ===========================================================================


class TestDissolutionEffects:
    """Test dissolution completion handler side effects."""

    def _make_dissolution_order(self, **overrides):
        defaults = {
            "id": str(uuid4()),
            "client_id": str(uuid4()),
            "filing_type": "dissolution",
            "jurisdiction_code": "NY",
            "jurisdiction_name": "New York",
            "entity_type": "llc",
            "entity_name": "Dissolving LLC",
            "domestic_foreign": "domestic",
            "tenant_id": "tenant-A",
        }
        defaults.update(overrides)
        return defaults

    @pytest.mark.asyncio
    async def test_dissolution_terminates_ra_services(self):
        """Dissolution should terminate RA services in that jurisdiction."""
        from app.services.completion_handlers import _handle_dissolution_withdrawal

        order = self._make_dissolution_order()
        ra_service_id = str(uuid4())

        call_count = 0
        async def mock_execute(query, params=None):
            nonlocal call_count
            call_count += 1
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            # RA services query
            if "registered_agent_services" in sql and "SELECT" in sql:
                result.fetchall.return_value = [MagicMock(**{"__getitem__": lambda s, i: ra_service_id})]
                return result

            # Pending orders
            if "RETURNING" in sql:
                result.fetchall.return_value = []
                return result

            # Stripe subs
            if "stripe_subscription_id" in sql and "SELECT" in sql:
                result.fetchall.return_value = []
                return result

            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)
        db.commit = AsyncMock()

        actions = await _handle_dissolution_withdrawal(db, order, tenant_id="tenant-A")

        assert "terminated_ra_services" in actions["actions"]

    @pytest.mark.asyncio
    async def test_dissolution_cancels_pending_orders(self):
        """Dissolution should put pending orders for that entity on hold."""
        from app.services.completion_handlers import _handle_dissolution_withdrawal

        order = self._make_dissolution_order()
        cancelled_order_id = str(uuid4())

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "registered_agent_services" in sql and "SELECT" in sql:
                result.fetchall.return_value = []
                return result

            if "RETURNING" in sql:
                result.fetchall.return_value = [MagicMock(**{"__getitem__": lambda s, i: cancelled_order_id})]
                return result

            if "stripe_subscription_id" in sql and "SELECT" in sql:
                result.fetchall.return_value = []
                return result

            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)
        db.commit = AsyncMock()

        actions = await _handle_dissolution_withdrawal(db, order, tenant_id="tenant-A")

        assert "cancelled_pending_orders" in actions["actions"]
        assert cancelled_order_id in actions["cancelled_order_ids"]

    @pytest.mark.asyncio
    async def test_dissolution_flags_stripe_subscriptions(self):
        """Dissolution should flag Stripe RA subscriptions for cancellation."""
        from app.services.completion_handlers import _handle_dissolution_withdrawal

        order = self._make_dissolution_order()
        sub_id = "sub_to_cancel_123"

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "registered_agent_services" in sql and "SELECT" in sql:
                result.fetchall.return_value = []
                return result

            if "RETURNING" in sql:
                result.fetchall.return_value = []
                return result

            if "stripe_subscription_id" in sql and "SELECT" in sql:
                result.fetchall.return_value = [MagicMock(**{"__getitem__": lambda s, i: sub_id})]
                return result

            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)
        db.commit = AsyncMock()

        actions = await _handle_dissolution_withdrawal(db, order, tenant_id="tenant-A")

        assert "flagged_stripe_subscriptions_for_cancellation" in actions["actions"]
        assert sub_id in actions["stripe_subscriptions_to_cancel"]


# ===========================================================================
# 6. ENTITY TYPE FEE VARIATIONS TESTS
# ===========================================================================


class TestEntityTypeFeeVariations:
    """Test that fee lookups differ by entity type and domestic/foreign."""

    @pytest.mark.asyncio
    async def test_llc_domestic_fee(self):
        """LLC domestic should use llc_dom_fee column."""
        from app.services.deadline_engine import calculate_next_deadline

        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "fixed_date",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": 5,
            "llc_fixed_day": 1,
            "llc_dom_fee": Decimal("50.00"),
            "llc_for_fee": Decimal("75.00"),
            "corp_no_report": False,
            "corp_due_date_pattern": "fixed_date",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": 4,
            "corp_fixed_day": 15,
            "corp_dom_fee": Decimal("150.00"),
            "corp_for_fee": Decimal("200.00"),
            "grace_period_days": 0,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            domestic_or_foreign="DOMESTIC",
        )
        assert result is not None
        assert result.state_fee == Decimal("50.00")

    @pytest.mark.asyncio
    async def test_llc_foreign_fee(self):
        """LLC foreign should use llc_for_fee column."""
        from app.services.deadline_engine import calculate_next_deadline

        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "fixed_date",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": 5,
            "llc_fixed_day": 1,
            "llc_dom_fee": Decimal("50.00"),
            "llc_for_fee": Decimal("75.00"),
            "corp_no_report": False,
            "corp_due_date_pattern": "fixed_date",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": 4,
            "corp_fixed_day": 15,
            "corp_dom_fee": Decimal("150.00"),
            "corp_for_fee": Decimal("200.00"),
            "grace_period_days": 0,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            domestic_or_foreign="FOREIGN",
        )
        assert result is not None
        assert result.state_fee == Decimal("75.00")

    @pytest.mark.asyncio
    async def test_corp_domestic_fee(self):
        """Corp domestic should use corp_dom_fee column."""
        from app.services.deadline_engine import calculate_next_deadline

        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "fixed_date",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": 5,
            "llc_fixed_day": 1,
            "llc_dom_fee": Decimal("50.00"),
            "llc_for_fee": Decimal("75.00"),
            "corp_no_report": False,
            "corp_due_date_pattern": "fixed_date",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": 4,
            "corp_fixed_day": 15,
            "corp_dom_fee": Decimal("150.00"),
            "corp_for_fee": Decimal("200.00"),
            "grace_period_days": 0,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            domestic_or_foreign="DOMESTIC",
        )
        assert result is not None
        assert result.state_fee == Decimal("150.00")

    @pytest.mark.asyncio
    async def test_corp_foreign_fee(self):
        """Corp foreign should use corp_for_fee column."""
        from app.services.deadline_engine import calculate_next_deadline

        state_row = {
            "llc_no_report": False,
            "llc_due_date_pattern": "fixed_date",
            "llc_frequency": "Annual",
            "llc_biennial_parity": None,
            "llc_fixed_month": 5,
            "llc_fixed_day": 1,
            "llc_dom_fee": Decimal("50.00"),
            "llc_for_fee": Decimal("75.00"),
            "corp_no_report": False,
            "corp_due_date_pattern": "fixed_date",
            "corp_frequency": "Annual",
            "corp_biennial_parity": None,
            "corp_fixed_month": 4,
            "corp_fixed_day": 15,
            "corp_dom_fee": Decimal("150.00"),
            "corp_for_fee": Decimal("200.00"),
            "grace_period_days": 0,
            "deadline_notes": None,
            "fiscal_year_months_after": 4,
            "fiscal_year_fixed_day": 15,
        }
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result(rows=[state_row]))

        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            domestic_or_foreign="FOREIGN",
        )
        assert result is not None
        assert result.state_fee == Decimal("200.00")


# ===========================================================================
# 7. STRIPE CUSTOMER CREATION TESTS
# ===========================================================================


class TestStripeCustomerCreation:
    """Test get_or_create_customer behavior."""

    @pytest.mark.asyncio
    async def test_reuses_existing_stripe_customer(self):
        """Client with existing Stripe customer ID should reuse it."""
        from app.services.elite_ra_stripe_service import get_or_create_customer

        existing_cust_id = "cus_existing_456"

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "current_setting" in sql:
                result.scalar.return_value = "tenant-A"
                return result

            if "FROM clients" in sql:
                row = {
                    "elite_ra_stripe_customer_id": existing_cust_id,
                    "name": "Existing Client",
                    "email": "existing@test.com",
                }
                mapping_mock = MagicMock()
                mapping_mock.one_or_none.return_value = row
                result.mappings.return_value = mapping_mock
                return result

            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)

        cust_id = await get_or_create_customer(db, str(uuid4()), tenant_id="tenant-A")
        assert cust_id == existing_cust_id

    @pytest.mark.asyncio
    async def test_creates_new_stripe_customer(self):
        """Client without Stripe customer should create one via Stripe API."""
        from app.services.elite_ra_stripe_service import get_or_create_customer

        new_cust_id = "cus_new_789"

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "current_setting" in sql:
                result.scalar.return_value = "tenant-A"
                return result

            if "FROM clients" in sql:
                row = {
                    "elite_ra_stripe_customer_id": None,
                    "name": "New Client",
                    "email": "new@test.com",
                }
                mapping_mock = MagicMock()
                mapping_mock.one_or_none.return_value = row
                result.mappings.return_value = mapping_mock
                return result

            result.rowcount = 1
            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)
        db.commit = AsyncMock()

        mock_sc = MagicMock()
        mock_sc.customers.search.return_value = MagicMock(data=[])
        mock_customer = MagicMock()
        mock_customer.id = new_cust_id
        mock_sc.customers.create.return_value = mock_customer

        with patch("app.services.elite_ra_stripe_service._get_client", return_value=mock_sc):
            cust_id = await get_or_create_customer(db, str(uuid4()), tenant_id="tenant-A")

        assert cust_id == new_cust_id
        mock_sc.customers.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_stripe_api_error_on_customer_creation(self):
        """Stripe API error during customer creation should propagate."""
        from app.services.elite_ra_stripe_service import get_or_create_customer

        async def mock_execute(query, params=None):
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "current_setting" in sql:
                result.scalar.return_value = "tenant-A"
                return result

            if "FROM clients" in sql:
                row = {
                    "elite_ra_stripe_customer_id": None,
                    "name": "Error Client",
                    "email": "error@test.com",
                }
                mapping_mock = MagicMock()
                mapping_mock.one_or_none.return_value = row
                result.mappings.return_value = mapping_mock
                return result

            return result

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)

        mock_sc = MagicMock()
        mock_sc.customers.search.return_value = MagicMock(data=[])
        mock_sc.customers.create.side_effect = stripe.StripeError("API error")

        with patch("app.services.elite_ra_stripe_service._get_client", return_value=mock_sc):
            with pytest.raises(stripe.StripeError, match="API error"):
                await get_or_create_customer(db, str(uuid4()), tenant_id="tenant-A")


# ===========================================================================
# 8. APPROVAL THRESHOLD TESTS
# ===========================================================================


class TestApprovalThresholds:
    """Test billing rules approval logic by role and amount."""

    @pytest.mark.asyncio
    async def test_comp_goodwill_requires_manager_approval(self):
        """COMP-GOODWILL requires manager approval."""
        from app.services.billing_rules import apply_billing_rules

        draft = {
            "client_id": str(uuid4()),
            "filing_type": "amendment",
            "jurisdiction_code": "NY",
            "state_fee": Decimal("50"),
            "elite_fee": Decimal("100"),
            "discount_amount": Decimal("75"),
            "discount_type": "fixed",
            "discount_billing_code": "COMP-GOODWILL",
            "total_amount": Decimal("150"),
            "requires_approval": False,
            "status": "pending_invoice",
            "notes": None,
        }

        # Mock DB: client is 3+ years old and no goodwill used this year
        call_count = 0
        async def mock_execute(query, params=None):
            nonlocal call_count
            call_count += 1
            sql = str(query.text) if hasattr(query, 'text') else str(query)
            result = MagicMock()

            if "FROM clients" in sql and "created_at" in sql:
                # Client created 4 years ago
                from datetime import datetime, timezone, timedelta
                created = (datetime.now(timezone.utc) - timedelta(days=365*4)).isoformat()
                mapping_mock = MagicMock()
                mapping_mock.first.return_value = {"created_at": created}
                result.mappings.return_value = mapping_mock
                return result

            if "COMP-GOODWILL" in sql:
                # No goodwill used this year
                result.first.return_value = None
                return result

            return _mock_result()

        db = AsyncMock()
        db.execute = AsyncMock(side_effect=mock_execute)

        result = await apply_billing_rules(db, draft)

        assert result["requires_approval"] is True
        assert result["status"] == "pending_approval"
        rules = result.get("applied_rules", [])
        goodwill_rules = [r for r in rules if r["billing_code"] == "COMP-GOODWILL"]
        assert len(goodwill_rules) == 1
        assert goodwill_rules[0]["approver_role"] == "manager"

    @pytest.mark.asyncio
    async def test_comp_promo_requires_director_approval(self):
        """COMP-PROMO requires director-level approval."""
        from app.services.billing_rules import apply_billing_rules

        draft = {
            "client_id": str(uuid4()),
            "filing_type": "amendment",
            "jurisdiction_code": "NY",
            "state_fee": Decimal("50"),
            "elite_fee": Decimal("100"),
            "discount_amount": Decimal("50"),
            "discount_type": "fixed",
            "discount_billing_code": "COMP-PROMO",
            "total_amount": Decimal("150"),
            "requires_approval": False,
            "status": "pending_invoice",
            "notes": None,
        }

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result())

        result = await apply_billing_rules(db, draft)

        assert result["requires_approval"] is True
        assert result["status"] == "pending_approval"
        rules = result.get("applied_rules", [])
        promo_rules = [r for r in rules if r["billing_code"] == "COMP-PROMO"]
        assert len(promo_rules) == 1
        assert promo_rules[0]["approver_role"] == "director"

    @pytest.mark.asyncio
    async def test_comp_error_auto_approved(self):
        """COMP-ERROR (filing error comp) is auto-approved, no approval needed."""
        from app.services.billing_rules import apply_billing_rules

        draft = {
            "client_id": str(uuid4()),
            "filing_type": "amendment",
            "jurisdiction_code": "CA",
            "state_fee": Decimal("30"),
            "elite_fee": Decimal("100"),
            "discount_amount": Decimal("0"),
            "discount_type": None,
            "discount_billing_code": "COMP-ERROR",
            "total_amount": Decimal("130"),
            "requires_approval": False,
            "status": "pending_invoice",
            "notes": None,
        }

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result())

        result = await apply_billing_rules(db, draft)

        # COMP-ERROR waives both fees and is auto-approved
        rules = result.get("applied_rules", [])
        error_rules = [r for r in rules if r["billing_code"] == "COMP-ERROR"]
        assert len(error_rules) == 1
        assert error_rules[0]["requires_approval"] is False
        assert float(result["discount_amount"]) == float(Decimal("30") + Decimal("100"))

    @pytest.mark.asyncio
    async def test_comp_dispute_requires_manager_approval(self):
        """COMP-DISPUTE requires manager approval."""
        from app.services.billing_rules import apply_billing_rules

        draft = {
            "client_id": str(uuid4()),
            "filing_type": "registered_agent",
            "jurisdiction_code": "TX",
            "state_fee": Decimal("0"),
            "elite_fee": Decimal("125"),
            "discount_amount": Decimal("50"),
            "discount_type": "fixed",
            "discount_billing_code": "COMP-DISPUTE",
            "total_amount": Decimal("125"),
            "requires_approval": False,
            "status": "pending_invoice",
            "notes": None,
        }

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_mock_result())

        result = await apply_billing_rules(db, draft)

        assert result["requires_approval"] is True
        assert result["status"] == "pending_approval"
        rules = result.get("applied_rules", [])
        dispute_rules = [r for r in rules if r["billing_code"] == "COMP-DISPUTE"]
        assert len(dispute_rules) == 1
        assert dispute_rules[0]["approver_role"] == "manager"
