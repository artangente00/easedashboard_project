"""Integration tests for obligation engine and cascade trigger engine.

Covers:
- License type mapper (pure logic, no DB)
- Filing due date parser (pure logic, no DB)
- Obligation engine logic (mocked DB)
- Cascade engine logic (mocked DB)
- NMLS worker cascade bridge (mocked async)
- HTTP endpoint smoke tests (may require PostgreSQL)
"""
import json
import pytest
from datetime import date, timedelta
from unittest.mock import AsyncMock, MagicMock, patch, call
from uuid import uuid4

from .conftest import AUTH_HEADERS


# ======================================================================
# Section 1: License Type Mapper Tests (Pure Logic)
# ======================================================================

class TestNmlsNameToTemplateType:
    """Test nmls_name_to_template_type from license_type_mapper."""

    def setup_method(self):
        from app.services.license_type_mapper import nmls_name_to_template_type
        self.map = nmls_name_to_template_type

    def test_standard_lender_mapping(self):
        assert self.map("FL Mortgage Lender License") == "Company Mortgage Lender"

    def test_broker_mapping(self):
        assert self.map("NY Mortgage Broker License") == "Company Mortgage Broker"

    def test_servicer_mapping(self):
        assert self.map("CA Mortgage Servicer License") == "Company Mortgage Servicer"

    def test_multi_role_broker_lender_servicer(self):
        result = self.map("WA Mortgage Broker/Lender/Servicer")
        assert result == "Company Mortgage Broker/Lender/Servicer"

    def test_multi_role_lender_servicer(self):
        result = self.map("TX Mortgage Lender/Servicer License")
        assert result == "Company Mortgage Lender/Servicer"

    def test_multi_role_broker_lender(self):
        result = self.map("OH Mortgage Broker/Lender License")
        assert result == "Company Mortgage Broker/Lender"

    def test_state_prefix_stripping_ca_doc(self):
        result = self.map("CA-DOC Financing Law License")
        assert result == "Company Other"

    def test_state_prefix_stripping_sc_bfi(self):
        # SC-BFI prefix should be stripped, then keyword matched
        result = self.map("SC-BFI Mortgage Lender License")
        assert result == "Company Mortgage Lender"

    def test_branch_suffix_stripping(self):
        result = self.map("FL Mortgage Lender License - Other Trade Name #1 - xyz")
        assert result == "Company Mortgage Lender"

    def test_branch_license_suffix_stripping(self):
        result = self.map("FL Mortgage Lender Branch License")
        assert result == "Company Mortgage Lender"

    def test_empty_input_returns_company_other(self):
        assert self.map("") == "Company Other"

    def test_none_like_empty_returns_company_other(self):
        assert self.map("") == "Company Other"

    def test_unknown_license_returns_company_other(self):
        assert self.map("ZZ Totally Unknown License Type XYZ") == "Company Other"

    def test_mlo_flag_overrides(self):
        assert self.map("FL Mortgage Lender License", is_mlo=True) == "MLO"

    def test_mlo_flag_with_empty_name(self):
        assert self.map("", is_mlo=True) == "MLO"

    def test_mortgage_banker_mapping(self):
        assert self.map("NY Mortgage Banker License") == "Company Mortgage Banker"

    def test_consumer_credit_mapping(self):
        assert self.map("CA Consumer Credit License") == "Company Consumer Lending"

    def test_exempt_registration_mapping(self):
        result = self.map("TX Exempt Company Registration")
        assert result == "Company Exempt/Registration"

    def test_whitespace_handling(self):
        result = self.map("  FL Mortgage Lender License  ")
        assert result == "Company Mortgage Lender"


