"""Comprehensive tests for the deadline calculation engine.

Tests every filing pattern type and every special-handling state listed in
the Elite RA Module spec (Section 3.4 / 3.7).  Minimum 30 test cases.

All tests are *unit* tests — they mock the DB layer so no database is required.
"""
from __future__ import annotations

import pytest
from datetime import date, timedelta
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.deadline_engine import (
    DeadlineResult,
    calculate_next_deadline,
    calculate_all_upcoming_deadlines,
    _anniversary_deadline,
    _anniversary_month_end_deadline,
    _anniversary_month_prior_end_deadline,
    _fixed_date_deadline,
    _fiscal_year_deadline,
    _adjust_biennial,
    _adjust_decennial,
    _safe_date,
)


# ---------------------------------------------------------------------------
# Helpers — fake DB row factory
# ---------------------------------------------------------------------------

def _make_row(
    state: str = "XX",
    state_abbrev: str = "XX",
    llc_no_report: bool = False,
    llc_due_date_pattern: str | None = "anniversary",
    llc_frequency: str | None = "Annual",
    llc_fixed_month: int | None = None,
    llc_fixed_day: int | None = None,
    llc_biennial_parity: str | None = None,
    llc_dom_fee: float | None = 50.0,
    llc_for_fee: float | None = 50.0,
    corp_no_report: bool = False,
    corp_due_date_pattern: str | None = "anniversary",
    corp_frequency: str | None = "Annual",
    corp_fixed_month: int | None = None,
    corp_fixed_day: int | None = None,
    corp_biennial_parity: str | None = None,
    corp_dom_fee: float | None = 100.0,
    corp_for_fee: float | None = 100.0,
    deadline_notes: str | None = None,
    fiscal_year_months_after: int = 4,
    fiscal_year_fixed_day: int = 15,
    grace_period_days: int = 0,
    revenue_based_fee: bool = False,
    deleted_at=None,
) -> dict:
    return {
        "state": state,
        "state_abbrev": state_abbrev,
        "llc_no_report": llc_no_report,
        "llc_due_date_pattern": llc_due_date_pattern,
        "llc_frequency": llc_frequency,
        "llc_fixed_month": llc_fixed_month,
        "llc_fixed_day": llc_fixed_day,
        "llc_biennial_parity": llc_biennial_parity,
        "llc_dom_fee": llc_dom_fee,
        "llc_for_fee": llc_for_fee,
        "corp_no_report": corp_no_report,
        "corp_due_date_pattern": corp_due_date_pattern,
        "corp_frequency": corp_frequency,
        "corp_fixed_month": corp_fixed_month,
        "corp_fixed_day": corp_fixed_day,
        "corp_biennial_parity": corp_biennial_parity,
        "corp_dom_fee": corp_dom_fee,
        "corp_for_fee": corp_for_fee,
        "deadline_notes": deadline_notes,
        "fiscal_year_months_after": fiscal_year_months_after,
        "fiscal_year_fixed_day": fiscal_year_fixed_day,
        "grace_period_days": grace_period_days,
        "revenue_based_fee": revenue_based_fee,
        "deleted_at": deleted_at,
    }


def _mock_db(row: dict | None):
    """Return a mock AsyncSession whose execute().mappings().first() returns *row*."""
    db = AsyncMock()
    mapping_mock = MagicMock()
    mapping_mock.first.return_value = row
    result_mock = MagicMock()
    result_mock.mappings.return_value = mapping_mock
    db.execute.return_value = result_mock
    return db


# ===================================================================
# PURE HELPER TESTS
# ===================================================================

class TestSafeDate:
    def test_normal(self):
        assert _safe_date(2026, 3, 15) == date(2026, 3, 15)

    def test_clamps_day(self):
        # Feb 30 → Feb 28 (non-leap)
        assert _safe_date(2027, 2, 30) == date(2027, 2, 28)

    def test_leap_year(self):
        assert _safe_date(2028, 2, 29) == date(2028, 2, 29)


