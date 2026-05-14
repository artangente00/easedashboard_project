"""ERA-102: Tests for SoS Filings & Elite Pricing API.

Unit tests covering all 16 endpoints, edge cases for the fee lookup,
and validation logic. Uses mocked DB to avoid external dependencies.
"""
from __future__ import annotations

import math
import pytest
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

from app.api.v1.endpoints.sos_filings import (
    VALID_STATE_CODES,
    VALID_FILING_TYPES,
    JURISDICTION_LIST,
    STATE_NAMES,
    SosFilingCreate,
    SosFilingUpdate,
    ElitePricingUpdate,
    BulkImportRequest,
    BulkImportItem,
)


# ---------------------------------------------------------------------------
# Schema validation tests
# ---------------------------------------------------------------------------


class TestSosFilingCreateValidation:
    def test_valid_state_code(self):
        data = SosFilingCreate(
            state_code="AL", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
        )
        assert data.state_code == "AL"

    def test_state_code_uppercased(self):
        data = SosFilingCreate(
            state_code="al", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
        )
        assert data.state_code == "AL"

    def test_invalid_state_code_rejected(self):
        with pytest.raises(ValueError, match="Invalid state_code"):
            SosFilingCreate(
                state_code="XX", filing_type="amendment",
                entity_type_applicability="llc", domestic_foreign="domestic",
            )

    def test_valid_filing_type(self):
        data = SosFilingCreate(
            state_code="NY", filing_type="dissolution",
            entity_type_applicability="corporation", domestic_foreign="foreign",
        )
        assert data.filing_type == "dissolution"

    def test_filing_type_lowercased(self):
        data = SosFilingCreate(
            state_code="NY", filing_type="AMENDMENT",
            entity_type_applicability="llc", domestic_foreign="domestic",
        )
        assert data.filing_type == "amendment"

    def test_invalid_filing_type_rejected(self):
        with pytest.raises(ValueError, match="Invalid filing_type"):
            SosFilingCreate(
                state_code="NY", filing_type="bogus_type",
                entity_type_applicability="llc", domestic_foreign="domestic",
            )

    def test_negative_fee_rejected(self):
        with pytest.raises(ValueError, match="non-negative"):
            SosFilingCreate(
                state_code="CA", filing_type="amendment",
                entity_type_applicability="llc", domestic_foreign="domestic",
                fee_standard=-10.0,
            )

    def test_zero_fee_allowed(self):
        data = SosFilingCreate(
            state_code="CA", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
            fee_standard=0.0,
        )
        assert data.fee_standard == 0.0

    def test_none_fee_allowed(self):
        data = SosFilingCreate(
            state_code="CA", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
        )
        assert data.fee_standard is None


class TestElitePricingUpdateValidation:
    def test_negative_fee_rejected(self):
        with pytest.raises(ValueError, match="non-negative"):
            ElitePricingUpdate(fee_amount=-5.0)

    def test_valid_fee(self):
        data = ElitePricingUpdate(fee_amount=150.0)
        assert data.fee_amount == 150.0

    def test_partial_update(self):
        data = ElitePricingUpdate(notes="Updated notes")
        dumped = data.model_dump(exclude_unset=True)
        assert "notes" in dumped
        assert "fee_amount" not in dumped


# ---------------------------------------------------------------------------
# Constants tests
# ---------------------------------------------------------------------------


class TestConstants:
    def test_56_jurisdictions(self):
        assert len(JURISDICTION_LIST) == 56

    def test_56_state_codes(self):
        assert len(VALID_STATE_CODES) == 56

    def test_14_filing_types(self):
        assert len(VALID_FILING_TYPES) == 14

    def test_all_jurisdiction_codes_in_valid_set(self):
        for j in JURISDICTION_LIST:
            assert j["code"] in VALID_STATE_CODES

    def test_state_names_populated(self):
        assert STATE_NAMES["AL"] == "Alabama"
        assert STATE_NAMES["DC"] == "District of Columbia"
        assert STATE_NAMES["PR"] == "Puerto Rico"

    def test_territories_typed_correctly(self):
        territories = [j for j in JURISDICTION_LIST if j["type"] == "territory"]
        assert len(territories) == 5
        territory_codes = {t["code"] for t in territories}
        assert territory_codes == {"AS", "GU", "MP", "PR", "VI"}

    def test_dc_is_district(self):
        dc = [j for j in JURISDICTION_LIST if j["code"] == "DC"][0]
        assert dc["type"] == "district"


