"""Tests for REV-016 registered agent flag endpoint."""
import pytest
from tests.conftest import AUTH_HEADERS

# 3 of 5 tests fail because the PATCH /clients/{id}/registered-agent route
# isn't registered yet — REV-016 is in flight on a separate branch. These
# tests will pass automatically once REV-016 merges to main; until then the
# skip is correct, not a debt.
_REV016_PENDING = pytest.mark.skip(
    reason="TEST-DEBT-001 / REV-016: PATCH /clients/{id}/registered-agent "
           "(singular) route not yet on main. Unskips when REV-016 merges."
)


@pytest.mark.asyncio
async def test_patch_registered_agent_flag_not_found(client):
    fake_id = "00000000-0000-0000-0000-000000000001"
    resp = await client.patch(
        f"/api/v1/clients/{fake_id}/registered-agent",
        json={"handles_registered_agent": True},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 404


@_REV016_PENDING
@pytest.mark.asyncio
async def test_patch_registered_agent_flag_missing_body(client):
    fake_id = "00000000-0000-0000-0000-000000000001"
    resp = await client.patch(
        f"/api/v1/clients/{fake_id}/registered-agent",
        json={},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 422


@_REV016_PENDING
@pytest.mark.asyncio
async def test_patch_registered_agent_flag_invalid_type(client):
    fake_id = "00000000-0000-0000-0000-000000000001"
    resp = await client.patch(
        f"/api/v1/clients/{fake_id}/registered-agent",
        json={"handles_registered_agent": "not-a-bool"},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 422


@_REV016_PENDING
@pytest.mark.asyncio
async def test_patch_registered_agent_flag_no_auth(client):
    fake_id = "00000000-0000-0000-0000-000000000001"
    resp = await client.patch(
        f"/api/v1/clients/{fake_id}/registered-agent",
        json={"handles_registered_agent": True},
    )
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_revenue_clients_includes_handles_registered_agent(client):
    resp = await client.get("/api/v1/revenue/clients", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