class TestAnniversaryDeadline:
    def test_future_this_year(self):
        formation = date(2020, 8, 15)
        current = date(2026, 3, 1)
        assert _anniversary_deadline(formation, current) == date(2026, 8, 15)

    def test_past_this_year_rolls_to_next(self):
        formation = date(2020, 2, 10)
        current = date(2026, 3, 1)
        assert _anniversary_deadline(formation, current) == date(2027, 2, 10)

    def test_today_is_anniversary_rolls(self):
        formation = date(2020, 3, 1)
        current = date(2026, 3, 1)
        # Due date == current_date → treated as past, rolls
        assert _anniversary_deadline(formation, current) == date(2027, 3, 1)

    def test_feb_29_formation_non_leap(self):
        formation = date(2020, 2, 29)
        current = date(2027, 1, 1)
        # 2027 is not leap → clamps to Feb 28
        assert _anniversary_deadline(formation, current) == date(2027, 2, 28)


class TestAnniversaryMonthEndDeadline:
    def test_future_month(self):
        formation = date(2020, 9, 12)
        current = date(2026, 3, 1)
        assert _anniversary_month_end_deadline(formation, current) == date(2026, 9, 30)

    def test_past_month_rolls(self):
        formation = date(2020, 1, 15)
        current = date(2026, 3, 1)
        assert _anniversary_month_end_deadline(formation, current) == date(2027, 1, 31)


class TestAnniversaryMonthPriorEndDeadline:
    def test_basic(self):
        # Formation in March → prior month is February
        formation = date(2020, 3, 15)
        current = date(2026, 1, 1)
        assert _anniversary_month_prior_end_deadline(formation, current) == date(2026, 2, 28)

    def test_january_formation_wraps_to_december(self):
        formation = date(2020, 1, 15)
        current = date(2026, 1, 1)
        # Prior month is December
        assert _anniversary_month_prior_end_deadline(formation, current).month == 12


class TestFixedDateDeadline:
    def test_future(self):
        assert _fixed_date_deadline(date(2026, 3, 1), 5, 1) == date(2026, 5, 1)

    def test_past_rolls(self):
        assert _fixed_date_deadline(date(2026, 6, 1), 5, 1) == date(2027, 5, 1)

    def test_none_when_missing(self):
        assert _fixed_date_deadline(date(2026, 1, 1), None, None) is None


class TestFiscalYearDeadline:
    def test_nc_fy_dec(self):
        # NC: 15th of 4th month after FY end (Dec) → April 15
        d = _fiscal_year_deadline(date(2026, 1, 1), 12, 4, 15)
        assert d == date(2026, 4, 15)

    def test_nc_fy_jun(self):
        # FY end June + 4 months → October 15
        d = _fiscal_year_deadline(date(2026, 1, 1), 6, 4, 15)
        assert d == date(2026, 10, 15)

    def test_rolls_when_past(self):
        d = _fiscal_year_deadline(date(2026, 5, 1), 12, 4, 15)
        # April 15 already passed → next year
        assert d == date(2027, 4, 15)


class TestAdjustBiennial:
    def test_even_parity(self):
        d = _adjust_biennial(date(2027, 4, 1), date(2020, 1, 1), "even")
        assert d.year == 2028

    def test_odd_parity(self):
        d = _adjust_biennial(date(2026, 4, 1), date(2020, 1, 1), "odd")
        assert d.year == 2027

    def test_formation_year_parity(self):
        # Formation 2019 (odd) → deadline should be in odd year
        d = _adjust_biennial(date(2026, 6, 1), date(2019, 5, 1), "formation_year")
        assert d.year % 2 == 1  # odd
        assert d.year == 2027

    def test_no_parity_uses_formation(self):
        # Formation 2020 (even) → deadline should stay even
        d = _adjust_biennial(date(2026, 6, 1), date(2020, 5, 1), None)
        assert d.year == 2026

    def test_no_parity_adjusts_odd_formation(self):
        d = _adjust_biennial(date(2026, 6, 1), date(2021, 5, 1), None)
        assert d.year == 2027


class TestAdjustDecennial:
    def test_exact_decade(self):
        d = _adjust_decennial(date(2030, 6, 30), date(2020, 3, 1))
        assert d == date(2030, 6, 30)

    def test_not_decade_advances(self):
        d = _adjust_decennial(date(2027, 6, 30), date(2020, 3, 1))
        assert d == date(2030, 6, 30)


# ===================================================================
# INTEGRATION-STYLE TESTS (with mocked DB)
# ===================================================================