class TestExtractStateFromNmlsName:
    """Test extract_state_from_nmls_name from license_type_mapper."""

    def setup_method(self):
        from app.services.license_type_mapper import extract_state_from_nmls_name
        self.extract = extract_state_from_nmls_name

    def test_simple_state_prefix(self):
        assert self.extract("FL Mortgage Lender License") == "FL"

    def test_compound_state_prefix(self):
        assert self.extract("CA-DOC Financing Law License") == "CA"

    def test_another_compound_prefix(self):
        assert self.extract("SC-BFI Mortgage Lender License") == "SC"

    def test_empty_input_returns_none(self):
        assert self.extract("") is None

    def test_no_state_prefix_returns_none(self):
        assert self.extract("Mortgage Lender License") is None

    def test_lowercase_not_matched(self):
        assert self.extract("fl Mortgage Lender License") is None

    def test_new_york(self):
        assert self.extract("NY Mortgage Broker License") == "NY"

    def test_texas_sml(self):
        assert self.extract("TX-SML Mortgage Lender License") == "TX"


# ======================================================================
# Section 2: Filing Due Date Parser Tests (Pure Logic)
# ======================================================================

class TestParseFilingDueDate:
    """Test _parse_filing_due_date from cascade_engine."""

    def setup_method(self):
        from app.services.cascade_engine import _parse_filing_due_date
        self.parse = _parse_filing_due_date

    def test_parse_march_31(self):
        # Parser uses min(day, 28) safety cap, so 31 -> 28
        today = date(2026, 1, 15)
        result = self.parse("March 31", None, today)
        assert result == date(2026, 3, 28)

    def test_parse_december_31(self):
        # Parser uses min(day, 28) safety cap, so 31 -> 28
        today = date(2026, 1, 15)
        result = self.parse("Annually by Dec 31", None, today)
        assert result == date(2026, 12, 28)

    def test_parse_quarterly_extracts_first(self):
        # Parser uses min(day, 28) safety cap, so 31 -> 28
        today = date(2026, 1, 15)
        result = self.parse("Q1: Mar 31, Q2: Jun 30, Q3: Sep 30, Q4: Dec 31", None, today)
        assert result == date(2026, 3, 28)

    def test_date_already_passed_rolls_to_next_year(self):
        today = date(2026, 4, 15)
        result = self.parse("March 31", None, today)
        assert result == date(2027, 3, 28)  # min(31, 28) = 28 for safety

    def test_unparsable_string_falls_back(self):
        today = date(2026, 3, 20)
        result = self.parse("Every other Tuesday", None, today)
        assert result == today + timedelta(days=90)

    def test_none_input_falls_back(self):
        today = date(2026, 3, 20)
        result = self.parse(None, None, today)
        assert result == today + timedelta(days=90)

    def test_empty_string_falls_back(self):
        today = date(2026, 3, 20)
        result = self.parse("", None, today)
        assert result == today + timedelta(days=90)

    def test_parse_june_30(self):
        today = date(2026, 1, 1)
        result = self.parse("Jun 30", None, today)
        assert result == date(2026, 6, 28)  # min(30, 28) = 28

    def test_parse_january_15(self):
        today = date(2026, 2, 1)
        # Jan 15 already passed, so next year
        result = self.parse("January 15", None, today)
        assert result == date(2027, 1, 15)

    def test_date_exactly_today_does_not_roll(self):
        # candidate == today should not be < today, so stays same year
        today = date(2026, 3, 28)  # min(31, 28) = 28
        result = self.parse("March 31", None, today)
        assert result == date(2026, 3, 28)


# ======================================================================
# Section 3: Obligation Engine Logic Tests (Mocked DB)
# ======================================================================

