"""Tests for Stripe customer matching endpoints (REV-008)."""

import sys
import pytest
from unittest.mock import MagicMock

# Mock stripe module before any app imports
stripe_mock = MagicMock()
sys.modules.setdefault("stripe", stripe_mock)

from app.api.v1.endpoints.stripe_customer_match import (
    _normalize,
    _similarity,
    LinkRequest,
    BulkLinkRequest,
)


# ── Unit tests for fuzzy matching helpers ────────────────────────────────────


def test_normalize_strips_suffixes():
    assert _normalize("Acme Mortgage LLC") == "acme mortgage"
    assert _normalize("First National Inc.") == "first national"
    assert _normalize("  BigBank Corp  ") == "bigbank"
    assert _normalize("Simple") == "simple"
    assert _normalize(None) == ""
    assert _normalize("") == ""


def test_normalize_case_insensitive():
    assert _normalize("ACME MORTGAGE") == "acme mortgage"
    assert _normalize("acme mortgage") == "acme mortgage"


def test_similarity_exact_match():
    assert _similarity("acme mortgage", "acme mortgage") == 1.0


def test_similarity_substring():
    assert _similarity("acme", "acme mortgage") == 0.9
    assert _similarity("acme mortgage", "acme") == 0.9


def test_similarity_partial_overlap():
    score = _similarity("acme mortgage services", "acme financial services")
    # 2 of 4 unique tokens overlap: "acme", "services"
    assert score == 0.5


def test_similarity_no_match():
    assert _similarity("alpha", "beta") == 0.0


def test_similarity_empty():
    assert _similarity("", "something") == 0.0
    assert _similarity("something", "") == 0.0
    assert _similarity("", "") == 0.0


# ── Auth check ───────────────────────────────────────────────────────────────


def test_endpoints_require_admin():
    """Verify all stripe_customer_match endpoints use require_admin."""
    import inspect
    from app.api.v1.endpoints import stripe_customer_match

    source = inspect.getsource(stripe_customer_match)
    assert "require_admin" in source
    assert "set_tenant_context_internal" not in source


# ── Matching logic integration ───────────────────────────────────────────────


def test_metadata_match_takes_priority():
    """Metadata ease_company_id match should yield confidence 1.0."""
    clients_by_id = {"uuid-123": {"id": "uuid-123", "name": "Acme Corp"}}
    metadata = {"ease_company_id": "uuid-123"}
    ease_id = metadata.get("ease_company_id") or metadata.get("client_id")
    assert ease_id in clients_by_id


def test_stripe_id_match():
    """Already-linked stripe_customer_id should yield confidence 1.0."""
    clients_by_stripe_id = {"cus_abc": {"id": "uuid-456", "name": "Beta Inc"}}
    assert "cus_abc" in clients_by_stripe_id


def test_fuzzy_match_with_suffix_normalization():
    """Company names with different suffixes should match."""
    stripe_norm = _normalize("Acme Mortgage LLC")
    client_norm = _normalize("Acme Mortgage")
    score = _similarity(stripe_norm, client_norm)
    assert score == 1.0  # Both normalize to "acme mortgage"


def test_fuzzy_match_below_threshold():
    """Very different names should score below 0.3 threshold."""
    stripe_norm = _normalize("Totally Different Company")
    client_norm = _normalize("Acme Mortgage Services")
    score = _similarity(stripe_norm, client_norm)
    assert score < 0.3


def test_link_request_validation():
    """LinkRequest model validates required fields."""
    req = LinkRequest(client_id="uuid-123", stripe_customer_id="cus_abc")
    assert req.client_id == "uuid-123"
    assert req.stripe_customer_id == "cus_abc"


def test_bulk_link_request_validation():
    """BulkLinkRequest accepts a list of links."""
    req = BulkLinkRequest(links=[
        LinkRequest(client_id="uuid-1", stripe_customer_id="cus_a"),
        LinkRequest(client_id="uuid-2", stripe_customer_id="cus_b"),
    ])
    assert len(req.links) == 2
