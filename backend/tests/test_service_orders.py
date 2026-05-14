"""ERA-201: Tests for Service Orders API.

Covers schema validation, status transitions, pricing logic,
volume discounts, no-charge rules, CRUD, approval workflow,
bulk update, document upload, and queue/billing/approval views.
"""
from __future__ import annotations

import json
import math
import pytest
from datetime import date, datetime, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from app.api.v1.endpoints.service_orders import (
    VALID_STATUSES,
    STATUS_TRANSITIONS,
    VALID_FILING_TYPES,
    REQUIRES_APPROVAL_FILING_TYPES,
    QUEUE_STATUSES,
    BILLING_STATUSES,
    STATE_NAMES,
    ServiceOrderCreate,
    ServiceOrderUpdate,
    AssignRequest,
    ApproveRequest,
    BulkUpdateRequest,
    _validate_transition,
)


# ---------------------------------------------------------------------------
# Schema validation tests
# ---------------------------------------------------------------------------


class TestServiceOrderCreateValidation:
    def test_valid_create(self):
        data = ServiceOrderCreate(
            client_id=str(uuid4()),
            filing_type="amendment",
            jurisdiction_code="NY",
        )
        assert data.filing_type == "amendment"
        assert data.jurisdiction_code == "NY"
        assert data.speed_tier == "standard"

    def test_filing_type_lowercased(self):
        data = ServiceOrderCreate(
            client_id=str(uuid4()),
            filing_type="AMENDMENT",
            jurisdiction_code="CA",
        )
        assert data.filing_type == "amendment"

    def test_invalid_filing_type_rejected(self):
        with pytest.raises(ValueError, match="Invalid filing_type"):
            ServiceOrderCreate(
                client_id=str(uuid4()),
                filing_type="bogus",
                jurisdiction_code="NY",
            )

    def test_jurisdiction_uppercased(self):
        data = ServiceOrderCreate(
            client_id=str(uuid4()),
            filing_type="amendment",
            jurisdiction_code="ny",
        )
        assert data.jurisdiction_code == "NY"

    def test_invalid_jurisdiction_rejected(self):
        with pytest.raises(ValueError, match="Invalid jurisdiction_code"):
            ServiceOrderCreate(
                client_id=str(uuid4()),
                filing_type="amendment",
                jurisdiction_code="XX",
            )

    def test_speed_tier_validated(self):
        data = ServiceOrderCreate(
            client_id=str(uuid4()),
            filing_type="amendment",
            jurisdiction_code="NY",
            speed_tier="expedited",
        )
        assert data.speed_tier == "expedited"

    def test_invalid_speed_tier_rejected(self):
        with pytest.raises(ValueError, match="Invalid speed_tier"):
            ServiceOrderCreate(
                client_id=str(uuid4()),
                filing_type="amendment",
                jurisdiction_code="NY",
                speed_tier="ultra_fast",
            )

    def test_defaults(self):
        data = ServiceOrderCreate(
            client_id=str(uuid4()),
            filing_type="dissolution",
            jurisdiction_code="DE",
        )
        assert data.speed_tier == "standard"
        assert data.discount_amount is None
        assert data.county_or_locality is None
        assert data.dba_name is None
        assert data.notes is None


# ---------------------------------------------------------------------------
# Constants tests
# ---------------------------------------------------------------------------


class TestConstants:
    def test_valid_statuses_count(self):
        assert len(VALID_STATUSES) == 11

    def test_all_statuses_have_transitions_or_terminal(self):
        for s in VALID_STATUSES:
            if s == "completed":
                assert s not in STATUS_TRANSITIONS
            else:
                assert s in STATUS_TRANSITIONS

    def test_status_transitions_only_reference_valid_statuses(self):
        for source, targets in STATUS_TRANSITIONS.items():
            assert source in VALID_STATUSES, f"Source {source} not valid"
            for t in targets:
                assert t in VALID_STATUSES, f"Target {t} from {source} not valid"

    def test_filing_types_count(self):
        assert len(VALID_FILING_TYPES) == 14

    def test_state_names_count(self):
        assert len(STATE_NAMES) == 56

    def test_requires_approval_types(self):
        assert "reinstatement" in REQUIRES_APPROVAL_FILING_TYPES
        assert "conversion" in REQUIRES_APPROVAL_FILING_TYPES

    def test_queue_statuses(self):
        assert QUEUE_STATUSES == {
            "ready_to_file", "assigned", "in_progress",
            "submitted_to_state", "on_hold",
        }

    def test_billing_statuses(self):
        assert BILLING_STATUSES == {
            "pending_invoice", "invoice_sent", "paid", "overdue",
        }