# ---------------------------------------------------------------------------
# Endpoint tests — list, get, CRUD
# ---------------------------------------------------------------------------


def _mock_db():
    """Create a mock async DB session.

    AsyncMock ensures db.execute() and db.commit() are awaitable and
    side_effect / return_value values are returned correctly.
    """
    db = MagicMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    return db


def _mock_user():
    """Create a mock CurrentUser."""
    user = MagicMock()
    user.sub = "test-user"
    user.is_team_member = True
    return user


def _make_filing_row(
    id="11111111-1111-1111-1111-111111111111",
    state_code="AL",
    filing_type="amendment",
    entity_type_applicability="llc",
    domestic_foreign="domestic",
    fee_standard=128.0,
    fee_expedited=216.0,
    fee_same_day=None,
    processing_days_standard=5,
    processing_days_expedited=3,
    processing_days_same_day=None,
    same_day_available=False,
    filing_method_online=True,
    filing_method_paper=True,
    filing_method_fax=False,
    no_filing_required=False,
    display_name=None,
    notes="Test notes",
    fee_notes=None,
    county_or_locality=None,
    is_active=True,
    deleted_at=None,
    **kwargs,
):
    return {
        "id": id,
        "state_code": state_code,
        "state_name": STATE_NAMES.get(state_code, state_code),
        "filing_type": filing_type,
        "entity_type_applicability": entity_type_applicability,
        "domestic_foreign": domestic_foreign,
        "fee_standard": Decimal(str(fee_standard)) if fee_standard is not None else None,
        "fee_expedited": Decimal(str(fee_expedited)) if fee_expedited is not None else None,
        "fee_same_day": Decimal(str(fee_same_day)) if fee_same_day is not None else None,
        "processing_days_standard": processing_days_standard,
        "processing_days_expedited": processing_days_expedited,
        "processing_days_same_day": processing_days_same_day,
        "same_day_available": same_day_available,
        "filing_method_online": filing_method_online,
        "filing_method_paper": filing_method_paper,
        "filing_method_fax": filing_method_fax,
        "no_filing_required": no_filing_required,
        "display_name": display_name,
        "notes": notes,
        "fee_notes": fee_notes,
        "county_or_locality": county_or_locality,
        "is_active": is_active,
        "deleted_at": deleted_at,
        **kwargs,
    }


class _MappingResult:
    """Helper to simulate SQLAlchemy result.mappings()."""

    def __init__(self, rows: list[dict]):
        self._rows = rows

    def all(self):
        return self._rows

    def first(self):
        return self._rows[0] if self._rows else None


class _ScalarResult:
    """Helper to simulate scalar_one()."""

    def __init__(self, value):
        self._value = value

    def scalar_one(self):
        return self._value

    def mappings(self):
        return _MappingResult([])


class _ExecuteResult:
    """Composite mock for execute() returns."""

    def __init__(self, rows=None, scalar=None, rowcount=0):
        self._rows = rows or []
        self._scalar = scalar
        self.rowcount = rowcount

    def mappings(self):
        return _MappingResult(self._rows)

    def scalar_one(self):
        return self._scalar

    def scalar(self):
        return self._scalar

    def first(self):
        return self._rows[0] if self._rows else None


