"""ERA-304: Tests for Billing Rules Engine.

Covers all 10 billing rules, admin overrides, determinism,
preview endpoint, and comp report.
"""
from __future__ import annotations

import pytest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from app.services.billing_rules import (
    apply_billing_rules,
    preview_billing_rules,
    get_comp_report,
    _recalculate_total,
)


# ── Fixtures ──────────────────────────────────────────────────────────


def _make_draft(**overrides) -> dict:
    """Build a minimal service order draft dict."""
    base = {
        "client_id": str(uuid4()),
        "filing_type": "amendment",
        "jurisdiction_code": "NY",
        "state_fee": 60.00,
        "elite_fee": 150.00,
        "discount_amount": 0,
        "discount_type": None,
        "discount_billing_code": None,
        "total_amount": 0,
        "requires_approval": False,
        "status": "pending_invoice",
        "notes": None,
        "batch_id": None,
    }
    base.update(overrides)
    return base


def _mock_db_no_results():
    """Create a mock DB that returns no rows for all queries."""
    db = AsyncMock()
    mock_result = MagicMock()
    mock_result.first.return_value = None
    mock_result.scalar_one.return_value = 0
    mock_result.scalar_one_or_none.return_value = 0
    mock_result.mappings.return_value.first.return_value = None
    mock_result.mappings.return_value.all.return_value = []
    db.execute.return_value = mock_result
    return db


def _mock_db_with_results(query_results: dict):
    """Create a mock DB that returns specific results based on query content.

    query_results: dict mapping substring of SQL → mock result behavior
    """
    db = AsyncMock()

    async def mock_execute(query, params=None):
        query_str = str(query.text) if hasattr(query, "text") else str(query)

        for key, config in query_results.items():
            if key in query_str:
                result = MagicMock()
                if "first" in config:
                    result.first.return_value = config["first"]
                else:
                    result.first.return_value = None

                if "scalar_one" in config:
                    result.scalar_one.return_value = config["scalar_one"]
                else:
                    result.scalar_one.return_value = 0

                if "scalar_one_or_none" in config:
                    result.scalar_one_or_none.return_value = config["scalar_one_or_none"]
                else:
                    result.scalar_one_or_none.return_value = 0

                if "mappings_first" in config:
                    result.mappings.return_value.first.return_value = config["mappings_first"]
                else:
                    result.mappings.return_value.first.return_value = None

                if "mappings_all" in config:
                    result.mappings.return_value.all.return_value = config["mappings_all"]
                else:
                    result.mappings.return_value.all.return_value = []

                return result

        # Default: no results
        result = MagicMock()
        result.first.return_value = None
        result.scalar_one.return_value = 0
        result.scalar_one_or_none.return_value = 0
        result.mappings.return_value.first.return_value = None
        result.mappings.return_value.all.return_value = []
        return result

    db.execute = mock_execute
    return db


# ── _recalculate_total ────────────────────────────────────────────────


class TestRecalculateTotal:
    def test_basic_calculation(self):
        draft = {"state_fee": 60, "elite_fee": 150, "discount_amount": 0}
        _recalculate_total(draft)
        assert draft["total_amount"] == 210.0

    def test_with_discount(self):
        draft = {"state_fee": 60, "elite_fee": 150, "discount_amount": 50}
        _recalculate_total(draft)
        assert draft["total_amount"] == 160.0

    def test_total_never_negative(self):
        draft = {"state_fee": 10, "elite_fee": 20, "discount_amount": 100}
        _recalculate_total(draft)
        assert draft["total_amount"] == 0

    def test_with_none_values(self):
        draft = {"state_fee": None, "elite_fee": None, "discount_amount": None}
        _recalculate_total(draft)
        assert draft["total_amount"] == 0

    def test_decimal_precision(self):
        draft = {"state_fee": 60.50, "elite_fee": 149.99, "discount_amount": 15.00}
        _recalculate_total(draft)
        assert draft["total_amount"] == 195.49