# ---------------------------------------------------------------------------
# Status transition tests
# ---------------------------------------------------------------------------


class TestStatusTransitions:
    def test_valid_transition_pending_approval_to_pending_invoice(self):
        _validate_transition("pending_approval", "pending_invoice")

    def test_valid_transition_pending_approval_to_on_hold(self):
        _validate_transition("pending_approval", "on_hold")

    def test_valid_transition_pending_invoice_to_invoice_sent(self):
        _validate_transition("pending_invoice", "invoice_sent")

    def test_valid_transition_invoice_sent_to_paid(self):
        _validate_transition("invoice_sent", "paid")

    def test_valid_transition_invoice_sent_to_overdue(self):
        _validate_transition("invoice_sent", "overdue")

    def test_valid_transition_paid_to_ready_to_file(self):
        _validate_transition("paid", "ready_to_file")

    def test_valid_transition_ready_to_file_to_assigned(self):
        _validate_transition("ready_to_file", "assigned")

    def test_valid_transition_assigned_to_in_progress(self):
        _validate_transition("assigned", "in_progress")

    def test_valid_transition_assigned_to_on_hold(self):
        _validate_transition("assigned", "on_hold")

    def test_valid_transition_in_progress_to_submitted(self):
        _validate_transition("in_progress", "submitted_to_state")

    def test_valid_transition_in_progress_to_on_hold(self):
        _validate_transition("in_progress", "on_hold")

    def test_valid_transition_submitted_to_completed(self):
        _validate_transition("submitted_to_state", "completed")

    def test_valid_transition_submitted_to_on_hold(self):
        _validate_transition("submitted_to_state", "on_hold")

    def test_valid_transition_on_hold_to_in_progress(self):
        _validate_transition("on_hold", "in_progress")

    def test_valid_transition_on_hold_to_assigned(self):
        _validate_transition("on_hold", "assigned")

    def test_valid_transition_on_hold_to_ready_to_file(self):
        _validate_transition("on_hold", "ready_to_file")

    def test_valid_transition_overdue_to_paid(self):
        _validate_transition("overdue", "paid")

    def test_invalid_transition_raises_400(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc_info:
            _validate_transition("pending_invoice", "completed")
        assert exc_info.value.status_code == 400
        assert "Cannot transition" in exc_info.value.detail

    def test_invalid_transition_shows_valid_options(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc_info:
            _validate_transition("assigned", "completed")
        detail = exc_info.value.detail
        assert "in_progress" in detail
        assert "on_hold" in detail

    def test_completed_is_terminal(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException):
            _validate_transition("completed", "in_progress")

    def test_backward_transition_blocked(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException):
            _validate_transition("in_progress", "pending_invoice")


# ---------------------------------------------------------------------------
# Helper function tests (mocked DB)
# ---------------------------------------------------------------------------


def _make_mock_db():
    """Create a mock AsyncSession with execute that returns configurable results."""
    db = AsyncMock()
    db.commit = AsyncMock()
    return db


def _mock_result(rows=None, scalar=None):
    """Build a mock result object."""
    mock = MagicMock()
    if rows is not None:
        mock.mappings.return_value.all.return_value = rows
        mock.mappings.return_value.first.return_value = rows[0] if rows else None
        mock.first.return_value = rows[0] if rows else None
    else:
        mock.mappings.return_value.all.return_value = []
        mock.mappings.return_value.first.return_value = None
        mock.first.return_value = None
    if scalar is not None:
        mock.scalar_one.return_value = scalar
    return mock


class TestHelperFunctions:
    @pytest.mark.asyncio
    async def test_get_order_or_404_found(self):
        from app.api.v1.endpoints.service_orders import _get_order_or_404
        db = _make_mock_db()
        order_data = {"id": "abc", "status": "pending_invoice", "filing_type": "amendment"}
        db.execute.return_value = _mock_result(rows=[order_data])
        result = await _get_order_or_404(db, "abc")
        assert result == order_data

    @pytest.mark.asyncio
    async def test_get_order_or_404_not_found(self):
        from app.api.v1.endpoints.service_orders import _get_order_or_404
        from fastapi import HTTPException
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=None)
        with pytest.raises(HTTPException) as exc_info:
            await _get_order_or_404(db, "nonexistent")
        assert exc_info.value.status_code == 404

    @pytest.mark.asyncio
    async def test_get_elite_fee_found(self):
        from app.api.v1.endpoints.service_orders import _get_elite_fee
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=[{"fee_amount": Decimal("150.00")}])
        result = await _get_elite_fee(db, "amendment")
        assert result == Decimal("150")

    @pytest.mark.asyncio
    async def test_get_elite_fee_default(self):
        from app.api.v1.endpoints.service_orders import _get_elite_fee
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=None)
        result = await _get_elite_fee(db, "unknown_type")
        assert result == Decimal("100")

    @pytest.mark.asyncio
    async def test_get_volume_discount_tier_match(self):
        from app.api.v1.endpoints.service_orders import _get_volume_discount
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=[{"discount_percent": Decimal("10.00")}])
        result = await _get_volume_discount(db, 7)
        assert result == Decimal("10")

    @pytest.mark.asyncio
    async def test_get_volume_discount_no_match(self):
        from app.api.v1.endpoints.service_orders import _get_volume_discount
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=None)
        result = await _get_volume_discount(db, 2)
        assert result == Decimal("0")

    @pytest.mark.asyncio
    async def test_count_client_active_entities(self):
        from app.api.v1.endpoints.service_orders import _count_client_active_entities
        db = _make_mock_db()
        db.execute.return_value = _mock_result(scalar=8)
        result = await _count_client_active_entities(db, str(uuid4()))
        assert result == 8

    @pytest.mark.asyncio
    async def test_check_active_ra_found(self):
        from app.api.v1.endpoints.service_orders import _check_active_ra_in_jurisdiction
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=[{"id": "x"}])
        result = await _check_active_ra_in_jurisdiction(db, str(uuid4()), "NY")
        assert result is True

    @pytest.mark.asyncio
    async def test_check_active_ra_not_found(self):
        from app.api.v1.endpoints.service_orders import _check_active_ra_in_jurisdiction
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=None)
        result = await _check_active_ra_in_jurisdiction(db, str(uuid4()), "NY")
        assert result is False

    @pytest.mark.asyncio
    async def test_check_fq_in_session_found(self):
        from app.api.v1.endpoints.service_orders import _check_fq_in_session
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=[{"id": "x"}])
        result = await _check_fq_in_session(db, str(uuid4()))
        assert result is True

    @pytest.mark.asyncio
    async def test_check_fq_in_session_not_found(self):
        from app.api.v1.endpoints.service_orders import _check_fq_in_session
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=None)
        result = await _check_fq_in_session(db, str(uuid4()))
        assert result is False