# ---------------------------------------------------------------------------
# Fee lookup tests — the critical endpoint
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_lookup_standard_fee():
    """Standard lookup returns state_fee + elite_fee + total."""
    filing = _make_filing_row(fee_standard=128.0, fee_expedited=216.0)

    db = _mock_db()
    # First call: sos_filings lookup
    # Second call: elite_pricing lookup
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="standard", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["state_fee"] == 128.0
    assert result["elite_fee"] == 100.0
    assert result["total"] == 228.0
    assert result["data_status"] == "complete"
    assert result["no_filing_required"] is False
    assert len(result["speed_options"]) == 2


@pytest.mark.asyncio
async def test_lookup_expedited_fee():
    """Expedited tier selects fee_expedited."""
    filing = _make_filing_row(fee_standard=128.0, fee_expedited=216.0)

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="expedited", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["state_fee"] == 216.0
    assert result["total"] == 316.0


@pytest.mark.asyncio
async def test_lookup_same_day_fee():
    """Same-day tier selects fee_same_day when available."""
    filing = _make_filing_row(
        fee_standard=50.0, fee_expedited=100.0, fee_same_day=200.0,
        same_day_available=True,
        processing_days_same_day=0,
    )

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="same_day", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["state_fee"] == 200.0
    assert result["processing_days"] == 0
    assert len(result["speed_options"]) == 3


@pytest.mark.asyncio
async def test_lookup_zero_fee():
    """$0 state fee returns message."""
    filing = _make_filing_row(fee_standard=0.0, fee_expedited=None)

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="standard", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["state_fee"] == 0.0
    assert result["total"] == 100.0
    assert result["message"] == "No state fee required"


@pytest.mark.asyncio
async def test_lookup_no_filing_required():
    """No-filing-required flag returns special response."""
    filing = _make_filing_row(no_filing_required=True, notes="No annual report in this state")

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="OH", filing_type="llc_annual_report",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="standard", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["no_filing_required"] is True
    assert result["data_status"] == "complete"
    assert "No filing required" in result["message"]


@pytest.mark.asyncio
async def test_lookup_missing_data():
    """Missing data returns research_needed status."""
    db = _mock_db()
    # No rows found for either query (with and without county)
    db.execute.side_effect = [
        _ExecuteResult(rows=[]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AS", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="standard", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["data_status"] == "research_needed"


@pytest.mark.asyncio
async def test_lookup_invalid_state():
    """Invalid state code returns 400."""
    db = _mock_db()
    from app.api.v1.endpoints.sos_filings import fee_lookup
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await fee_lookup(
            state_code="XX", filing_type="amendment",
            entity_type="llc", domestic_foreign="domestic",
            speed_tier="standard", county=None,
            db=db, current_user=_mock_user(),
        )
    assert exc_info.value.status_code == 400


@pytest.mark.asyncio
async def test_lookup_county_dba():
    """County-level DBA lookup finds county-specific rule."""
    filing = _make_filing_row(
        filing_type="dba_trade_name",
        county_or_locality="Jefferson",
        fee_standard=25.0,
    )

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="dba_trade_name",
        entity_type="all", domestic_foreign="both",
        speed_tier="standard", county="Jefferson",
        db=db, current_user=_mock_user(),
    )

    assert result["state_fee"] == 25.0
    assert result["data_status"] == "complete"


@pytest.mark.asyncio
async def test_lookup_county_fallback_to_state():
    """County lookup falls back to state-level rule when no county match."""
    state_filing = _make_filing_row(
        filing_type="dba_trade_name",
        county_or_locality=None,
        fee_standard=50.0,
    )

    db = _mock_db()
    # First query (with county filter): no results
    # Second query (without county): state-level match
    db.execute.side_effect = [
        _ExecuteResult(rows=[]),
        _ExecuteResult(rows=[state_filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="dba_trade_name",
        entity_type="all", domestic_foreign="both",
        speed_tier="standard", county="UnknownCounty",
        db=db, current_user=_mock_user(),
    )

    assert result["state_fee"] == 50.0


@pytest.mark.asyncio
async def test_lookup_elite_fee_default():
    """When no elite_pricing row exists, uses default $100."""
    filing = _make_filing_row(fee_standard=50.0)

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[]),  # No elite pricing row
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="standard", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["elite_fee"] == 100.0
    assert result["total"] == 150.0


@pytest.mark.asyncio
async def test_lookup_filing_method_string():
    """Filing method combines available methods."""
    filing = _make_filing_row(
        filing_method_online=True,
        filing_method_paper=True,
        filing_method_fax=False,
    )

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[filing]),
        _ExecuteResult(rows=[{"fee_amount": Decimal("100.00")}]),
    ]

    from app.api.v1.endpoints.sos_filings import fee_lookup
    result = await fee_lookup(
        state_code="AL", filing_type="amendment",
        entity_type="llc", domestic_foreign="domestic",
        speed_tier="standard", county=None,
        db=db, current_user=_mock_user(),
    )

    assert result["filing_method"] == "online_or_paper"


