"""ERA-501: Tests for service order completion handlers.

All database calls are mocked. Tests cover:
  - Dispatcher routing to correct handler
  - Handler 1: Registered Agent (create/update RA record, RA annual service)
  - Handler 2: DBA / Trade Name (create DBA record, renewal scheduling)
  - Handler 3: Annual Report (log, next deadline, next-year draft)
  - Handler 4: Change of Agent (update RA record)
  - Handler 5: Foreign Qualification (create RA, recommend service)
  - Handler 6: Dissolution/Withdrawal (cancel RA, cancel orders, notify)
  - Handler 7: Certificate of Good Standing (store cert, log)
  - Handler 8: Generic (log, recurring frequency, reinstatement checks)
  - Edge cases: idempotency, dissolution cancels RA, CoGS stores cert
  - Helper functions: _parse_date, _get_dba_renewal_years
"""
from __future__ import annotations

import json
import pytest
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from app.services.completion_handlers import (
    handle_completion,
    _handle_registered_agent,
    _handle_dba_trade_name,
    _handle_annual_report,
    _handle_change_of_agent,
    _handle_foreign_qualification,
    _handle_dissolution_withdrawal,
    _handle_certificate_of_good_standing,
    _handle_generic,
    _parse_date,
    _get_dba_renewal_years,
    _HANDLER_MAP,
    RA_ANNUAL_FEE,
    RA_PROVIDER,
    BILLING_LEAD_DAYS,
    ANNUAL_REPORT_TYPES,
    DISSOLUTION_TYPES,
    GENERIC_TYPES,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _make_order(**overrides):
    """Build a mock completed service order dict."""
    defaults = {
        "id": str(uuid4()),
        "client_id": str(uuid4()),
        "filing_type": "registered_agent",
        "jurisdiction_code": "FL",
        "jurisdiction_name": "Florida",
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
        "status": "completed",
        "completed_at": datetime.now(timezone.utc).isoformat(),
        "confirmation_number": None,
        "county_or_locality": None,
        "documents": [],
        "stripe_subscription_id": None,
    }
    defaults.update(overrides)
    return defaults


class _DictRow(dict):
    pass


def _mock_db(
    *,
    existing_ra: bool = False,
    existing_ra_service: bool = False,
    existing_dba: bool = False,
    formation_date: date | None = None,
    dba_sos_row: dict | None = None,
    overdue_orders: list | None = None,
    ra_subs: list | None = None,
    sos_frequency: str | None = None,
):
    """Create a mock async db that responds to various SELECT patterns."""
    db = AsyncMock(spec=["execute", "commit"])

    async def mock_execute(query, params=None):
        mock_result = MagicMock()
        q = str(query) if hasattr(query, "text") else str(query)

        # registered_agents lookup
        if "FROM registered_agents" in q and "SELECT id" in q:
            if "LIKE" in q:
                # DBA pattern match
                row = _DictRow({"id": str(uuid4())}) if existing_dba else None
            else:
                row = _DictRow({"id": str(uuid4())}) if existing_ra else None
            mock_result.first = MagicMock(return_value=row)

        # registered_agent_services lookup
        elif "FROM registered_agent_services" in q and "SELECT ra_service_id" in q:
            if existing_ra_service:
                row = (str(uuid4()),)
                mock_result.first = MagicMock(return_value=row)
                mock_result.fetchall = MagicMock(return_value=[row])
            else:
                mock_result.first = MagicMock(return_value=None)
                mock_result.fetchall = MagicMock(return_value=[])

        # Client formation_date
        elif "FROM clients" in q and "formation_date" in q:
            if formation_date:
                mapping = _DictRow({"formation_date": formation_date})
            else:
                mapping = _DictRow({"formation_date": None})
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = mapping
            mock_result.mappings = MagicMock(return_value=mapping_mock)

        # sos_filings lookup (DBA renewal or generic frequency)
        elif "FROM sos_filings" in q:
            if dba_sos_row:
                row = _DictRow(dba_sos_row)
            elif sos_frequency:
                row = _DictRow({"filing_frequency": sos_frequency})
            else:
                row = None
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = row
            if row:
                mapping_mock.first.return_value.get = row.get
            mock_result.mappings = MagicMock(return_value=mapping_mock)

        # Overdue annual reports
        elif "status = 'on_hold'" in q and "annual_report" in q:
            rows = [(str(uuid4()),) for _ in (overdue_orders or [])]
            mock_result.fetchall = MagicMock(return_value=rows)

        # Stripe subscription lookup for dissolution
        elif "stripe_subscription_id IS NOT NULL" in q:
            rows = [(s,) for s in (ra_subs or [])]
            mock_result.fetchall = MagicMock(return_value=rows)

        # RETURNING id (cancelled orders)
        elif "RETURNING id" in q:
            mock_result.fetchall = MagicMock(return_value=[])

        # Default: UPDATE/INSERT
        else:
            mock_result.rowcount = 1
            mock_result.first = MagicMock(return_value=None)
            mock_result.fetchall = MagicMock(return_value=[])
            mapping_mock = MagicMock()
            mapping_mock.first.return_value = None
            mapping_mock.all.return_value = []
            mock_result.mappings = MagicMock(return_value=mapping_mock)

        return mock_result

    db.execute = AsyncMock(side_effect=mock_execute)
    db.commit = AsyncMock()
    return db


def _get_sql_calls(db, substring):
    """Find db.execute calls whose SQL text contains substring."""
    matches = []
    for call in db.execute.call_args_list:
        args = call.args if call.args else ()
        if args:
            sql_str = args[0].text if hasattr(args[0], "text") else str(args[0])
            if substring in sql_str:
                matches.append(call)
    return matches


# ===========================================================================
# Constants
# ===========================================================================


class TestConstants:
    def test_ra_annual_fee(self):
        assert RA_ANNUAL_FEE == Decimal("125.00")

    def test_ra_provider(self):
        assert RA_PROVIDER == "Elite Registered Agent"

    def test_billing_lead_days(self):
        assert BILLING_LEAD_DAYS == 60

    def test_handler_map_covers_all_filing_types(self):
        expected = {
            "registered_agent", "dba_trade_name",
            "corp_annual_report", "llc_annual_report",
            "change_of_agent", "foreign_qualification",
            "dissolution", "withdrawal",
            "certificate_of_good_standing",
            "reinstatement", "conversion", "amendment",
            "miscellaneous", "other",
        }
        assert set(_HANDLER_MAP.keys()) == expected

    def test_annual_report_types(self):
        assert ANNUAL_REPORT_TYPES == {"corp_annual_report", "llc_annual_report"}

    def test_dissolution_types(self):
        assert DISSOLUTION_TYPES == {"dissolution", "withdrawal"}


# ===========================================================================
# Dispatcher
# ===========================================================================


class TestDispatcher:
    @pytest.mark.asyncio
    async def test_dispatches_registered_agent(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "registered_agent"

    @pytest.mark.asyncio
    async def test_dispatches_dba(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My DBA")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "dba_trade_name"

    @pytest.mark.asyncio
    async def test_dispatches_annual_report(self):
        order = _make_order(filing_type="corp_annual_report")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "annual_report"

    @pytest.mark.asyncio
    async def test_dispatches_llc_annual_report(self):
        order = _make_order(filing_type="llc_annual_report")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "annual_report"

    @pytest.mark.asyncio
    async def test_dispatches_change_of_agent(self):
        order = _make_order(filing_type="change_of_agent")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "change_of_agent"

    @pytest.mark.asyncio
    async def test_dispatches_foreign_qualification(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "foreign_qualification"

    @pytest.mark.asyncio
    async def test_dispatches_dissolution(self):
        order = _make_order(filing_type="dissolution")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "dissolution_withdrawal"

    @pytest.mark.asyncio
    async def test_dispatches_withdrawal(self):
        order = _make_order(filing_type="withdrawal")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "dissolution_withdrawal"

    @pytest.mark.asyncio
    async def test_dispatches_certificate_of_good_standing(self):
        order = _make_order(filing_type="certificate_of_good_standing")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "certificate_of_good_standing"

    @pytest.mark.asyncio
    async def test_dispatches_generic_for_reinstatement(self):
        order = _make_order(filing_type="reinstatement")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "generic"

    @pytest.mark.asyncio
    async def test_dispatches_generic_for_unknown(self):
        order = _make_order(filing_type="unknown_type")
        db = _mock_db()
        result = await handle_completion(db, order)
        assert result["handler"] == "generic"


# ===========================================================================
# Handler 1: Registered Agent
# ===========================================================================


class TestRegisteredAgentHandler:
    @pytest.mark.asyncio
    async def test_creates_ra_record_when_none_exists(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db(existing_ra=False, existing_ra_service=False)
        result = await _handle_registered_agent(db, order)
        assert "created_registered_agent" in result["actions"]

    @pytest.mark.asyncio
    async def test_updates_ra_record_when_exists(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db(existing_ra=True, existing_ra_service=False)
        result = await _handle_registered_agent(db, order)
        assert "updated_registered_agent" in result["actions"]

    @pytest.mark.asyncio
    async def test_creates_ra_annual_service_when_none_exists(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db(existing_ra=False, existing_ra_service=False)
        result = await _handle_registered_agent(db, order)
        assert "created_ra_annual_service" in result["actions"]
        inserts = _get_sql_calls(db, "INSERT INTO registered_agent_services")
        assert len(inserts) == 1

    @pytest.mark.asyncio
    async def test_updates_ra_annual_service_when_exists(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db(existing_ra=False, existing_ra_service=True)
        result = await _handle_registered_agent(db, order)
        assert "updated_ra_annual_service" in result["actions"]

    @pytest.mark.asyncio
    async def test_flags_stripe_subscription_pending(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db()
        result = await _handle_registered_agent(db, order)
        assert result["stripe_subscription_pending"] is True

    @pytest.mark.asyncio
    async def test_logs_activity(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db()
        result = await _handle_registered_agent(db, order)
        assert "logged_activity" in result["actions"]
        logs = _get_sql_calls(db, "INSERT INTO service_order_activity_log")
        assert len(logs) == 1

    @pytest.mark.asyncio
    async def test_idempotent_ra_service_update(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db(existing_ra=True, existing_ra_service=True)
        result = await _handle_registered_agent(db, order)
        assert "updated_registered_agent" in result["actions"]
        assert "updated_ra_annual_service" in result["actions"]
        assert "created_registered_agent" not in result["actions"]
        assert "created_ra_annual_service" not in result["actions"]

    @pytest.mark.asyncio
    async def test_annual_fee_constant(self):
        order = _make_order(filing_type="registered_agent")
        db = _mock_db()
        result = await _handle_registered_agent(db, order)
        inserts = _get_sql_calls(db, "INSERT INTO registered_agent_services")
        if inserts:
            params = inserts[0].args[1] if len(inserts[0].args) > 1 else {}
            assert params.get("fee") == float(RA_ANNUAL_FEE)


# ===========================================================================
# Handler 2: DBA / Trade Name
# ===========================================================================


class TestDBAHandler:
    @pytest.mark.asyncio
    async def test_creates_dba_record(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My Store")
        db = _mock_db(existing_dba=False)
        result = await _handle_dba_trade_name(db, order)
        assert "created_dba_record" in result["actions"]
        inserts = _get_sql_calls(db, "INSERT INTO registered_agents")
        assert len(inserts) == 1

    @pytest.mark.asyncio
    async def test_skips_duplicate_dba(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My Store")
        db = _mock_db(existing_dba=True)
        result = await _handle_dba_trade_name(db, order)
        assert "created_dba_record" not in result["actions"]

    @pytest.mark.asyncio
    async def test_renewal_scheduled_when_sos_has_frequency(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My Store")
        db = _mock_db(dba_sos_row={"filing_frequency": "Biennial", "notes": None})
        result = await _handle_dba_trade_name(db, order)
        assert result.get("renewal_scheduled") is True
        assert result.get("expiration_date") is not None

    @pytest.mark.asyncio
    async def test_no_renewal_without_frequency(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My Store")
        db = _mock_db()
        result = await _handle_dba_trade_name(db, order)
        assert result.get("renewal_scheduled") is None

    @pytest.mark.asyncio
    async def test_includes_county_in_notes(self):
        order = _make_order(
            filing_type="dba_trade_name", dba_name="My Store",
            county_or_locality="Miami-Dade",
        )
        db = _mock_db(existing_dba=False)
        await _handle_dba_trade_name(db, order)
        inserts = _get_sql_calls(db, "INSERT INTO registered_agents")
        if inserts:
            params = inserts[0].args[1] if len(inserts[0].args) > 1 else {}
            assert "Miami-Dade" in params.get("notes", "")

    @pytest.mark.asyncio
    async def test_logs_activity(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My Store")
        db = _mock_db()
        result = await _handle_dba_trade_name(db, order)
        assert "logged_activity" in result["actions"]


# ===========================================================================
# Handler 3: Annual Report
# ===========================================================================


class TestAnnualReportHandler:
    @pytest.mark.asyncio
    async def test_creates_next_year_draft(self):
        order = _make_order(filing_type="corp_annual_report")
        db = _mock_db()
        result = await _handle_annual_report(db, order)
        assert "created_next_year_draft" in result["actions"]
        assert "next_order_id" in result
        inserts = _get_sql_calls(db, "INSERT INTO service_orders")
        assert len(inserts) == 1

    @pytest.mark.asyncio
    async def test_links_parent_to_child(self):
        order = _make_order(filing_type="corp_annual_report")
        db = _mock_db()
        result = await _handle_annual_report(db, order)
        updates = _get_sql_calls(db, "next_order_id")
        assert len(updates) >= 1

    @pytest.mark.asyncio
    async def test_logs_with_confirmation_number(self):
        order = _make_order(
            filing_type="llc_annual_report",
            confirmation_number="CONF-12345",
        )
        db = _mock_db()
        result = await _handle_annual_report(db, order)
        assert "logged_activity" in result["actions"]

    @pytest.mark.asyncio
    async def test_calculates_next_deadline_with_formation_date(self):
        order = _make_order(filing_type="corp_annual_report", entity_type="corporation")
        db = _mock_db(formation_date=date(2020, 3, 15))

        with patch("app.services.deadline_engine.calculate_next_deadline") as mock_deadline:
            from app.services.deadline_engine import DeadlineResult
            mock_deadline.return_value = DeadlineResult(
                due_date=date(2027, 3, 15),
                grace_deadline=date(2027, 3, 15),
                filing_pattern="anniversary",
                filing_frequency="Annual",
                is_overdue=False,
                is_in_grace_period=False,
                days_until_due=365,
                state_fee=Decimal("50.00"),
                notes=None,
            )
            result = await _handle_annual_report(db, order)
            assert "calculated_next_deadline" in result["actions"]
            assert result["next_deadline"] == "2027-03-15"

    @pytest.mark.asyncio
    async def test_graceful_deadline_failure(self):
        order = _make_order(filing_type="corp_annual_report")
        db = _mock_db(formation_date=date(2020, 1, 1))

        with patch(
            "app.services.deadline_engine.calculate_next_deadline",
            side_effect=ValueError("Missing data"),
        ):
            result = await _handle_annual_report(db, order)
            assert "created_next_year_draft" in result["actions"]
            assert "calculated_next_deadline" not in result["actions"]

    @pytest.mark.asyncio
    async def test_draft_order_has_pending_invoice_status(self):
        order = _make_order(filing_type="corp_annual_report")
        db = _mock_db()
        await _handle_annual_report(db, order)
        inserts = _get_sql_calls(db, "INSERT INTO service_orders")
        assert len(inserts) == 1
        sql_str = inserts[0].args[0].text if hasattr(inserts[0].args[0], "text") else str(inserts[0].args[0])
        assert "'pending_invoice'" in sql_str


# ===========================================================================
# Handler 4: Change of Agent
# ===========================================================================


class TestChangeOfAgentHandler:
    @pytest.mark.asyncio
    async def test_updates_existing_ra(self):
        order = _make_order(filing_type="change_of_agent")
        db = _mock_db(existing_ra=True)
        result = await _handle_change_of_agent(db, order)
        assert "updated_registered_agent" in result["actions"]

    @pytest.mark.asyncio
    async def test_creates_ra_if_not_exists(self):
        order = _make_order(filing_type="change_of_agent")
        db = _mock_db(existing_ra=False)
        result = await _handle_change_of_agent(db, order)
        assert "created_registered_agent" in result["actions"]

    @pytest.mark.asyncio
    async def test_sets_provider_to_elite(self):
        order = _make_order(filing_type="change_of_agent")
        db = _mock_db(existing_ra=True)
        await _handle_change_of_agent(db, order)
        updates = _get_sql_calls(db, "UPDATE registered_agents")
        assert len(updates) >= 1
        params = updates[0].args[1] if len(updates[0].args) > 1 else {}
        assert params.get("provider") == RA_PROVIDER

    @pytest.mark.asyncio
    async def test_logs_activity(self):
        order = _make_order(filing_type="change_of_agent")
        db = _mock_db()
        result = await _handle_change_of_agent(db, order)
        assert "logged_activity" in result["actions"]


# ===========================================================================
# Handler 5: Foreign Qualification
# ===========================================================================


class TestForeignQualificationHandler:
    @pytest.mark.asyncio
    async def test_creates_ra_for_new_state(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db(existing_ra=False, existing_ra_service=False)
        result = await _handle_foreign_qualification(db, order)
        assert "created_registered_agent" in result["actions"]

    @pytest.mark.asyncio
    async def test_skips_ra_if_already_exists(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db(existing_ra=True, existing_ra_service=False)
        result = await _handle_foreign_qualification(db, order)
        assert "created_registered_agent" not in result["actions"]

    @pytest.mark.asyncio
    async def test_recommends_ra_service_when_missing(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db(existing_ra=False, existing_ra_service=False)
        result = await _handle_foreign_qualification(db, order)
        assert result.get("ra_service_recommended") is True
        assert "ra_service_recommendation_flagged" in result["actions"]

    @pytest.mark.asyncio
    async def test_no_recommendation_when_service_exists(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db(existing_ra=False, existing_ra_service=True)
        result = await _handle_foreign_qualification(db, order)
        assert result.get("ra_service_recommended") is None

    @pytest.mark.asyncio
    async def test_logs_activity(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db()
        result = await _handle_foreign_qualification(db, order)
        assert "logged_activity" in result["actions"]


# ===========================================================================
# Handler 6: Dissolution / Withdrawal
# ===========================================================================


class TestDissolutionHandler:
    @pytest.mark.asyncio
    async def test_terminates_ra_services(self):
        order = _make_order(filing_type="dissolution")
        db = _mock_db(existing_ra_service=True)
        result = await _handle_dissolution_withdrawal(db, order)
        assert "terminated_ra_services" in result["actions"]
        assert len(result.get("terminated_ra_service_ids", [])) > 0

    @pytest.mark.asyncio
    async def test_no_termination_when_no_services(self):
        order = _make_order(filing_type="dissolution")
        db = _mock_db(existing_ra_service=False)
        result = await _handle_dissolution_withdrawal(db, order)
        assert "terminated_ra_services" not in result["actions"]

    @pytest.mark.asyncio
    async def test_flags_stripe_subscriptions(self):
        order = _make_order(filing_type="dissolution")
        db = _mock_db(ra_subs=["sub_abc123", "sub_def456"])
        result = await _handle_dissolution_withdrawal(db, order)
        assert "flagged_stripe_subscriptions_for_cancellation" in result["actions"]
        assert result["stripe_subscriptions_to_cancel"] == ["sub_abc123", "sub_def456"]

    @pytest.mark.asyncio
    async def test_sends_notification(self):
        order = _make_order(filing_type="dissolution")
        db = _mock_db()
        result = await _handle_dissolution_withdrawal(db, order)
        assert "sent_notification" in result["actions"]
        notif_calls = _get_sql_calls(db, "INSERT INTO notifications")
        assert len(notif_calls) == 1

    @pytest.mark.asyncio
    async def test_withdrawal_uses_correct_action_word(self):
        order = _make_order(filing_type="withdrawal")
        db = _mock_db()
        result = await _handle_dissolution_withdrawal(db, order)
        assert result["handler"] == "dissolution_withdrawal"
        logs = _get_sql_calls(db, "INSERT INTO service_order_activity_log")
        if logs:
            params = logs[0].args[1] if len(logs[0].args) > 1 else {}
            assert "withdrawn" in params.get("description", "")

    @pytest.mark.asyncio
    async def test_dissolution_cancels_ra_edge_case(self):
        """Dissolution must terminate RA services — key integration edge case."""
        order = _make_order(filing_type="dissolution", jurisdiction_code="TX")
        db = _mock_db(existing_ra_service=True, ra_subs=["sub_texas_ra"])
        result = await _handle_dissolution_withdrawal(db, order)
        assert "terminated_ra_services" in result["actions"]
        assert "flagged_stripe_subscriptions_for_cancellation" in result["actions"]

    @pytest.mark.asyncio
    async def test_logs_activity(self):
        order = _make_order(filing_type="dissolution")
        db = _mock_db()
        result = await _handle_dissolution_withdrawal(db, order)
        assert "logged_activity" in result["actions"]


# ===========================================================================
# Handler 7: Certificate of Good Standing
# ===========================================================================


class TestCertificateOfGoodStandingHandler:
    @pytest.mark.asyncio
    async def test_stores_certificate_documents(self):
        order = _make_order(
            filing_type="certificate_of_good_standing",
            documents=[{"name": "cert.pdf", "path": "/docs/cert.pdf"}],
        )
        db = _mock_db()
        result = await _handle_certificate_of_good_standing(db, order)
        assert "certificate_stored" in result["actions"]
        assert result["certificate_documents"] == 1

    @pytest.mark.asyncio
    async def test_no_certificate_without_documents(self):
        order = _make_order(
            filing_type="certificate_of_good_standing",
            documents=[],
        )
        db = _mock_db()
        result = await _handle_certificate_of_good_standing(db, order)
        assert "certificate_stored" not in result["actions"]

    @pytest.mark.asyncio
    async def test_logs_with_confirmation_number(self):
        order = _make_order(
            filing_type="certificate_of_good_standing",
            confirmation_number="COGS-99999",
        )
        db = _mock_db()
        result = await _handle_certificate_of_good_standing(db, order)
        assert "logged_activity" in result["actions"]
        logs = _get_sql_calls(db, "INSERT INTO service_order_activity_log")
        if logs:
            params = logs[0].args[1] if len(logs[0].args) > 1 else {}
            assert "COGS-99999" in params.get("description", "")

    @pytest.mark.asyncio
    async def test_cogs_stores_certificate_edge_case(self):
        """CoGS must store certificate reference — key edge case."""
        order = _make_order(
            filing_type="certificate_of_good_standing",
            documents=[{"name": "cogs_fl.pdf"}],
            confirmation_number="FL-COGS-2026",
        )
        db = _mock_db()
        result = await _handle_certificate_of_good_standing(db, order)
        assert "certificate_stored" in result["actions"]
        assert "logged_activity" in result["actions"]


# ===========================================================================
# Handler 8: Generic
# ===========================================================================


class TestGenericHandler:
    @pytest.mark.asyncio
    async def test_logs_activity(self):
        order = _make_order(filing_type="amendment")
        db = _mock_db()
        result = await _handle_generic(db, order)
        assert "logged_activity" in result["actions"]
        assert result["handler"] == "generic"

    @pytest.mark.asyncio
    async def test_detects_recurring_frequency(self):
        order = _make_order(filing_type="amendment")
        db = _mock_db(sos_frequency="Annual")
        result = await _handle_generic(db, order)
        assert result.get("has_recurring_frequency") is True
        assert result["filing_frequency"] == "Annual"
        assert "recurring_frequency_detected" in result["actions"]

    @pytest.mark.asyncio
    async def test_no_frequency_when_none(self):
        order = _make_order(filing_type="amendment")
        db = _mock_db()
        result = await _handle_generic(db, order)
        assert result.get("has_recurring_frequency") is None

    @pytest.mark.asyncio
    async def test_reinstatement_detects_overdue_reports(self):
        order = _make_order(filing_type="reinstatement")
        db = _mock_db(overdue_orders=["order1"])
        result = await _handle_generic(db, order)
        assert "overdue_annual_reports_detected" in result["actions"]
        assert len(result["overdue_annual_reports"]) == 1

    @pytest.mark.asyncio
    async def test_reinstatement_no_overdue(self):
        order = _make_order(filing_type="reinstatement")
        db = _mock_db(overdue_orders=[])
        result = await _handle_generic(db, order)
        assert "overdue_annual_reports_detected" not in result["actions"]

    @pytest.mark.asyncio
    async def test_non_reinstatement_skips_overdue_check(self):
        order = _make_order(filing_type="conversion")
        db = _mock_db(overdue_orders=["order1"])
        result = await _handle_generic(db, order)
        assert "overdue_annual_reports_detected" not in result["actions"]

    @pytest.mark.asyncio
    async def test_includes_confirmation_number(self):
        order = _make_order(filing_type="amendment", confirmation_number="AMD-123")
        db = _mock_db()
        result = await _handle_generic(db, order)
        logs = _get_sql_calls(db, "INSERT INTO service_order_activity_log")
        if logs:
            params = logs[0].args[1] if len(logs[0].args) > 1 else {}
            assert "AMD-123" in params.get("description", "")


# ===========================================================================
# Helper functions
# ===========================================================================


class TestParseDate:
    def test_parses_iso_datetime_string(self):
        result = _parse_date("2026-03-15T10:30:00+00:00")
        assert result == date(2026, 3, 15)

    def test_parses_date_string(self):
        result = _parse_date("2026-03-15")
        assert result == date(2026, 3, 15)

    def test_parses_datetime_object(self):
        dt = datetime(2026, 3, 15, 10, 30, tzinfo=timezone.utc)
        result = _parse_date(dt)
        assert result == date(2026, 3, 15)

    def test_parses_date_object(self):
        d = date(2026, 3, 15)
        result = _parse_date(d)
        assert result == date(2026, 3, 15)

    def test_returns_today_for_none(self):
        result = _parse_date(None)
        assert result == date.today()

    def test_parses_z_suffix(self):
        result = _parse_date("2026-03-15T10:30:00Z")
        assert result == date(2026, 3, 15)


class TestGetDbaRenewalYears:
    @pytest.mark.asyncio
    async def test_annual_returns_1(self):
        db = _mock_db(dba_sos_row={"filing_frequency": "Annual", "notes": None})
        result = await _get_dba_renewal_years(db, "FL")
        assert result == 1

    @pytest.mark.asyncio
    async def test_biennial_returns_2(self):
        db = _mock_db(dba_sos_row={"filing_frequency": "Biennial", "notes": None})
        result = await _get_dba_renewal_years(db, "FL")
        assert result == 2

    @pytest.mark.asyncio
    async def test_five_year_returns_5(self):
        db = _mock_db(dba_sos_row={"filing_frequency": "5 years", "notes": None})
        result = await _get_dba_renewal_years(db, "FL")
        assert result == 5

    @pytest.mark.asyncio
    async def test_decennial_returns_10(self):
        db = _mock_db(dba_sos_row={"filing_frequency": "Decennial", "notes": None})
        result = await _get_dba_renewal_years(db, "FL")
        assert result == 10

    @pytest.mark.asyncio
    async def test_no_sos_row_returns_none(self):
        db = _mock_db()
        result = await _get_dba_renewal_years(db, "XX")
        assert result is None

    @pytest.mark.asyncio
    async def test_no_frequency_returns_none(self):
        db = _mock_db(dba_sos_row={"filing_frequency": None, "notes": None})
        result = await _get_dba_renewal_years(db, "FL")
        assert result is None


# ===========================================================================
# Idempotency
# ===========================================================================


class TestIdempotency:
    @pytest.mark.asyncio
    async def test_ra_handler_idempotent_creates_no_duplicates(self):
        """Calling RA handler twice should update, not double-create."""
        order = _make_order(filing_type="registered_agent")
        db = _mock_db(existing_ra=True, existing_ra_service=True)
        result1 = await _handle_registered_agent(db, order)
        assert "updated_registered_agent" in result1["actions"]
        assert "created_registered_agent" not in result1["actions"]

    @pytest.mark.asyncio
    async def test_dba_handler_idempotent_skips_duplicate(self):
        order = _make_order(filing_type="dba_trade_name", dba_name="My DBA")
        db = _mock_db(existing_dba=True)
        result = await _handle_dba_trade_name(db, order)
        assert "created_dba_record" not in result["actions"]

    @pytest.mark.asyncio
    async def test_fq_handler_idempotent_skips_existing_ra(self):
        order = _make_order(filing_type="foreign_qualification")
        db = _mock_db(existing_ra=True)
        result = await _handle_foreign_qualification(db, order)
        assert "created_registered_agent" not in result["actions"]
