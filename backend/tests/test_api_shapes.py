"""Test API response shapes are consistent."""
import pytest
from httpx import AsyncClient
from .conftest import AUTH_HEADERS

@pytest.mark.asyncio
async def test_clients_returns_paginated_shape(client: AsyncClient):
    resp = await client.get("/api/v1/clients", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "per_page" in data
    assert "total_pages" in data

@pytest.mark.asyncio
async def test_compliance_alerts_stats_shape(client: AsyncClient):
    resp = await client.get("/api/v1/compliance-alerts/stats", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert "total_alerts" in data
    assert "sent_successfully" in data

@pytest.mark.asyncio
async def test_training_overview_shape(client: AsyncClient):
    """Training overview requires auth (internal service key)."""
    resp = await client.get("/api/v1/training/overview", headers=AUTH_HEADERS)
    assert resp.status_code == 200