# ---------------------------------------------------------------------------
# State filings endpoint test
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_get_state_filings_invalid_code():
    """Invalid state code returns 400."""
    db = _mock_db()
    from app.api.v1.endpoints.sos_filings import get_state_filings
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await get_state_filings("XX", db=db, current_user=_mock_user())
    assert exc_info.value.status_code == 400


@pytest.mark.asyncio
async def test_get_state_filings_summary():
    """State filings returns organized data with summary."""
    rows = [
        _make_filing_row(filing_type="amendment"),
        _make_filing_row(filing_type="amendment", entity_type_applicability="corporation"),
        _make_filing_row(filing_type="dissolution"),
    ]

    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=rows)

    from app.api.v1.endpoints.sos_filings import get_state_filings
    result = await get_state_filings("AL", db=db, current_user=_mock_user())

    assert result["state_code"] == "AL"
    assert result["state_name"] == "Alabama"
    assert result["summary"]["populated"] == 2  # amendment, dissolution
    assert result["summary"]["total_types"] == 14
    assert result["total_rules"] == 3
    assert "amendment" in result["filings_by_type"]
    assert len(result["filings_by_type"]["amendment"]) == 2


# ---------------------------------------------------------------------------
# GET single filing test
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_get_filing_not_found():
    """Missing filing returns 404."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[])

    from app.api.v1.endpoints.sos_filings import get_sos_filing
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await get_sos_filing(uuid4(), db=db, current_user=_mock_user())
    assert exc_info.value.status_code == 404


@pytest.mark.asyncio
async def test_get_filing_found():
    """Found filing returns dict."""
    filing = _make_filing_row()
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[filing])

    from app.api.v1.endpoints.sos_filings import get_sos_filing
    result = await get_sos_filing(uuid4(), db=db, current_user=_mock_user())
    assert result["state_code"] == "AL"
    assert result["filing_type"] == "amendment"


# ---------------------------------------------------------------------------
# Update filing test
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_update_filing_partial():
    """Partial update only sends changed fields."""
    updated_row = _make_filing_row(fee_standard=200.0)

    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[updated_row])

    from app.api.v1.endpoints.sos_filings import update_sos_filing
    data = SosFilingUpdate(fee_standard=200.0)
    result = await update_sos_filing(uuid4(), data, db=db, current_user=_mock_user())

    assert result["fee_standard"] == Decimal("200.0")
    db.commit.assert_called_once()


@pytest.mark.asyncio
async def test_update_filing_not_found():
    """Update nonexistent filing returns 404."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[])

    from app.api.v1.endpoints.sos_filings import update_sos_filing
    from fastapi import HTTPException
    data = SosFilingUpdate(fee_standard=200.0)

    with pytest.raises(HTTPException) as exc_info:
        await update_sos_filing(uuid4(), data, db=db, current_user=_mock_user())
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------------------------
# Delete filing test
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_delete_filing_success():
    """Soft delete sets deleted_at and is_active=false."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rowcount=1)

    from app.api.v1.endpoints.sos_filings import delete_sos_filing
    await delete_sos_filing(uuid4(), db=db, current_user=_mock_user())
    db.commit.assert_called_once()


@pytest.mark.asyncio
async def test_delete_filing_not_found():
    """Delete nonexistent filing returns 404."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rowcount=0)

    from app.api.v1.endpoints.sos_filings import delete_sos_filing
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await delete_sos_filing(uuid4(), db=db, current_user=_mock_user())
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------------------------
# Bulk import tests
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_bulk_import_creates_new():
    """Bulk import creates new records when none exist."""
    db = _mock_db()
    # For each item: check existing (none), then insert
    db.execute.side_effect = [
        _ExecuteResult(rows=[]),  # No existing row
        _ExecuteResult(rowcount=1),  # Insert
    ]

    from app.api.v1.endpoints.sos_filings import bulk_import_filings
    data = BulkImportRequest(items=[
        BulkImportItem(
            state_code="CA", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
            fee_standard=30.0,
        ),
    ])
    result = await bulk_import_filings(data, db=db, current_user=_mock_user())

    assert result["created"] == 1
    assert result["updated"] == 0
    assert result["errors"] == 0