# ── Rule 1: COMP-ERROR ───────────────────────────────────────────────


class TestCompError:
    @pytest.mark.asyncio
    async def test_comp_error_waives_both_fees(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-ERROR",
            discount_amount=0,
            state_fee=60,
            elite_fee=150,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-ERROR"
        assert result["discount_amount"] == 210.0
        assert result["discount_type"] == "waiver"
        assert result["total_amount"] == 0
        assert len(result["applied_rules"]) == 1
        assert result["applied_rules"][0]["billing_code"] == "COMP-ERROR"
        assert result["applied_rules"][0]["waiver_type"] == "both"

    @pytest.mark.asyncio
    async def test_comp_error_with_zero_state_fee(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-ERROR",
            state_fee=0,
            elite_fee=150,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 150.0
        assert result["total_amount"] == 0


# ── Rule 2: COMP-REFERRAL ────────────────────────────────────────────


class TestCompReferral:
    @pytest.mark.asyncio
    async def test_referral_credit_capped_at_100(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-REFERRAL",
            discount_amount=200,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-REFERRAL"
        assert result["discount_amount"] == 100.0
        assert result["applied_rules"][0]["billing_code"] == "COMP-REFERRAL"

    @pytest.mark.asyncio
    async def test_referral_credit_under_cap(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-REFERRAL",
            discount_amount=50,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 50.0

    @pytest.mark.asyncio
    async def test_referral_defaults_to_cap_when_zero(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-REFERRAL",
            discount_amount=0,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 100.0


# ── Rule 3: COMP-BUNDLE-COA ──────────────────────────────────────────


class TestCompBundleCoa:
    @pytest.mark.asyncio
    async def test_coa_with_active_ra_waives_elite_fee(self):
        db = _mock_db_with_results({
            "service_orders": {"first": True},
        })
        draft = _make_draft(
            filing_type="change_of_agent",
            elite_fee=150,
            state_fee=25,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-BUNDLE-COA"
        assert result["discount_amount"] == 150.0
        assert result["discount_type"] == "waiver"
        assert result["total_amount"] == 25.0
        assert result["applied_rules"][0]["waiver_type"] == "elite_fee"

    @pytest.mark.asyncio
    async def test_coa_without_active_ra_no_discount(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            filing_type="change_of_agent",
            elite_fee=150,
            state_fee=25,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] is None
        assert result["discount_amount"] == 0
        assert result["total_amount"] == 175.0


# ── Rule 4: COMP-BUNDLE-COGS ─────────────────────────────────────────


class TestCompBundleCogs:
    @pytest.mark.asyncio
    async def test_cogs_with_fq_in_batch_waives_elite_fee(self):
        db = _mock_db_with_results({
            "foreign_qualification": {"first": True},
        })
        draft = _make_draft(
            filing_type="certificate_of_good_standing",
            elite_fee=100,
            state_fee=30,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-BUNDLE-COGS"
        assert result["discount_amount"] == 100.0
        assert result["total_amount"] == 30.0

    @pytest.mark.asyncio
    async def test_cogs_without_fq_no_discount(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            filing_type="certificate_of_good_standing",
            elite_fee=100,
            state_fee=30,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] is None
        assert result["total_amount"] == 130.0

    @pytest.mark.asyncio
    async def test_cogs_state_fee_still_applies(self):
        db = _mock_db_with_results({
            "foreign_qualification": {"first": True},
        })
        draft = _make_draft(
            filing_type="certificate_of_good_standing",
            elite_fee=100,
            state_fee=50,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 100.0
        assert result["total_amount"] == 50.0


# ── Rule 5: COMP-BUNDLE-AR ───────────────────────────────────────────


class TestCompBundleAr:
    @pytest.mark.asyncio
    async def test_ar_with_recent_ra_waives_elite_fee(self):
        db = _mock_db_with_results({
            "registered_agent": {"first": True},
        })
        draft = _make_draft(
            filing_type="corp_annual_report",
            elite_fee=125,
            state_fee=50,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-BUNDLE-AR"
        assert result["discount_amount"] == 125.0
        assert result["total_amount"] == 50.0

    @pytest.mark.asyncio
    async def test_llc_ar_also_qualifies(self):
        db = _mock_db_with_results({
            "registered_agent": {"first": True},
        })
        draft = _make_draft(
            filing_type="llc_annual_report",
            elite_fee=125,
            state_fee=40,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-BUNDLE-AR"

    @pytest.mark.asyncio
    async def test_ar_without_recent_ra_no_discount(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            filing_type="corp_annual_report",
            elite_fee=125,
            state_fee=50,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] is None
        assert result["total_amount"] == 175.0


# ── Rule 6: STD-ZEROFEE ──────────────────────────────────────────────


class TestStdZerofee:
    @pytest.mark.asyncio
    async def test_zero_state_fee_flagged(self):
        db = _mock_db_no_results()
        draft = _make_draft(state_fee=0, elite_fee=150)
        result = await apply_billing_rules(db, draft)

        assert result.get("zero_state_fee") is True
        rules = result["applied_rules"]
        zerofee_rules = [r for r in rules if r["billing_code"] == "STD-ZEROFEE"]
        assert len(zerofee_rules) == 1
        assert zerofee_rules[0]["discount_amount"] == 0

    @pytest.mark.asyncio
    async def test_zero_state_fee_does_not_prevent_volume_discount(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 7},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 5,
                    "max_entities": 9,
                    "discount_percent": Decimal("10"),
                },
            },
        })
        draft = _make_draft(state_fee=0, elite_fee=150)
        result = await apply_billing_rules(db, draft)

        assert result.get("zero_state_fee") is True
        assert result["discount_billing_code"] == "COMP-VOLUME"
        assert result["discount_amount"] == 15.0


# ── Rule 7: COMP-VOLUME ──────────────────────────────────────────────


class TestCompVolume:
    @pytest.mark.asyncio
    async def test_volume_discount_5_to_9_entities(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 7},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 5,
                    "max_entities": 9,
                    "discount_percent": Decimal("10"),
                },
            },
        })
        draft = _make_draft(elite_fee=200, state_fee=50)
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-VOLUME"
        assert result["discount_amount"] == 20.0
        assert result["discount_type"] == "percent"
        assert result["total_amount"] == 230.0
        assert "10% volume discount" in result["notes"]

    @pytest.mark.asyncio
    async def test_volume_discount_applies_to_elite_fee_only(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 12},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 10,
                    "max_entities": 24,
                    "discount_percent": Decimal("15"),
                },
            },
        })
        draft = _make_draft(elite_fee=200, state_fee=100)
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 30.0
        assert result["total_amount"] == 270.0

    @pytest.mark.asyncio
    async def test_volume_discount_under_5_entities_no_discount(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 3},
        })
        draft = _make_draft(elite_fee=200)
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] is None

    @pytest.mark.asyncio
    async def test_volume_discount_not_applied_when_bundle_active(self):
        """Bundle discount (COA) takes priority over volume discount."""
        db = _mock_db_with_results({
            "service_orders": {"first": True},
            "FROM entities": {"scalar_one_or_none": 10},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 10,
                    "max_entities": 24,
                    "discount_percent": Decimal("15"),
                },
            },
        })
        draft = _make_draft(
            filing_type="change_of_agent",
            elite_fee=150,
            state_fee=25,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-BUNDLE-COA"
        assert result["discount_amount"] == 150.0

    @pytest.mark.asyncio
    async def test_volume_discount_25_plus_entities(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 30},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 25,
                    "max_entities": None,
                    "discount_percent": Decimal("20"),
                },
            },
        })
        draft = _make_draft(elite_fee=200, state_fee=50)
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-VOLUME"
        assert result["discount_amount"] == 40.0
        assert "25+" in result["notes"]