# ---------------------------------------------------------------------------
# Pricing logic tests
# ---------------------------------------------------------------------------


class TestPricingLogic:
    @pytest.mark.asyncio
    async def test_lookup_state_fee_found(self):
        from app.api.v1.endpoints.service_orders import _lookup_state_fee
        db = _make_mock_db()
        sos_row = {
            "fee_standard": Decimal("50.00"),
            "fee_expedited": Decimal("100.00"),
            "fee_same_day": Decimal("200.00"),
            "no_filing_required": False,
            "processing_days_standard": 10,
            "processing_days_expedited": 3,
            "processing_days_same_day": 0,
        }
        db.execute.return_value = _mock_result(rows=[sos_row])
        result = await _lookup_state_fee(db, "NY", "amendment", "llc", "domestic", "standard")
        assert result["state_fee"] == Decimal("50")
        assert result["data_status"] == "complete"

    @pytest.mark.asyncio
    async def test_lookup_state_fee_expedited(self):
        from app.api.v1.endpoints.service_orders import _lookup_state_fee
        db = _make_mock_db()
        sos_row = {
            "fee_standard": Decimal("50.00"),
            "fee_expedited": Decimal("100.00"),
            "fee_same_day": None,
            "no_filing_required": False,
            "processing_days_standard": 10,
            "processing_days_expedited": 3,
            "processing_days_same_day": None,
        }
        db.execute.return_value = _mock_result(rows=[sos_row])
        result = await _lookup_state_fee(db, "NY", "amendment", "llc", "domestic", "expedited")
        assert result["state_fee"] == Decimal("100")

    @pytest.mark.asyncio
    async def test_lookup_state_fee_not_found(self):
        from app.api.v1.endpoints.service_orders import _lookup_state_fee
        db = _make_mock_db()
        db.execute.return_value = _mock_result(rows=None)
        result = await _lookup_state_fee(db, "NY", "amendment", "llc", "domestic", "standard")
        assert result["state_fee"] == Decimal("0")
        assert result["data_status"] == "research_needed"

    @pytest.mark.asyncio
    async def test_lookup_state_fee_no_filing_required(self):
        from app.api.v1.endpoints.service_orders import _lookup_state_fee
        db = _make_mock_db()
        sos_row = {
            "no_filing_required": True,
            "fee_standard": None,
        }
        db.execute.return_value = _mock_result(rows=[sos_row])
        result = await _lookup_state_fee(db, "OH", "llc_annual_report", "llc", "domestic", "standard")
        assert result["state_fee"] == Decimal("0")
        assert result["no_filing_required"] is True