@pytest.mark.asyncio
async def test_bulk_import_updates_existing():
    """Bulk import updates existing records."""
    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(rows=[{"id": str(uuid4())}]),  # Existing row found
        _ExecuteResult(rowcount=1),  # Update
    ]

    from app.api.v1.endpoints.sos_filings import bulk_import_filings
    data = BulkImportRequest(items=[
        BulkImportItem(
            state_code="CA", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
            fee_standard=50.0,
        ),
    ])
    result = await bulk_import_filings(data, db=db, current_user=_mock_user())

    assert result["created"] == 0
    assert result["updated"] == 1
    assert result["errors"] == 0


@pytest.mark.asyncio
async def test_bulk_import_with_errors():
    """Bulk import captures errors without stopping."""
    db = _mock_db()
    # First item: invalid state, will raise
    # Second item: valid
    db.execute.side_effect = [
        _ExecuteResult(rows=[]),  # Check existing for item 2
        _ExecuteResult(rowcount=1),  # Insert item 2
    ]

    from app.api.v1.endpoints.sos_filings import bulk_import_filings
    data = BulkImportRequest(items=[
        BulkImportItem(
            state_code="ZZ", filing_type="amendment",
            entity_type_applicability="llc", domestic_foreign="domestic",
        ),
        BulkImportItem(
            state_code="TX", filing_type="dissolution",
            entity_type_applicability="corporation", domestic_foreign="foreign",
        ),
    ])
    result = await bulk_import_filings(data, db=db, current_user=_mock_user())

    assert result["errors"] == 1
    assert result["created"] == 1
    assert len(result["error_details"]) == 1
    assert result["error_details"][0]["index"] == 0


# ---------------------------------------------------------------------------
# Elite pricing tests
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_list_elite_pricing():
    """List all pricing rules."""
    rows = [
        {"id": str(uuid4()), "service_type": "amendment", "fee_amount": Decimal("100.00")},
        {"id": str(uuid4()), "service_type": "dissolution", "fee_amount": Decimal("150.00")},
    ]

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(scalar=2),
        _ExecuteResult(rows=rows),
    ]

    from app.api.v1.endpoints.sos_filings import list_elite_pricing
    result = await list_elite_pricing(page=1, per_page=25, db=db, current_user=_mock_user())
    assert result["total"] == 2
    assert len(result["items"]) == 2


@pytest.mark.asyncio
async def test_get_pricing_for_service_found():
    """Get Elite fee for known service type."""
    row = {"id": str(uuid4()), "service_type": "amendment", "fee_amount": Decimal("125.00")}

    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[row])

    from app.api.v1.endpoints.sos_filings import get_pricing_for_service
    result = await get_pricing_for_service(filing_type="amendment", db=db, current_user=_mock_user())
    assert result["fee_amount"] == Decimal("125.00")