class TestCalculateNextDeadlinePatterns:
    """Test each filing_pattern via the main function with mocked DB."""

    @pytest.mark.asyncio
    async def test_anniversary_pattern(self):
        """Oregon-style: anniversary of formation date."""
        row = _make_row(
            state="Oregon", state_abbrev="OR",
            llc_due_date_pattern="anniversary", llc_frequency="Annual",
            llc_dom_fee=100,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="OR", entity_type="llc",
            formation_date=date(2020, 7, 15), current_date=date(2026, 3, 1),
        )
        assert result is not None
        assert result.due_date == date(2026, 7, 15)
        assert result.filing_pattern == "anniversary"
        assert result.state_fee == Decimal("100")
        assert result.is_overdue is False
        assert result.days_until_due > 0

    @pytest.mark.asyncio
    async def test_anniversary_month_end_pattern(self):
        """California Corp style: last day of formation month."""
        row = _make_row(
            state="Idaho", state_abbrev="ID",
            llc_due_date_pattern="anniversary_month_end", llc_frequency="Annual",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="ID", entity_type="llc",
            formation_date=date(2020, 6, 10), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2026, 6, 30)

    @pytest.mark.asyncio
    async def test_fixed_date_pattern(self):
        """Florida style: May 1."""
        row = _make_row(
            state="Florida", state_abbrev="FL",
            llc_due_date_pattern="fixed_date", llc_fixed_month=5, llc_fixed_day=1,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2026, 5, 1)
        assert result.filing_pattern == "fixed_date"

    @pytest.mark.asyncio
    async def test_fiscal_year_based_pattern(self):
        """North Carolina style: 15th of 4th month after FY end."""
        row = _make_row(
            state="North Carolina", state_abbrev="NC",
            llc_due_date_pattern="fiscal_year_based",
            fiscal_year_months_after=4, fiscal_year_fixed_day=15,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="NC", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            fiscal_year_end_month=12,
        )
        assert result.due_date == date(2026, 4, 15)

    @pytest.mark.asyncio
    async def test_fiscal_year_raises_without_fy_month(self):
        """Must raise ValueError when fiscal_year_end_month is None."""
        row = _make_row(
            state="North Carolina", state_abbrev="NC",
            llc_due_date_pattern="fiscal_year_based",
        )
        db = _mock_db(row)
        with pytest.raises(ValueError, match="fiscal year end month is required"):
            await calculate_next_deadline(
                db, state_code="NC", entity_type="llc",
                formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            )

    @pytest.mark.asyncio
    async def test_anniversary_month_prior_end_pattern(self):
        """New Jersey style: end of month before anniversary."""
        row = _make_row(
            state="New Jersey", state_abbrev="NJ",
            llc_due_date_pattern="anniversary_month_prior_end",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="NJ", entity_type="llc",
            formation_date=date(2020, 5, 20), current_date=date(2026, 3, 1),
        )
        # Month before May = April, last day = April 30
        assert result.due_date == date(2026, 4, 30)

    @pytest.mark.asyncio
    async def test_biennial_pattern_with_fixed_date(self):
        """Iowa LLC style: biennial with fixed date April 1, odd years."""
        row = _make_row(
            state="Iowa", state_abbrev="IA",
            llc_due_date_pattern="biennial", llc_frequency="Biennial",
            llc_fixed_month=4, llc_fixed_day=1,
            llc_biennial_parity="odd",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="IA", entity_type="llc",
            formation_date=date(2019, 6, 1), current_date=date(2026, 5, 1),
        )
        # 2026 is even → odd parity → 2027
        assert result.due_date == date(2027, 4, 1)
        assert result.filing_frequency == "Biennial"


class TestCalculateNextDeadlineGracePeriod:
    @pytest.mark.asyncio
    async def test_grace_period_applied(self):
        row = _make_row(
            state="Florida", state_abbrev="FL",
            llc_due_date_pattern="fixed_date", llc_fixed_month=5, llc_fixed_day=1,
            grace_period_days=30,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result.grace_deadline == date(2026, 5, 31)

    @pytest.mark.asyncio
    async def test_just_before_due_date(self):
        """One day before due: not overdue, 1 day until due."""
        row = _make_row(
            state="Florida", state_abbrev="FL",
            llc_due_date_pattern="fixed_date", llc_fixed_month=5, llc_fixed_day=1,
            grace_period_days=30,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="FL", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 4, 30),
        )
        assert result.due_date == date(2026, 5, 1)
        assert result.grace_deadline == date(2026, 5, 31)
        assert result.is_overdue is False
        assert result.is_in_grace_period is False
        assert result.days_until_due == 1