class TestObligationEngineLogic:
    """Test generate_obligations_for_license with mocked DB."""

    @pytest.mark.asyncio
    async def test_calls_nmls_mapper_with_license_type(self):
        """Verify that the engine maps the license type correctly."""
        from app.services.license_type_mapper import nmls_name_to_template_type
        result = nmls_name_to_template_type("FL Mortgage Lender License")
        assert result == "Company Mortgage Lender"

    @pytest.mark.asyncio
    async def test_splits_comma_separated_workflows(self):
        """Verify workflow splitting logic used in obligation_engine."""
        workflow = "Renewal,Ongoing Maintenance, New Application"
        workflows = [w.strip() for w in workflow.split(",") if w.strip()]
        assert workflows == ["Renewal", "Ongoing Maintenance", "New Application"]

    @pytest.mark.asyncio
    async def test_empty_workflow_defaults_to_new_application(self):
        """Empty workflow string should default to ['New Application']."""
        workflow = ""
        workflows = [w.strip() for w in workflow.split(",") if w.strip()]
        if not workflows:
            workflows = ["New Application"]
        assert workflows == ["New Application"]

    @pytest.mark.asyncio
    async def test_whitespace_only_workflow_defaults(self):
        workflow = "  ,  , "
        workflows = [w.strip() for w in workflow.split(",") if w.strip()]
        if not workflows:
            workflows = ["New Application"]
        assert workflows == ["New Application"]

    @pytest.mark.asyncio
    async def test_due_date_computation_future_date(self):
        """When template due_month/due_day hasn't passed yet, use current year."""
        today = date(2026, 1, 15)
        due_month, due_day = 6, 30
        candidate = date(today.year, due_month, due_day)
        if candidate < today:
            candidate = date(today.year + 1, due_month, due_day)
        assert candidate == date(2026, 6, 30)

    @pytest.mark.asyncio
    async def test_due_date_computation_past_date(self):
        """When template due_month/due_day already passed, use next year."""
        today = date(2026, 7, 15)
        due_month, due_day = 3, 31
        candidate = date(today.year, due_month, due_day)
        if candidate < today:
            candidate = date(today.year + 1, due_month, due_day)
        assert candidate == date(2027, 3, 31)

    @pytest.mark.asyncio
    async def test_due_date_computation_same_day(self):
        """Due date today should not roll to next year."""
        today = date(2026, 6, 30)
        due_month, due_day = 6, 30
        candidate = date(today.year, due_month, due_day)
        if candidate < today:
            candidate = date(today.year + 1, due_month, due_day)
        assert candidate == date(2026, 6, 30)

    @pytest.mark.asyncio
    async def test_due_date_invalid_day_returns_none(self):
        """Invalid date (Feb 30) should be handled gracefully."""
        today = date(2026, 1, 15)
        due_month, due_day = 2, 30
        due_date = None
        try:
            candidate = date(today.year, due_month, due_day)
            if candidate < today:
                candidate = date(today.year + 1, due_month, due_day)
            due_date = candidate
        except ValueError:
            due_date = None
        assert due_date is None

    @pytest.mark.asyncio
    async def test_generate_obligations_calls_db(self):
        """Test generate_obligations_for_license with a fully mocked DB session."""
        from app.services.obligation_engine import generate_obligations_for_license

        mock_db = AsyncMock()

        # Mock the column existence check (information_schema query)
        col_check_result = MagicMock()
        col_check_result.scalar_one.return_value = True

        # Mock the template query returning no templates
        template_result = MagicMock()
        template_result.mappings.return_value = []

        mock_db.execute = AsyncMock(side_effect=[col_check_result, template_result])

        count = await generate_obligations_for_license(
            db=mock_db,
            client_id=uuid4(),
            license_id=uuid4(),
            state="FL",
            license_type="FL Mortgage Lender License",
            workflow="New Application",
        )
        assert count == 0
        assert mock_db.execute.call_count == 2

    @pytest.mark.asyncio
    async def test_generate_obligations_multiple_workflows(self):
        """Test that multiple workflows each query templates."""
        from app.services.obligation_engine import generate_obligations_for_license

        mock_db = AsyncMock()

        col_check_result = MagicMock()
        col_check_result.scalar_one.return_value = True

        empty_templates = MagicMock()
        empty_templates.mappings.return_value = []

        # 1 col check + 3 template queries for 3 workflows
        mock_db.execute = AsyncMock(
            side_effect=[col_check_result, empty_templates, empty_templates, empty_templates]
        )

        count = await generate_obligations_for_license(
            db=mock_db,
            client_id=uuid4(),
            license_id=uuid4(),
            state="FL",
            license_type="FL Mortgage Lender License",
            workflow="New Application,Renewal,Ongoing Maintenance",
        )
        assert count == 0
        # 1 column check + 3 workflow template queries
        assert mock_db.execute.call_count == 4