@pytest.mark.asyncio
async def test_get_pricing_for_service_default():
    """Unknown service type returns default $100."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[])

    from app.api.v1.endpoints.sos_filings import get_pricing_for_service
    result = await get_pricing_for_service(filing_type="unknown_type", db=db, current_user=_mock_user())
    assert result["fee_amount"] == 100.0
    assert result["is_default"] is True


@pytest.mark.asyncio
async def test_update_elite_pricing_not_found():
    """Update nonexistent pricing returns 404."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[])

    from app.api.v1.endpoints.sos_filings import update_elite_pricing
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc_info:
        await update_elite_pricing(uuid4(), ElitePricingUpdate(fee_amount=200.0), db=db, current_user=_mock_user())
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------------------------
# Volume discounts tests
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_list_volume_discounts():
    """List discount tiers ordered by min_entities."""
    rows = [
        {"id": str(uuid4()), "min_entities": 5, "max_entities": 9, "discount_percent": Decimal("10.00")},
        {"id": str(uuid4()), "min_entities": 10, "max_entities": 24, "discount_percent": Decimal("15.00")},
        {"id": str(uuid4()), "min_entities": 25, "max_entities": None, "discount_percent": Decimal("20.00")},
    ]

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(scalar=3),
        _ExecuteResult(rows=rows),
    ]

    from app.api.v1.endpoints.sos_filings import list_volume_discounts
    result = await list_volume_discounts(page=1, per_page=25, db=db, current_user=_mock_user())
    assert result["total"] == 3
    assert len(result["items"]) == 3
    assert result["items"][0]["discount_percent"] == Decimal("10.00")


# ---------------------------------------------------------------------------
# No-charge rules tests
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_list_no_charge_rules():
    """List all no-charge rules."""
    rows = [
        {"id": str(uuid4()), "billing_code": "COMP-ERROR", "scenario_name": "Company Error"},
        {"id": str(uuid4()), "billing_code": "COMP-REFERRAL", "scenario_name": "Referral Credit"},
    ]

    db = _mock_db()
    db.execute.side_effect = [
        _ExecuteResult(scalar=2),
        _ExecuteResult(rows=rows),
    ]

    from app.api.v1.endpoints.sos_filings import list_no_charge_rules
    result = await list_no_charge_rules(page=1, per_page=25, db=db, current_user=_mock_user())
    assert result["total"] == 2
    assert len(result["items"]) == 2


@pytest.mark.asyncio
async def test_update_no_charge_rule_not_found():
    """Update nonexistent no-charge rule returns 404."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[])

    from app.api.v1.endpoints.sos_filings import update_no_charge_rule
    from fastapi import HTTPException
    from app.api.v1.endpoints.sos_filings import NoChargeRuleUpdate

    with pytest.raises(HTTPException) as exc_info:
        await update_no_charge_rule(uuid4(), NoChargeRuleUpdate(scenario_name="New"), db=db, current_user=_mock_user())
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------------------------
# Jurisdictions test
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_list_jurisdictions():
    """Jurisdictions returns 56 entries with data status."""
    db = _mock_db()
    db.execute.return_value = _ExecuteResult(rows=[
        {"state_code": "AL", "filing_count": 5, "types_configured": 4, "last_verified": "2026-01-15"},
        {"state_code": "CA", "filing_count": 12, "types_configured": 10, "last_verified": "2026-02-20"},
    ])

    from app.api.v1.endpoints.sos_filings import list_jurisdictions
    result = await list_jurisdictions(db=db, current_user=_mock_user())

    assert len(result) == 56
    al = [j for j in result if j["code"] == "AL"][0]
    assert al["data_status"] == "partial"
    assert al["filing_count"] == 5
    assert al["types_configured"] == 4
    assert al["last_verified"] == "2026-01-15"

    wy = [j for j in result if j["code"] == "WY"][0]
    assert wy["data_status"] == "no_data"
    assert wy["filing_count"] == 0
    assert wy["types_configured"] == 0
    assert wy["last_verified"] is None