class TestCalculateNextDeadlineDaysUntilDue:
    @pytest.mark.asyncio
    async def test_days_until_due_positive(self):
        row = _make_row(
            state="Oregon", state_abbrev="OR",
            llc_due_date_pattern="anniversary",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="OR", entity_type="llc",
            formation_date=date(2020, 6, 15), current_date=date(2026, 3, 1),
        )
        assert result.days_until_due == (date(2026, 6, 15) - date(2026, 3, 1)).days


# ===================================================================
# SPECIAL HANDLING STATE TESTS
# ===================================================================

class TestArizonaLLCNoReport:
    @pytest.mark.asyncio
    async def test_az_llc_returns_none(self):
        """Arizona LLCs have no annual report requirement."""
        db = _mock_db(None)  # Should never hit DB
        result = await calculate_next_deadline(
            db, state_code="AZ", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_az_corp_has_deadline(self):
        """Arizona Corps DO file."""
        row = _make_row(
            state="Arizona", state_abbrev="AZ",
            corp_due_date_pattern="anniversary", corp_dom_fee=45,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="AZ", entity_type="corporation",
            formation_date=date(2020, 8, 1), current_date=date(2026, 3, 1),
        )
        assert result is not None
        assert result.due_date == date(2026, 8, 1)


class TestOhioNoReport:
    @pytest.mark.asyncio
    async def test_oh_llc_returns_none(self):
        db = _mock_db(None)
        result = await calculate_next_deadline(
            db, state_code="OH", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_oh_corp_returns_none(self):
        db = _mock_db(None)
        result = await calculate_next_deadline(
            db, state_code="OH", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None


class TestOklahomaCorpNoReport:
    @pytest.mark.asyncio
    async def test_ok_corp_returns_none(self):
        db = _mock_db(None)
        result = await calculate_next_deadline(
            db, state_code="OK", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_ok_llc_has_deadline(self):
        row = _make_row(
            state="Oklahoma", state_abbrev="OK",
            llc_due_date_pattern="anniversary",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="OK", entity_type="llc",
            formation_date=date(2020, 6, 1), current_date=date(2026, 3, 1),
        )
        assert result is not None


class TestSouthCarolinaLLCNoReport:
    @pytest.mark.asyncio
    async def test_sc_llc_returns_none(self):
        db = _mock_db(None)
        result = await calculate_next_deadline(
            db, state_code="SC", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_sc_corp_has_deadline(self):
        row = _make_row(
            state="South Carolina", state_abbrev="SC",
            corp_due_date_pattern="anniversary",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="SC", entity_type="corporation",
            formation_date=date(2020, 9, 1), current_date=date(2026, 3, 1),
        )
        assert result is not None
        assert result.due_date == date(2026, 9, 1)


class TestCaliforniaBiennial:
    @pytest.mark.asyncio
    async def test_ca_llc_is_biennial(self):
        """California LLCs file biennially."""
        row = _make_row(
            state="California", state_abbrev="CA",
            llc_due_date_pattern="anniversary", llc_frequency="Annual",
            llc_dom_fee=20,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="CA", entity_type="llc",
            formation_date=date(2020, 7, 15), current_date=date(2026, 3, 1),
        )
        assert result.filing_frequency == "Biennial"
        # 2020 formation (even) → even years
        assert result.due_date.year % 2 == 0

    @pytest.mark.asyncio
    async def test_ca_corp_is_annual(self):
        row = _make_row(
            state="California", state_abbrev="CA",
            corp_due_date_pattern="anniversary", corp_frequency="Annual",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="CA", entity_type="corporation",
            formation_date=date(2020, 7, 15), current_date=date(2026, 3, 1),
        )
        assert result.filing_frequency == "Annual"
        assert result.due_date == date(2026, 7, 15)


class TestConnecticut:
    @pytest.mark.asyncio
    async def test_ct_llc_fixed_march_31(self):
        """Connecticut LLCs use fixed March 31."""
        row = _make_row(
            state="Connecticut", state_abbrev="CT",
            llc_due_date_pattern="anniversary", llc_dom_fee=80,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="CT", entity_type="llc",
            formation_date=date(2020, 8, 1), current_date=date(2026, 1, 1),
        )
        assert result.due_date == date(2026, 3, 31)
        assert result.filing_pattern == "fixed_date"

    @pytest.mark.asyncio
    async def test_ct_corp_uses_anniversary(self):
        row = _make_row(
            state="Connecticut", state_abbrev="CT",
            corp_due_date_pattern="anniversary", corp_dom_fee=150,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="CT", entity_type="corporation",
            formation_date=date(2020, 8, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2026, 8, 1)
        assert result.filing_pattern == "anniversary"


class TestMichigan:
    @pytest.mark.asyncio
    async def test_mi_llc_feb_15(self):
        row = _make_row(
            state="Michigan", state_abbrev="MI",
            llc_due_date_pattern="fixed_date", llc_dom_fee=25,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="MI", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2027, 2, 15)

    @pytest.mark.asyncio
    async def test_mi_corp_may_15(self):
        row = _make_row(
            state="Michigan", state_abbrev="MI",
            corp_due_date_pattern="fixed_date", corp_dom_fee=25,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="MI", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2026, 5, 15)


class TestNorthDakota:
    @pytest.mark.asyncio
    async def test_nd_llc_nov_15(self):
        row = _make_row(
            state="North Dakota", state_abbrev="ND",
            llc_due_date_pattern="fixed_date",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="ND", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2026, 11, 15)

    @pytest.mark.asyncio
    async def test_nd_domestic_corp_aug_1(self):
        row = _make_row(
            state="North Dakota", state_abbrev="ND",
            corp_due_date_pattern="fixed_date",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="ND", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
            domestic_or_foreign="DOMESTIC",
        )
        assert result.due_date == date(2026, 8, 1)

    @pytest.mark.asyncio
    async def test_nd_foreign_corp_may_15(self):
        row = _make_row(
            state="North Dakota", state_abbrev="ND",
            corp_due_date_pattern="fixed_date",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="ND", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
            domestic_or_foreign="FOREIGN",
        )
        assert result.due_date == date(2026, 5, 15)


class TestDelaware:
    @pytest.mark.asyncio
    async def test_de_llc_returns_none(self):
        """Delaware LLCs have no annual report (franchise tax only)."""
        db = _mock_db(None)
        result = await calculate_next_deadline(
            db, state_code="DE", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_de_domestic_corp_march_1(self):
        row = _make_row(
            state="Delaware", state_abbrev="DE",
            corp_due_date_pattern="fixed_date", corp_dom_fee=225,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="DE", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            domestic_or_foreign="DOMESTIC",
        )
        assert result.due_date == date(2026, 3, 1)

    @pytest.mark.asyncio
    async def test_de_foreign_corp_june_30(self):
        row = _make_row(
            state="Delaware", state_abbrev="DE",
            corp_due_date_pattern="fixed_date", corp_for_fee=125,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="DE", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            domestic_or_foreign="FOREIGN",
        )
        assert result.due_date == date(2026, 6, 30)
        assert result.state_fee == Decimal("125")


class TestMassachusettsCorp:
    @pytest.mark.asyncio
    async def test_ma_corp_fiscal_year_based(self):
        """Massachusetts Corps = 2.5 months after fiscal year end."""
        row = _make_row(
            state="Massachusetts", state_abbrev="MA",
            corp_due_date_pattern="anniversary", corp_dom_fee=125,
        )
        db = _mock_db(row)
        # FY end December → 3rd month (March) day 15
        result = await calculate_next_deadline(
            db, state_code="MA", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            fiscal_year_end_month=12,
        )
        assert result.due_date == date(2026, 3, 15)
        assert result.filing_pattern == "fiscal_year_based"

    @pytest.mark.asyncio
    async def test_ma_corp_raises_without_fy(self):
        row = _make_row(
            state="Massachusetts", state_abbrev="MA",
            corp_due_date_pattern="anniversary",
        )
        db = _mock_db(row)
        with pytest.raises(ValueError, match="fiscal year end month is required"):
            await calculate_next_deadline(
                db, state_code="MA", entity_type="corporation",
                formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
            )


class TestPennsylvania:
    @pytest.mark.asyncio
    async def test_pa_llc_sept_30(self):
        row = _make_row(
            state="Pennsylvania", state_abbrev="PA",
            llc_due_date_pattern="fixed_date", llc_dom_fee=7,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="PA", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date == date(2026, 9, 30)
        assert result.state_fee == Decimal("7")

    @pytest.mark.asyncio
    async def test_pa_corp_june_30_decennial(self):
        row = _make_row(
            state="Pennsylvania", state_abbrev="PA",
            corp_due_date_pattern="fixed_date", corp_dom_fee=70,
            corp_frequency="Annual",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="PA", entity_type="corporation",
            formation_date=date(2020, 3, 1), current_date=date(2026, 3, 1),
        )
        assert result.filing_frequency == "Decennial"
        # Formation 2020 → next decennial due 2030
        assert result.due_date == date(2030, 6, 30)


class TestIowaNebraska:
    @pytest.mark.asyncio
    async def test_ia_llc_biennial_odd_april_1(self):
        row = _make_row(
            state="Iowa", state_abbrev="IA",
            llc_due_date_pattern="biennial", llc_frequency="Biennial",
            llc_fixed_month=4, llc_fixed_day=1,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="IA", entity_type="llc",
            formation_date=date(2019, 6, 1), current_date=date(2026, 5, 1),
        )
        # Parity override = odd → 2027
        assert result.due_date == date(2027, 4, 1)

    @pytest.mark.asyncio
    async def test_ne_llc_biennial_odd_april_1(self):
        row = _make_row(
            state="Nebraska", state_abbrev="NE",
            llc_due_date_pattern="biennial", llc_frequency="Biennial",
            llc_fixed_month=4, llc_fixed_day=1,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="NE", entity_type="llc",
            formation_date=date(2019, 6, 1), current_date=date(2026, 5, 1),
        )
        assert result.due_date == date(2027, 4, 1)


class TestAlabama:
    @pytest.mark.asyncio
    async def test_al_llc_no_report(self):
        """Alabama — seed has no_report=true for LLCs."""
        row = _make_row(
            state="Alabama", state_abbrev="AL",
            llc_no_report=True, llc_dom_fee=50,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="AL", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_al_corp_no_report(self):
        """Alabama Corps also no_report in seed (revenue-based, handled externally)."""
        row = _make_row(
            state="Alabama", state_abbrev="AL",
            corp_no_report=True, corp_dom_fee=60,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="AL", entity_type="corporation",
            formation_date=date(2020, 1, 1), current_date=date(2026, 3, 1),
        )
        assert result is None


class TestWyomingBiennial:
    @pytest.mark.asyncio
    async def test_wy_llc_biennial_formation_parity(self):
        """Wyoming: biennial, parity matches formation year."""
        row = _make_row(
            state="Wyoming", state_abbrev="WY",
            llc_due_date_pattern="anniversary", llc_frequency="Annual",
        )
        db = _mock_db(row)
        # Formation 2019 (odd) → should file in odd years
        result = await calculate_next_deadline(
            db, state_code="WY", entity_type="llc",
            formation_date=date(2019, 8, 10), current_date=date(2026, 3, 1),
        )
        assert result.filing_frequency == "Biennial"
        assert result.due_date.year % 2 == 1  # odd like formation
        assert result.due_date == date(2027, 8, 10)

    @pytest.mark.asyncio
    async def test_wy_corp_biennial_even_formation(self):
        row = _make_row(
            state="Wyoming", state_abbrev="WY",
            corp_due_date_pattern="anniversary", corp_frequency="Annual",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="WY", entity_type="corporation",
            formation_date=date(2020, 5, 1), current_date=date(2026, 3, 1),
        )
        assert result.due_date.year % 2 == 0  # even like formation
        assert result.due_date == date(2026, 5, 1)


# ===================================================================
# EDGE CASES
# ===================================================================

class TestEdgeCases:
    @pytest.mark.asyncio
    async def test_no_state_rules_row(self):
        """Returns None when state not found in DB."""
        db = _mock_db(None)
        result = await calculate_next_deadline(
            db, state_code="ZZ", entity_type="llc",
            formation_date=date(2020, 1, 1), current_date=date(2026, 1, 1),
        )
        assert result is None

    @pytest.mark.asyncio
    async def test_fee_lookup_foreign(self):
        row = _make_row(
            state="Oregon", state_abbrev="OR",
            llc_due_date_pattern="anniversary",
            llc_dom_fee=100, llc_for_fee=275,
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="OR", entity_type="llc",
            formation_date=date(2020, 6, 1), current_date=date(2026, 3, 1),
            domestic_or_foreign="FOREIGN",
        )
        assert result.state_fee == Decimal("275")

    @pytest.mark.asyncio
    async def test_to_dict(self):
        row = _make_row(
            state="Oregon", state_abbrev="OR",
            llc_due_date_pattern="anniversary",
        )
        db = _mock_db(row)
        result = await calculate_next_deadline(
            db, state_code="OR", entity_type="llc",
            formation_date=date(2020, 6, 1), current_date=date(2026, 3, 1),
        )
        d = result.to_dict()
        assert isinstance(d["due_date"], str)
        assert isinstance(d["state_fee"], float)


# ===================================================================
# calculate_all_upcoming_deadlines
# ===================================================================

class TestCalculateAllUpcomingDeadlines:
    @pytest.mark.asyncio
    async def test_returns_within_window(self):
        """Integration-level mock for the batch function."""
        # Mock the RA services query
        svc_rows = [
            {
                "ra_service_id": "aaa-111",
                "entity_name": "TestCo",
                "entity_type": "LLC",
                "jurisdiction": "FL",
                "domestic_or_foreign": "DOMESTIC",
                "formation_date": date(2020, 1, 1),
                "fiscal_year_end_month": None,
            },
        ]
        state_row = _make_row(
            state="Florida", state_abbrev="FL",
            llc_due_date_pattern="fixed_date", llc_fixed_month=5, llc_fixed_day=1,
        )

        db = AsyncMock()
        # First call = RA services query, second call = state_rules
        svc_mapping = MagicMock()
        svc_mapping.all.return_value = svc_rows
        svc_result = MagicMock()
        svc_result.mappings.return_value = svc_mapping

        state_mapping = MagicMock()
        state_mapping.first.return_value = state_row
        state_result = MagicMock()
        state_result.mappings.return_value = state_mapping

        db.execute.side_effect = [svc_result, state_result]

        results = await calculate_all_upcoming_deadlines(
            db, client_id="client-123",
            lookahead_days=90, current_date=date(2026, 3, 1),
        )
        assert len(results) == 1
        assert results[0]["jurisdiction"] == "FL"
        assert results[0]["due_date"] == "2026-05-01"

    @pytest.mark.asyncio
    async def test_filters_outside_window(self):
        """Deadlines beyond the window are excluded."""
        svc_rows = [
            {
                "ra_service_id": "bbb-222",
                "entity_name": "FarCo",
                "entity_type": "LLC",
                "jurisdiction": "OR",
                "domestic_or_foreign": "DOMESTIC",
                "formation_date": date(2020, 11, 1),
                "fiscal_year_end_month": None,
            },
        ]
        state_row = _make_row(
            state="Oregon", state_abbrev="OR",
            llc_due_date_pattern="anniversary",
        )

        db = AsyncMock()
        svc_mapping = MagicMock()
        svc_mapping.all.return_value = svc_rows
        svc_result = MagicMock()
        svc_result.mappings.return_value = svc_mapping

        state_mapping = MagicMock()
        state_mapping.first.return_value = state_row
        state_result = MagicMock()
        state_result.mappings.return_value = state_mapping

        db.execute.side_effect = [svc_result, state_result]

        results = await calculate_all_upcoming_deadlines(
            db, client_id="client-123",
            lookahead_days=30, current_date=date(2026, 3, 1),
        )
        # Nov 1 is >30 days from March 1
        assert len(results) == 0

    @pytest.mark.asyncio
    async def test_skips_no_report_states(self):
        """OH entities should be excluded."""
        svc_rows = [
            {
                "ra_service_id": "ccc-333",
                "entity_name": "OhioCo",
                "entity_type": "LLC",
                "jurisdiction": "OH",
                "domestic_or_foreign": "DOMESTIC",
                "formation_date": date(2020, 1, 1),
                "fiscal_year_end_month": None,
            },
        ]

        db = AsyncMock()
        svc_mapping = MagicMock()
        svc_mapping.all.return_value = svc_rows
        svc_result = MagicMock()
        svc_result.mappings.return_value = svc_mapping

        db.execute.side_effect = [svc_result]

        results = await calculate_all_upcoming_deadlines(
            db, client_id="client-123",
            lookahead_days=365, current_date=date(2026, 3, 1),
        )
        assert len(results) == 0