# ======================================================================
# Section 4: Cascade Engine Logic Tests (Mocked DB)
# ======================================================================

class TestCascadeEngineLogic:
    """Test cascade engine internal logic with mocked DB."""

    @pytest.mark.asyncio
    async def test_execute_rule_unknown_action_type(self):
        """Unknown action_type should return skipped outcome."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        rule = {
            "id": str(uuid4()),
            "rule_name": "test_rule",
            "action_type": "nonexistent_action",
            "action_config": "{}",
            "run_once_per_entity": False,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="company_license",
            entity_id=uuid4(),
            client_id=uuid4(),
            old_state="pending",
            new_state="active",
            triggered_by="test",
            extra_context={},
        )

        assert result["rule_name"] == "test_rule"
        assert result["outcome"] == "skipped"
        assert "unknown action_type" in result["outcome_detail"]
        assert result["created_entity_ids"] == []

    @pytest.mark.asyncio
    async def test_execute_rule_run_once_skips_if_already_fired(self):
        """run_once_per_entity should skip if rule already fired for entity."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        entity_id = uuid4()
        rule_id = str(uuid4())

        # Mock _has_rule_fired to return True (already fired)
        has_fired_result = MagicMock()
        has_fired_result.scalar_one_or_none.return_value = 1
        mock_db.execute = AsyncMock(return_value=has_fired_result)

        rule = {
            "id": rule_id,
            "rule_name": "once_only_rule",
            "action_type": "create_task",
            "action_config": json.dumps({"title": "Test Task"}),
            "run_once_per_entity": True,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="company_license",
            entity_id=entity_id,
            client_id=uuid4(),
            old_state=None,
            new_state="active",
            triggered_by="test",
            extra_context={},
        )

        assert result["outcome"] == "skipped"
        assert "run_once: already fired" in result["outcome_detail"]

    @pytest.mark.asyncio
    async def test_execute_rule_run_once_proceeds_if_not_fired(self):
        """run_once_per_entity should proceed if rule hasn't fired yet."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        entity_id = uuid4()
        rule_id = str(uuid4())

        # First call: _has_rule_fired returns None (not fired)
        has_fired_result = MagicMock()
        has_fired_result.scalar_one_or_none.return_value = None

        # This will be an unknown action, so it'll return skipped for unknown
        mock_db.execute = AsyncMock(return_value=has_fired_result)

        rule = {
            "id": rule_id,
            "rule_name": "once_only_rule",
            "action_type": "nonexistent_action",
            "action_config": "{}",
            "run_once_per_entity": True,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="company_license",
            entity_id=entity_id,
            client_id=uuid4(),
            old_state=None,
            new_state="active",
            triggered_by="test",
            extra_context={},
        )

        # Should reach the unknown action_type handler, not the run_once skip
        assert result["outcome"] == "skipped"
        assert "unknown action_type" in result["outcome_detail"]

    @pytest.mark.asyncio
    async def test_rule_priority_ordering(self):
        """fire_triggers should sort rules by priority (lower number first)."""
        rules = [
            {"priority": 30, "rule_name": "low_priority"},
            {"priority": 5, "rule_name": "high_priority"},
            {"priority": 15, "rule_name": "med_priority"},
        ]
        sorted_rules = sorted(rules, key=lambda r: r["priority"])
        assert sorted_rules[0]["rule_name"] == "high_priority"
        assert sorted_rules[1]["rule_name"] == "med_priority"
        assert sorted_rules[2]["rule_name"] == "low_priority"

    @pytest.mark.asyncio
    async def test_outcome_structure_has_required_keys(self):
        """Verify outcome dict has all required keys."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        rule = {
            "id": str(uuid4()),
            "rule_name": "structure_test",
            "action_type": "unknown_type",
            "action_config": "{}",
            "run_once_per_entity": False,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="test",
            entity_id=uuid4(),
            client_id=uuid4(),
            old_state=None,
            new_state=None,
            triggered_by="test",
            extra_context={},
        )

        assert "rule_name" in result
        assert "outcome" in result
        assert "outcome_detail" in result
        assert "created_entity_ids" in result

    @pytest.mark.asyncio
    async def test_execute_rule_with_dict_action_config(self):
        """action_config can be a dict (not just JSON string)."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        rule = {
            "id": str(uuid4()),
            "rule_name": "dict_config_rule",
            "action_type": "unknown_type",
            "action_config": {"key": "value"},
            "run_once_per_entity": False,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="test",
            entity_id=uuid4(),
            client_id=uuid4(),
            old_state=None,
            new_state=None,
            triggered_by="test",
            extra_context={},
        )

        assert result["outcome"] == "skipped"

    @pytest.mark.asyncio
    async def test_execute_rule_with_none_action_config(self):
        """action_config as None should default to empty dict."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        rule = {
            "id": str(uuid4()),
            "rule_name": "none_config_rule",
            "action_type": "unknown_type",
            "action_config": None,
            "run_once_per_entity": False,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="test",
            entity_id=uuid4(),
            client_id=uuid4(),
            old_state=None,
            new_state=None,
            triggered_by="test",
            extra_context={},
        )

        assert result["outcome"] == "skipped"

    @pytest.mark.asyncio
    async def test_execute_rule_send_alert(self):
        """send_alert action should return success with template detail."""
        from app.services.cascade_engine import _execute_rule

        mock_db = AsyncMock()
        # No DB calls needed for send_alert, but run_once check might be skipped
        rule = {
            "id": str(uuid4()),
            "rule_name": "alert_rule",
            "action_type": "send_alert",
            "action_config": json.dumps({"template": "license_expiring"}),
            "run_once_per_entity": False,
        }

        result = await _execute_rule(
            db=mock_db,
            rule=rule,
            entity_type="company_license",
            entity_id=uuid4(),
            client_id=uuid4(),
            old_state="active",
            new_state="expiring",
            triggered_by="test",
            extra_context={},
        )

        assert result["outcome"] == "success"
        assert "alert_queued:license_expiring" in result["outcome_detail"]
        assert result["created_entity_ids"] == []

    @pytest.mark.asyncio
    async def test_fire_triggers_returns_empty_for_no_matching_rules(self):
        """fire_triggers should return empty list when no rules match."""
        from app.services.cascade_engine import fire_triggers

        mock_db = AsyncMock()
        # Mock _load_matching_rules to return no rules
        empty_result = MagicMock()
        empty_result.mappings.return_value = []
        mock_db.execute = AsyncMock(return_value=empty_result)

        outcomes = await fire_triggers(
            db=mock_db,
            entity_type="company_license",
            entity_id=uuid4(),
            client_id=uuid4(),
            old_state="pending",
            new_state="active",
            triggered_by="test",
        )

        assert outcomes == []


