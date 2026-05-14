"""Tests for REV-010 relationship owner assignment endpoints."""
import pytest
from tests.conftest import AUTH_HEADERS


@pytest.mark.asyncio
async def test_list_ease_team_members(client):
    resp = await client.get("/api/v1/admin/team-members", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    # Endpoint returns a paginated_response wrapper, not a flat list.
    assert "items" in data
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_patch_relationship_owner_not_found(client):
    fake_id = "00000000-0000-0000-0000-000000000001"
    resp = await client.patch(
        f"/api/v1/clients/{fake_id}/relationship-owner",
        json={"owner_id": None},
        headers=AUTH_HEADERS,
    )
    # Client doesn't exist in test DB → 404
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_patch_relationship_owner_bad_owner(client):
    fake_client = "00000000-0000-0000-0000-000000000001"
    fake_owner = "00000000-0000-0000-0000-000000000099"
    resp = await client.patch(
        f"/api/v1/clients/{fake_client}/relationship-owner",
        json={"owner_id": fake_owner},
        headers=AUTH_HEADERS,
    )
    # Owner not found as EASE team → 400
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_patch_relationship_owner_clear(client):
    """Sending null owner_id should attempt to clear (404 since no client in test DB)."""
    fake_id = "00000000-0000-0000-0000-000000000001"
    resp = await client.patch(
        f"/api/v1/clients/{fake_id}/relationship-owner",
        json={"owner_id": None},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_revenue_clients_endpoint(client):
    resp = await client.get("/api/v1/revenue/clients", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
    assert "total" in data
