"""Tests for NMLS audit and backfill endpoints."""

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, MagicMock, patch

SERVICE_KEY = "test-service-key-12345"
AUTH_HEADERS = {"X-Service-Key": SERVICE_KEY}


def _make_mapping(data: dict):
    """Create a mock mapping row that supports dict() and key access."""
    m = MagicMock()
    m.__getitem__ = lambda self, k: data[k]
    m.keys.return_value = data.keys()
    m.values.return_value = data.values()
    m.items.return_value = data.items()
    # Support dict(r) conversion
    m.__iter__ = lambda self: iter(data)
    return m


class _MappingResult:
    """Mock for result.mappings().all()."""

    def __init__(self, rows: list[dict]):
        self._rows = rows

    def mappings(self):
        return self

    def all(self):
        return [_make_mapping(r) for r in self._rows]

    def scalar(self):
        return self._rows[0] if self._rows else None


class TestNmlsAudit:
    """Tests for GET /api/v1/admin/nmls-audit."""

    @pytest.mark.asyncio
    async def test_audit_returns_clients_with_nmls_status(self):
        """Audit endpoint returns client NMLS status with suggested backfill."""
        from app.api.v1.endpoints.nmls_audit import nmls_audit

        mock_db = AsyncMock()

        # First call: COUNT
        count_result = MagicMock()
        count_result.scalar.return_value = 2

        # Second call: main query
        audit_rows = [
            {
                "client_id": "aaa-111",
                "company_name": "Acme Mortgage",
                "nmls_id": "12345",
                "has_license_nmls": True,
                "suggested_nmls": "12345",
            },
            {
                "client_id": "bbb-222",
                "company_name": "Beta Lending",
                "nmls_id": None,
                "has_license_nmls": True,
                "suggested_nmls": "67890",
            },
        ]
        data_result = _MappingResult(audit_rows)

        mock_db.execute = AsyncMock(side_effect=[count_result, data_result])

        mock_user = MagicMock()
        mock_user.is_admin = True

        result = await nmls_audit(page=1, per_page=50, db=mock_db, current_user=mock_user)

        assert result["total"] == 2
        assert len(result["items"]) == 2
        assert result["items"][0]["company_name"] == "Acme Mortgage"
        assert result["items"][0]["nmls_id"] == "12345"
        assert result["items"][1]["nmls_id"] is None
        assert result["items"][1]["suggested_nmls"] == "67890"
        assert result["page"] == 1
        assert result["per_page"] == 50

    @pytest.mark.asyncio
    async def test_audit_pagination(self):
        """Audit respects page and per_page params."""
        from app.api.v1.endpoints.nmls_audit import nmls_audit

        mock_db = AsyncMock()

        count_result = MagicMock()
        count_result.scalar.return_value = 100

        data_result = _MappingResult([
            {
                "client_id": "ccc-333",
                "company_name": "Page 2 Client",
                "nmls_id": "99999",
                "has_license_nmls": True,
                "suggested_nmls": "99999",
            },
        ])

        mock_db.execute = AsyncMock(side_effect=[count_result, data_result])
        mock_user = MagicMock()

        result = await nmls_audit(page=2, per_page=10, db=mock_db, current_user=mock_user)

        assert result["total"] == 100
        assert result["page"] == 2
        assert result["per_page"] == 10

        # Verify OFFSET was passed correctly (page 2 * 10 per_page = offset 10)
        call_args = mock_db.execute.call_args_list[1]
        params = call_args[0][1] if len(call_args[0]) > 1 else call_args[1].get("parameters", {})
        assert params["limit"] == 10
        assert params["offset"] == 10

    @pytest.mark.asyncio
    async def test_audit_empty_result(self):
        """Audit returns empty when no clients exist."""
        from app.api.v1.endpoints.nmls_audit import nmls_audit

        mock_db = AsyncMock()

        count_result = MagicMock()
        count_result.scalar.return_value = 0

        data_result = _MappingResult([])

        mock_db.execute = AsyncMock(side_effect=[count_result, data_result])
        mock_user = MagicMock()

        result = await nmls_audit(page=1, per_page=50, db=mock_db, current_user=mock_user)

        assert result["total"] == 0
        assert result["items"] == []