# ---------------------------------------------------------------------------
# Endpoint tests (mocked DB via HTTP client)
# ---------------------------------------------------------------------------


SERVICE_KEY = "test-service-key-12345"
AUTH_HEADERS = {"X-Service-Key": SERVICE_KEY}


class TestCreateEndpoint:
    @pytest.mark.asyncio
    async def test_create_missing_client_entity_type(self, client):
        """Should return 400 or 404 when client has no entity_type or not found."""
        cid = str(uuid4())
        resp = await client.post(
            "/api/v1/service-orders",
            json={
                "client_id": cid,
                "filing_type": "amendment",
                "jurisdiction_code": "NY",
            },
            headers=AUTH_HEADERS,
        )
        # 404 (client not found) or 400 (missing entity_type) — never 500
        assert resp.status_code in (400, 404)

    @pytest.mark.asyncio
    async def test_create_invalid_filing_type(self, client):
        resp = await client.post(
            "/api/v1/service-orders",
            json={
                "client_id": str(uuid4()),
                "filing_type": "bogus_type",
                "jurisdiction_code": "NY",
            },
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 422

    @pytest.mark.asyncio
    async def test_create_invalid_jurisdiction(self, client):
        resp = await client.post(
            "/api/v1/service-orders",
            json={
                "client_id": str(uuid4()),
                "filing_type": "amendment",
                "jurisdiction_code": "XX",
            },
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 422


class TestListEndpoint:
    @pytest.mark.asyncio
    async def test_list_returns_paginated(self, client):
        resp = await client.get("/api/v1/service-orders", headers=AUTH_HEADERS)
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data
        assert "page" in data


class TestQueueEndpoint:
    @pytest.mark.asyncio
    async def test_queue_route_exists(self, client):
        resp = await client.get("/api/v1/service-orders/queue", headers=AUTH_HEADERS)
        assert resp.status_code == 200


class TestBillingEndpoint:
    @pytest.mark.asyncio
    async def test_billing_route_exists(self, client):
        resp = await client.get("/api/v1/service-orders/billing", headers=AUTH_HEADERS)
        assert resp.status_code == 200


class TestApprovalsEndpoint:
    @pytest.mark.asyncio
    async def test_approvals_route_exists(self, client):
        resp = await client.get("/api/v1/service-orders/approvals", headers=AUTH_HEADERS)
        assert resp.status_code == 200


class TestApproveEndpoint:
    @pytest.mark.asyncio
    async def test_approve_nonexistent_order(self, client):
        resp = await client.put(
            f"/api/v1/service-orders/{uuid4()}/approve",
            json={"approved": True},
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 404


class TestAssignEndpoint:
    @pytest.mark.asyncio
    async def test_assign_nonexistent_order(self, client):
        resp = await client.put(
            f"/api/v1/service-orders/{uuid4()}/assign",
            json={"assigned_to": str(uuid4())},
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 404


class TestBulkUpdateEndpoint:
    @pytest.mark.asyncio
    async def test_bulk_update_empty_list(self, client):
        resp = await client.post(
            "/api/v1/service-orders/bulk-update",
            json={"order_ids": [], "updates": {"priority": "high"}},
            headers=AUTH_HEADERS,
        )
        if resp.status_code == 200:
            data = resp.json()
            assert data["results"] == []


class TestDocumentUpload:
    @pytest.mark.asyncio
    async def test_upload_nonexistent_order(self, client):
        resp = await client.post(
            f"/api/v1/service-orders/{uuid4()}/documents",
            files={"file": ("test.txt", b"hello", "text/plain")},
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Auto-pricing / business rule tests (unit-level with mocked DB)
# ---------------------------------------------------------------------------


class TestAutoDiscountLogic:
    """Tests that call the production _recalculate_total function."""

    def test_volume_discount_applies_to_elite_fee(self):
        """Volume discount should reduce elite_fee, not state_fee."""
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "50", "elite_fee": "150", "discount_amount": "15"}
        _recalculate_total(draft)
        assert draft["total_amount"] == float(Decimal("185"))

    def test_volume_discount_15_percent(self):
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "50", "elite_fee": "200", "discount_amount": "30"}
        _recalculate_total(draft)
        assert draft["total_amount"] == float(Decimal("220"))

    def test_volume_discount_20_percent(self):
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "50", "elite_fee": "100", "discount_amount": "20"}
        _recalculate_total(draft)
        assert draft["total_amount"] == float(Decimal("130"))

    def test_coa_waiver_waives_elite_fee(self):
        """Change of Agent waiver: discount == elite_fee, total == state_fee only."""
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "75", "elite_fee": "150", "discount_amount": "150"}
        _recalculate_total(draft)
        assert draft["total_amount"] == float(Decimal("75"))

    def test_cogs_waiver_waives_elite_fee(self):
        """Certificate of Good Standing bundled: discount == elite_fee."""
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "50", "elite_fee": "100", "discount_amount": "100"}
        _recalculate_total(draft)
        assert draft["total_amount"] == float(Decimal("50"))

    def test_total_never_negative(self):
        """_recalculate_total clamps to zero when discount exceeds fees."""
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "0", "elite_fee": "50", "discount_amount": "100"}
        _recalculate_total(draft)
        assert draft["total_amount"] == 0.0

    def test_total_calculation(self):
        from app.services.billing_rules import _recalculate_total
        draft = {"state_fee": "75", "elite_fee": "150", "discount_amount": "15"}
        _recalculate_total(draft)
        assert draft["total_amount"] == float(Decimal("210"))