# ── Rule 8: COMP-GOODWILL ────────────────────────────────────────────


class TestCompGoodwill:
    def _mock_db_eligible_goodwill(self):
        """Mock DB where client is 4 years old and has no prior goodwill this year."""
        four_years_ago = datetime.now(timezone.utc) - timedelta(days=365 * 4)
        return _mock_db_with_results({
            "SELECT created_at FROM clients": {
                "mappings_first": {"created_at": four_years_ago},
            },
            "discount_billing_code = 'COMP-GOODWILL'": {
                "first": None,
            },
        })

    @pytest.mark.asyncio
    async def test_goodwill_requires_approval(self):
        db = self._mock_db_eligible_goodwill()
        draft = _make_draft(
            discount_billing_code="COMP-GOODWILL",
            discount_amount=100,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-GOODWILL"
        assert result["requires_approval"] is True
        assert result["status"] == "pending_approval"
        assert result["discount_amount"] == 100.0
        assert result["applied_rules"][0]["approver_role"] == "manager"

    @pytest.mark.asyncio
    async def test_goodwill_capped_at_150(self):
        db = self._mock_db_eligible_goodwill()
        draft = _make_draft(
            discount_billing_code="COMP-GOODWILL",
            discount_amount=300,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 150.0

    @pytest.mark.asyncio
    async def test_goodwill_defaults_to_150_when_zero(self):
        db = self._mock_db_eligible_goodwill()
        draft = _make_draft(
            discount_billing_code="COMP-GOODWILL",
            discount_amount=0,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 150.0


# ── Rule 9: COMP-PROMO ───────────────────────────────────────────────


class TestCompPromo:
    @pytest.mark.asyncio
    async def test_promo_requires_director_approval(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-PROMO",
            discount_amount=75,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-PROMO"
        assert result["requires_approval"] is True
        assert result["status"] == "pending_approval"
        assert result["applied_rules"][0]["approver_role"] == "director"

    @pytest.mark.asyncio
    async def test_promo_preserves_discount_amount(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-PROMO",
            discount_amount=50,
            discount_type="percent",
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_amount"] == 50.0


# ── Rule 10: COMP-DISPUTE ────────────────────────────────────────────


class TestCompDispute:
    @pytest.mark.asyncio
    async def test_dispute_requires_manager_approval(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            discount_billing_code="COMP-DISPUTE",
            discount_amount=200,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-DISPUTE"
        assert result["requires_approval"] is True
        assert result["status"] == "pending_approval"
        assert result["applied_rules"][0]["approver_role"] == "manager"
        assert result["discount_amount"] == 200.0


# ── Admin override ────────────────────────────────────────────────────


class TestAdminOverride:
    @pytest.mark.asyncio
    async def test_admin_set_discount_not_overridden(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            filing_type="change_of_agent",
            discount_billing_code="CUSTOM-ADMIN",
            discount_amount=75,
            elite_fee=150,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "CUSTOM-ADMIN"
        assert result["discount_amount"] == 75
        assert result["applied_rules"][0]["source"] == "admin_override"
        assert result["total_amount"] == 135.0

    @pytest.mark.asyncio
    async def test_admin_override_skips_auto_detect(self):
        """Even if COA bundle would apply, admin override takes precedence."""
        db = _mock_db_with_results({
            "service_orders": {"first": True},
        })
        draft = _make_draft(
            filing_type="change_of_agent",
            discount_billing_code="SPECIAL-DEAL",
            discount_amount=50,
            elite_fee=150,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "SPECIAL-DEAL"
        assert result["discount_amount"] == 50


# ── Determinism ───────────────────────────────────────────────────────


class TestDeterminism:
    @pytest.mark.asyncio
    async def test_same_inputs_same_outputs(self):
        db = _mock_db_no_results()
        draft1 = _make_draft(state_fee=60, elite_fee=150)
        draft2 = _make_draft(
            client_id=draft1["client_id"],
            state_fee=60,
            elite_fee=150,
        )

        result1 = await apply_billing_rules(db, draft1)
        result2 = await apply_billing_rules(db, draft2)

        assert result1["total_amount"] == result2["total_amount"]
        assert result1["discount_amount"] == result2["discount_amount"]
        assert result1["discount_billing_code"] == result2["discount_billing_code"]

    @pytest.mark.asyncio
    async def test_no_rules_applied_returns_full_price(self):
        db = _mock_db_no_results()
        draft = _make_draft(state_fee=60, elite_fee=150)
        result = await apply_billing_rules(db, draft)

        assert result["total_amount"] == 210.0
        assert result["discount_amount"] == 0
        assert result["discount_billing_code"] is None

    @pytest.mark.asyncio
    async def test_applied_rules_always_present(self):
        db = _mock_db_no_results()
        draft = _make_draft()
        result = await apply_billing_rules(db, draft)

        assert "applied_rules" in result
        assert isinstance(result["applied_rules"], list)


# ── No DB side-effects ───────────────────────────────────────────────


class TestNoSideEffects:
    @pytest.mark.asyncio
    async def test_no_commit_called(self):
        db = _mock_db_no_results()
        draft = _make_draft()
        await apply_billing_rules(db, draft)

        db.commit.assert_not_awaited()

    @pytest.mark.asyncio
    async def test_no_insert_or_update(self):
        db = _mock_db_no_results()
        draft = _make_draft(
            filing_type="change_of_agent",
            discount_billing_code="COMP-ERROR",
        )
        await apply_billing_rules(db, draft)

        for call in db.execute.call_args_list:
            query_str = str(call[0][0])
            assert "INSERT" not in query_str.upper()
            assert "UPDATE" not in query_str.upper()
            assert "DELETE" not in query_str.upper()


# ── preview_billing_rules ─────────────────────────────────────────────


class TestPreviewBillingRules:
    @pytest.mark.asyncio
    async def test_preview_coa_detected(self):
        db = _mock_db_with_results({
            "service_orders": {"first": True},
            "elite_pricing": {
                "mappings_first": {"fee_amount": Decimal("150")},
            },
        })
        result = await preview_billing_rules(
            db,
            client_id=str(uuid4()),
            filing_type="change_of_agent",
            jurisdiction_code="NY",
        )

        assert any(r["billing_code"] == "COMP-BUNDLE-COA" for r in result["applicable_rules"])
        assert result["estimated_discount"] == 150.0

    @pytest.mark.asyncio
    async def test_preview_volume_tier(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 8},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 5,
                    "max_entities": 9,
                    "discount_percent": Decimal("10"),
                },
            },
            "elite_pricing": {
                "mappings_first": {"fee_amount": Decimal("200")},
            },
        })
        result = await preview_billing_rules(
            db,
            client_id=str(uuid4()),
            filing_type="amendment",
            jurisdiction_code="CA",
        )

        assert result["volume_tier"] is not None
        assert result["volume_tier"]["entity_count"] == 8
        assert result["volume_tier"]["discount_percent"] == 10.0
        assert result["estimated_discount"] == 20.0

    @pytest.mark.asyncio
    async def test_preview_no_rules(self):
        db = _mock_db_with_results({
            "elite_pricing": {
                "mappings_first": {"fee_amount": Decimal("100")},
            },
        })
        result = await preview_billing_rules(
            db,
            client_id=str(uuid4()),
            filing_type="amendment",
            jurisdiction_code="TX",
        )

        assert result["applicable_rules"] == []
        assert result["estimated_discount"] == 0
        assert result["volume_tier"] is None
        assert result["elite_fee"] == 100.0


# ── get_comp_report ───────────────────────────────────────────────────


class TestCompReport:
    @pytest.mark.asyncio
    async def test_report_aggregates_by_billing_code(self):
        db = _mock_db_with_results({
            "service_orders": {
                "mappings_all": [
                    {
                        "discount_billing_code": "COMP-BUNDLE-COA",
                        "order_count": 5,
                        "total_discount": Decimal("750"),
                        "avg_discount": Decimal("150"),
                        "min_discount": Decimal("100"),
                        "max_discount": Decimal("200"),
                    },
                    {
                        "discount_billing_code": "COMP-VOLUME",
                        "order_count": 10,
                        "total_discount": Decimal("300"),
                        "avg_discount": Decimal("30"),
                        "min_discount": Decimal("15"),
                        "max_discount": Decimal("40"),
                    },
                ],
            },
        })
        result = await get_comp_report(db, "2026-01-01", "2026-04-01")

        assert result["start_date"] == "2026-01-01"
        assert result["end_date"] == "2026-04-01"
        assert result["grand_total_discount"] == 1050.0
        assert result["grand_total_orders"] == 15
        assert len(result["categories"]) == 2
        assert result["categories"][0]["billing_code"] == "COMP-BUNDLE-COA"
        assert result["categories"][1]["billing_code"] == "COMP-VOLUME"

    @pytest.mark.asyncio
    async def test_report_empty_period(self):
        db = _mock_db_no_results()
        result = await get_comp_report(db, "2026-01-01", "2026-02-01")

        assert result["grand_total_discount"] == 0
        assert result["grand_total_orders"] == 0
        assert result["categories"] == []


# ── Edge cases ────────────────────────────────────────────────────────


class TestEdgeCases:
    @pytest.mark.asyncio
    async def test_coa_bundle_beats_volume_discount(self):
        """When COA bundle applies, volume discount should not also apply."""
        db = _mock_db_with_results({
            "service_orders": {"first": True},
            "FROM entities": {"scalar_one_or_none": 15},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 10,
                    "max_entities": 24,
                    "discount_percent": Decimal("15"),
                },
            },
        })
        draft = _make_draft(
            filing_type="change_of_agent",
            elite_fee=150,
            state_fee=25,
        )
        result = await apply_billing_rules(db, draft)

        # Only COA should apply, not volume
        codes = [r["billing_code"] for r in result["applied_rules"]]
        assert "COMP-BUNDLE-COA" in codes
        assert "COMP-VOLUME" not in codes

    @pytest.mark.asyncio
    async def test_filing_type_not_matching_any_rule(self):
        db = _mock_db_no_results()
        draft = _make_draft(filing_type="dissolution")
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] is None
        assert result["total_amount"] == 210.0

    @pytest.mark.asyncio
    async def test_volume_notes_appended_to_existing(self):
        db = _mock_db_with_results({
            "FROM entities": {"scalar_one_or_none": 6},
            "volume_discount_tiers": {
                "mappings_first": {
                    "min_entities": 5,
                    "max_entities": 9,
                    "discount_percent": Decimal("10"),
                },
            },
        })
        draft = _make_draft(elite_fee=200, notes="Existing note")
        result = await apply_billing_rules(db, draft)

        assert result["notes"].startswith("Existing note")
        assert "10% volume discount" in result["notes"]

    @pytest.mark.asyncio
    async def test_manual_comp_error_for_different_filing_type(self):
        """COMP-ERROR should work regardless of filing_type."""
        db = _mock_db_no_results()
        draft = _make_draft(
            filing_type="dissolution",
            discount_billing_code="COMP-ERROR",
            state_fee=100,
            elite_fee=200,
        )
        result = await apply_billing_rules(db, draft)

        assert result["discount_billing_code"] == "COMP-ERROR"
        assert result["discount_amount"] == 300.0
        assert result["total_amount"] == 0