class TestNmlsBackfill:
    """Tests for POST /api/v1/admin/nmls-audit/backfill."""

    @pytest.mark.asyncio
    async def test_backfill_copies_nmls_from_licenses(self):
        """Backfill copies license_number to clients.nmls_id when missing."""
        from app.api.v1.endpoints.nmls_audit import nmls_backfill

        mock_db = AsyncMock()

        # First call: find candidates
        candidates = _MappingResult([
            {
                "client_id": "aaa-111",
                "company_name": "Acme Mortgage",
                "license_number": "12345",
            },
            {
                "client_id": "bbb-222",
                "company_name": "Beta Lending",
                "license_number": "67890",
            },
        ])

        # Middle calls: UPDATE (one per candidate)
        update_result1 = MagicMock()
        update_result2 = MagicMock()

        # Last call: still_missing count
        still_missing_result = MagicMock()
        still_missing_result.scalar.return_value = 3

        mock_db.execute = AsyncMock(
            side_effect=[candidates, update_result1, update_result2, still_missing_result]
        )
        mock_db.commit = AsyncMock()
        mock_user = MagicMock()

        result = await nmls_backfill(db=mock_db, current_user=mock_user)

        assert result["backfilled"] == 2
        assert result["still_missing"] == 3
        assert len(result["details"]) == 2
        assert result["details"][0]["client_id"] == "aaa-111"
        assert result["details"][0]["nmls_id_applied"] == "12345"
        assert result["details"][1]["client_id"] == "bbb-222"
        assert result["details"][1]["nmls_id_applied"] == "67890"

        mock_db.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_backfill_nothing_to_backfill(self):
        """Backfill returns zero when all clients already have nmls_id."""
        from app.api.v1.endpoints.nmls_audit import nmls_backfill

        mock_db = AsyncMock()

        candidates = _MappingResult([])

        still_missing_result = MagicMock()
        still_missing_result.scalar.return_value = 0

        mock_db.execute = AsyncMock(side_effect=[candidates, still_missing_result])
        mock_db.commit = AsyncMock()
        mock_user = MagicMock()

        result = await nmls_backfill(db=mock_db, current_user=mock_user)

        assert result["backfilled"] == 0
        assert result["still_missing"] == 0
        assert result["details"] == []

    @pytest.mark.asyncio
    async def test_backfill_commits_transaction(self):
        """Backfill commits the database transaction after updates."""
        from app.api.v1.endpoints.nmls_audit import nmls_backfill

        mock_db = AsyncMock()

        candidates = _MappingResult([
            {
                "client_id": "aaa-111",
                "company_name": "Test Co",
                "license_number": "55555",
            },
        ])
        update_result = MagicMock()
        still_missing_result = MagicMock()
        still_missing_result.scalar.return_value = 5

        mock_db.execute = AsyncMock(side_effect=[candidates, update_result, still_missing_result])
        mock_db.commit = AsyncMock()
        mock_user = MagicMock()

        await nmls_backfill(db=mock_db, current_user=mock_user)

        mock_db.commit.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_backfill_skips_clients_with_existing_nmls(self):
        """Backfill SQL only targets clients where nmls_id IS NULL or empty."""
        from app.api.v1.endpoints.nmls_audit import nmls_backfill

        mock_db = AsyncMock()

        # The SQL query itself filters for NULL/empty nmls_id,
        # so an empty result means all clients already have nmls_id
        candidates = _MappingResult([])
        still_missing_result = MagicMock()
        still_missing_result.scalar.return_value = 0

        mock_db.execute = AsyncMock(side_effect=[candidates, still_missing_result])
        mock_db.commit = AsyncMock()
        mock_user = MagicMock()

        result = await nmls_backfill(db=mock_db, current_user=mock_user)

        assert result["backfilled"] == 0
        # Only 2 db.execute calls: candidate query + still_missing count (no UPDATEs)
        assert mock_db.execute.await_count == 2