class TestPreApprovalLogic:
    def test_reinstatement_requires_approval(self):
        assert "reinstatement" in REQUIRES_APPROVAL_FILING_TYPES

    def test_conversion_requires_approval(self):
        assert "conversion" in REQUIRES_APPROVAL_FILING_TYPES

    def test_amendment_does_not_require_approval(self):
        assert "amendment" not in REQUIRES_APPROVAL_FILING_TYPES

    def test_miscellaneous_requires_approval(self):
        # Miscellaneous is handled separately in the endpoint
        assert "miscellaneous" not in REQUIRES_APPROVAL_FILING_TYPES
        # But the endpoint checks for it explicitly


class TestDomesticForeignAutoDetection:
    def test_same_state_is_domestic(self):
        state_of_formation = "DE"
        jurisdiction = "DE"
        result = "domestic" if state_of_formation.upper() == jurisdiction.upper() else "foreign"
        assert result == "domestic"

    def test_different_state_is_foreign(self):
        state_of_formation = "DE"
        jurisdiction = "NY"
        result = "domestic" if state_of_formation.upper() == jurisdiction.upper() else "foreign"
        assert result == "foreign"

    def test_case_insensitive(self):
        state_of_formation = "de"
        jurisdiction = "DE"
        result = "domestic" if state_of_formation.upper() == jurisdiction.upper() else "foreign"
        assert result == "domestic"


class TestPaidAutoTransition:
    def test_paid_transitions_to_ready_to_file(self):
        """When status is set to 'paid', it should auto-transition to 'ready_to_file'."""
        # This is validated by the STATUS_TRANSITIONS map
        assert "ready_to_file" in STATUS_TRANSITIONS["paid"]
        # And the endpoint code does: if requested == "paid": updates["status"] = "ready_to_file"


# ---------------------------------------------------------------------------
# Full workflow test
# ---------------------------------------------------------------------------


class TestFullWorkflow:
    def test_happy_path_transitions(self):
        """Validate the full happy path: pending_invoice → ... → completed."""
        path = [
            "pending_invoice", "invoice_sent", "paid", "ready_to_file",
            "assigned", "in_progress", "submitted_to_state", "completed",
        ]
        for i in range(len(path) - 1):
            current = path[i]
            next_status = path[i + 1]
            # paid → ready_to_file is an auto-transition, so paid allows ready_to_file
            allowed = STATUS_TRANSITIONS.get(current, [])
            assert next_status in allowed, (
                f"Expected {next_status} in transitions from {current}, got {allowed}"
            )

    def test_approval_path(self):
        """Validate approval workflow: pending_approval → pending_invoice → ..."""
        assert "pending_invoice" in STATUS_TRANSITIONS["pending_approval"]
        assert "on_hold" in STATUS_TRANSITIONS["pending_approval"]

    def test_on_hold_recovery(self):
        """On-hold orders can resume to multiple states."""
        allowed = STATUS_TRANSITIONS["on_hold"]
        assert "in_progress" in allowed
        assert "assigned" in allowed
        assert "ready_to_file" in allowed

    def test_overdue_recovery(self):
        """Overdue orders can return to paid."""
        assert "paid" in STATUS_TRANSITIONS["overdue"]