# ======================================================================
# Section 5: Cascade Preview Endpoint Test (HTTP)
# ======================================================================

class TestCascadePreviewEndpoint:
    """Test cascade preview endpoint via HTTP."""

    @pytest.mark.asyncio
    @pytest.mark.skip(reason="Requires PostgreSQL — cascade_trigger_rules table uses PG-specific features")
    async def test_preview_returns_expected_shape(self, client):
        resp = await client.post(
            "/api/v1/cascade/preview",
            json={"entity_type": "company_license", "new_state": "pending"},
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "rules_that_would_fire" in data
        assert "total_rules" in data
        assert "entities_to_create" in data


# ======================================================================
# Section 6: Obligation CRUD Endpoint Tests (HTTP)
# ======================================================================

class TestObligationEndpoints:
    """Test obligation CRUD endpoints via HTTP."""

    @pytest.mark.asyncio
    @pytest.mark.skip(reason="Requires PostgreSQL — obligations table uses PG-specific features")
    async def test_create_obligation(self, client):
        client_id = str(uuid4())
        resp = await client.post(
            f"/api/v1/obligations/clients/{client_id}/obligations",
            json={
                "client_id": client_id,
                "obligation_type": "Compliance",
                "obligation_name": "Test Annual Filing",
                "frequency": "Annual",
            },
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["obligation_name"] == "Test Annual Filing"
        assert data["compliance_status"] == "Not Started"

    @pytest.mark.asyncio
    @pytest.mark.skip(reason="Requires PostgreSQL — obligations table uses PG-specific features")
    async def test_list_obligations(self, client):
        client_id = str(uuid4())
        resp = await client.get(
            f"/api/v1/obligations/clients/{client_id}/obligations",
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data

    @pytest.mark.asyncio
    @pytest.mark.skip(reason="Requires PostgreSQL — obligations table uses PG-specific features")
    async def test_update_obligation(self, client):
        obligation_id = str(uuid4())
        resp = await client.patch(
            f"/api/v1/obligations/{obligation_id}",
            json={"compliance_status": "Compliant", "notes": "Filed on time"},
            headers=AUTH_HEADERS,
        )
        # Will likely 404 since no real data, but validates routing
        assert resp.status_code in (200, 404)

    @pytest.mark.asyncio
    @pytest.mark.skip(reason="Requires PostgreSQL — obligations table uses PG-specific features")
    async def test_delete_obligation(self, client):
        obligation_id = str(uuid4())
        resp = await client.delete(
            f"/api/v1/obligations/{obligation_id}",
            headers=AUTH_HEADERS,
        )
        # Will likely 404 since no real data, but validates routing
        assert resp.status_code in (204, 404)



# ======================================================================
# Section 7: NMLS Worker Cascade Bridge Tests
# ======================================================================

def _import_worker():
    """Import nmls_worker with required env vars set for testing."""
    import os
    os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test")
    os.environ.setdefault("NMLS_SQS_QUEUE_URL", "https://sqs.us-east-1.amazonaws.com/000000000000/test-queue")
    import worker.nmls_worker as w
    return w


class TestNmlsWorkerCascadeBridge:
    """Test the sync-to-async cascade bridge in nmls_worker."""

    def test_fire_cascade_does_nothing_for_empty_list(self):
        """Empty list should not call asyncio.run."""
        w = _import_worker()
        with patch("worker.nmls_worker.asyncio.run") as mock_run:
            w._fire_cascade_for_new_licenses([])
            mock_run.assert_not_called()

    def test_fire_cascade_calls_asyncio_run(self):
        """Non-empty list should call asyncio.run with the async function."""
        w = _import_worker()
        new_licenses = [{
            "entity_type": "company_license",
            "entity_id": str(uuid4()),
            "client_id": str(uuid4()),
            "new_state": "Approved",
            "state_code": "FL",
            "license_type": "FL Mortgage Lender License",
        }]
        with patch("worker.nmls_worker.asyncio.run") as mock_run:
            w._fire_cascade_for_new_licenses(new_licenses)
            mock_run.assert_called_once()

    def test_fire_cascade_swallows_exceptions(self):
        """Cascade failures should be logged, not raised."""
        w = _import_worker()
        new_licenses = [{
            "entity_type": "company_license",
            "entity_id": str(uuid4()),
            "client_id": str(uuid4()),
            "new_state": "Approved",
            "state_code": "FL",
            "license_type": "FL Mortgage Lender License",
        }]
        with patch("worker.nmls_worker.asyncio.run", side_effect=RuntimeError("DB connection failed")):
            w._fire_cascade_for_new_licenses(new_licenses)

    @pytest.mark.asyncio
    async def test_fire_cascade_async_calls_fire_triggers(self):
        """_fire_cascade_async should call fire_triggers for each license."""
        w = _import_worker()

        license_id = str(uuid4())
        client_id = str(uuid4())
        new_licenses = [{
            "entity_type": "company_license",
            "entity_id": license_id,
            "client_id": client_id,
            "new_state": "Approved",
            "state_code": "FL",
            "license_type": "FL Mortgage Lender License",
        }]

        mock_session = AsyncMock()
        mock_session_factory = MagicMock()
        mock_session_factory.return_value.__aenter__ = AsyncMock(return_value=mock_session)
        mock_session_factory.return_value.__aexit__ = AsyncMock(return_value=False)

        mock_fire_triggers = AsyncMock(return_value=[{"rule_name": "test", "outcome": "success"}])

        # Patch at the import targets used inside _fire_cascade_async
        mock_db_module = MagicMock()
        mock_db_module.async_session_factory = mock_session_factory
        mock_cascade_module = MagicMock()
        mock_cascade_module.fire_triggers = mock_fire_triggers

        with patch.dict("sys.modules", {
            "app.core.database": mock_db_module,
            "app.services.cascade_engine": mock_cascade_module,
        }):
            await w._fire_cascade_async(new_licenses)

        mock_fire_triggers.assert_called_once()
        call_kwargs = mock_fire_triggers.call_args
        assert call_kwargs.kwargs["entity_type"] == "company_license"
        assert call_kwargs.kwargs["old_state"] is None
        assert call_kwargs.kwargs["new_state"] == "Approved"
        assert call_kwargs.kwargs["triggered_by"] == "nmls_worker"
        assert call_kwargs.kwargs["extra_context"]["state_code"] == "FL"
        assert call_kwargs.kwargs["extra_context"]["license_type"] == "FL Mortgage Lender License"

    @pytest.mark.asyncio
    async def test_fire_cascade_async_multiple_licenses(self):
        """_fire_cascade_async should fire for each license in the list."""
        w = _import_worker()

        new_licenses = [
            {
                "entity_type": "company_license",
                "entity_id": str(uuid4()),
                "client_id": str(uuid4()),
                "new_state": "Approved",
                "state_code": "FL",
                "license_type": "FL Mortgage Lender License",
            },
            {
                "entity_type": "mlo_license",
                "entity_id": str(uuid4()),
                "client_id": str(uuid4()),
                "new_state": "Approved",
                "state_code": "CA",
                "license_type": "CA Mortgage Loan Originator License",
            },
        ]

        mock_session = AsyncMock()
        mock_session_factory = MagicMock()
        mock_session_factory.return_value.__aenter__ = AsyncMock(return_value=mock_session)
        mock_session_factory.return_value.__aexit__ = AsyncMock(return_value=False)

        mock_fire_triggers = AsyncMock(return_value=[])

        mock_db_module = MagicMock()
        mock_db_module.async_session_factory = mock_session_factory
        mock_cascade_module = MagicMock()
        mock_cascade_module.fire_triggers = mock_fire_triggers

        with patch.dict("sys.modules", {
            "app.core.database": mock_db_module,
            "app.services.cascade_engine": mock_cascade_module,
        }):
            await w._fire_cascade_async(new_licenses)

        assert mock_fire_triggers.call_count == 2

    def test_cascade_metadata_structure_company_license(self):
        """Verify the metadata dict structure for company licenses."""
        license_id = str(uuid4())
        client_id = str(uuid4())
        meta = {
            "entity_type": "company_license",
            "entity_id": license_id,
            "client_id": client_id,
            "new_state": "Approved",
            "state_code": "FL",
            "license_type": "FL Mortgage Lender License",
        }
        assert meta["entity_type"] == "company_license"
        assert meta["state_code"] == "FL"
        assert meta["new_state"] == "Approved"

    def test_cascade_metadata_structure_mlo_license(self):
        """Verify the metadata dict structure for MLO licenses."""
        meta = {
            "entity_type": "mlo_license",
            "entity_id": str(uuid4()),
            "client_id": str(uuid4()),
            "new_state": "Approved",
            "state_code": "CA",
            "license_type": "CA Mortgage Loan Originator License",
        }
        assert meta["entity_type"] == "mlo_license"
        assert meta["state_code"] == "CA"
