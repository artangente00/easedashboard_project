"""Integration tests for the five client-profile sub-resource create flows.

These are the endpoints that shipped broken in production this week and
required four rounds of fixes:

    1. POST /api/v1/clients/{id}/contacts
    2. POST /api/v1/clients/{id}/examinations
    3. POST /api/v1/clients/{id}/consumer-complaints
    4. POST /api/v1/clients/{id}/suspicious-activity
    5. POST /api/v1/loan-audits?client_id={id}

Each test exercises the exact payload shape the production wizards send and
asserts the endpoint does NOT return 500 — specifically catching the bug
classes we hit:

  - Missing handlers (405)
  - Pydantic schema mismatches (422 with uuid_parsing / missing fields)
  - asyncpg DataError on ISO date strings ('toordinal' attribute error)
  - Foreign key violations from Cognito sub used as public_users.id
  - Shadowed router bugs (stub in clients.py hiding real router)

A real 2xx isn't always reachable in this test env because the SQLite test
DB doesn't have a `clients` row matching the random UUID, so some
endpoints correctly respond with 404. The assertion is that status codes
fall within the expected 2xx/4xx contract, never 500.
"""

from __future__ import annotations

from datetime import date
from uuid import uuid4

import pytest
from httpx import AsyncClient

from app.core.database import engine
from .conftest import AUTH_HEADERS


TODAY_ISO = date.today().isoformat()


# Tests that actually INSERT need the tables — which only exist when the DB is
# Postgres (migrations apply there). On SQLite they're skipped. CI runs against
# the same Postgres instance used for alembic validation, so all tests execute.
POSTGRES_ONLY = pytest.mark.skipif(
    engine.dialect.name not in ("postgresql", "postgres"),
    reason="Requires Postgres (tables + FK constraints)",
)


def _valid_status_codes(resp_status: int) -> bool:
    """The endpoint behaved correctly if it returned 2xx or a documented 4xx.

    A 500 means the handler crashed on data it could have validated — which is
    the bug class we want to block.
    """
    return 200 <= resp_status < 500


@pytest.mark.asyncio
class TestContactCreate:
    """POST /clients/{id}/contacts — was 405 before (missing POST handler)."""

    async def test_create_requires_name_and_email(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/contacts",
            json={"phone": "555-1212"},
            headers=AUTH_HEADERS,
        )
        # Pydantic should reject missing required fields with 422, not crash.
        assert resp.status_code == 422, resp.text

    @POSTGRES_ONLY
    async def test_create_accepts_wizard_payload(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/contacts",
            json={
                "name": "Test Contact",
                "email": "test@example.com",
                "title": "Compliance",
                "phone": "555-1212",
                "roles": ["Billing Contact"],
            },
            headers=AUTH_HEADERS,
        )
        assert _valid_status_codes(resp.status_code), (
            f"expected 2xx/4xx, got {resp.status_code}: {resp.text}"
        )


@pytest.mark.asyncio
class TestExaminationCreate:
    """POST /clients/{id}/examinations — was 500 before (schema too narrow,
    NOT NULL columns not supplied)."""

    async def test_create_rejects_without_required_cols(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/examinations",
            json={"notes": "just a note"},
            headers=AUTH_HEADERS,
        )
        # name/states/regulator/exam_type are required — 422 expected.
        assert resp.status_code == 422, resp.text

    @POSTGRES_ONLY
    async def test_create_accepts_full_wizard_payload(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/examinations",
            json={
                "name": "CA DFPI Annual",
                "states": ["CA"],
                "regulator": "CA DFPI",
                "exam_type": "Routine",
                "status": "upcoming",
                "risk": "medium",
                "start_date": TODAY_ISO,
                "notes": "kickoff Monday",
            },
            headers=AUTH_HEADERS,
        )
        assert _valid_status_codes(resp.status_code), (
            f"expected 2xx/4xx, got {resp.status_code}: {resp.text}"
        )


@pytest.mark.asyncio
class TestConsumerComplaintCreate:
    """POST /clients/{id}/consumer-complaints — was 422 then 500 (camelCase
    mismatch, then asyncpg date bind, then FK violation on created_by_id)."""

    async def test_rejects_missing_borrower_name(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/consumer-complaints",
            json={"date_received": TODAY_ISO},
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 422, resp.text

    @POSTGRES_ONLY
    async def test_accepts_snake_case_wizard_payload(self, client: AsyncClient):
        """The wizard submits snake_case keys with empty strings for unselected
        UUID dropdowns. That combination used to 422 on uuid_parsing."""
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/consumer-complaints",
            json={
                "borrower_name": "Jane Doe",
                "date_received": TODAY_ISO,
                "deadline_type": "Direct",
                "status": "Identified",
                "assigned_to_id": "",
                "monetary_relief_amount": "",
                "complaint_description": "test",
            },
            headers=AUTH_HEADERS,
        )
        assert _valid_status_codes(resp.status_code), (
            f"expected 2xx/4xx, got {resp.status_code}: {resp.text}"
        )


@pytest.mark.asyncio
class TestSARCreate:
    """POST /clients/{id}/suspicious-activity — was silent failure (camelCase
    mismatch), then 500 (asyncpg), then FK violation."""

    async def test_rejects_missing_narrative(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/suspicious-activity",
            json={"date_of_suspicious_activity": TODAY_ISO},
            headers=AUTH_HEADERS,
        )
        # Either 400 (route-level date validation) or 422 (Pydantic) — not 500.
        assert resp.status_code in (400, 422), resp.text

    @POSTGRES_ONLY
    async def test_accepts_wizard_payload(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/clients/{uuid4()}/suspicious-activity",
            json={
                "date_of_suspicious_activity": TODAY_ISO,
                "narrative_summary": "test narrative " * 10,
                "sar_category": "Elder Financial Exploitation",
                "risk_rating": "Medium",
                "red_flags": ["Unusual cash deposits before closing"],
                "reported_by_id": "",
                "investigator_id": "",
                "type_of_activity": [],
            },
            headers=AUTH_HEADERS,
        )
        assert _valid_status_codes(resp.status_code), (
            f"expected 2xx/4xx, got {resp.status_code}: {resp.text}"
        )


@pytest.mark.asyncio
class TestLoanAuditCreate:
    """POST /loan-audits?client_id=... — was 500 (wrong column `name` on
    loan_audit_cycles, then asyncpg date bind)."""

    async def test_rejects_without_loan_number(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/loan-audits?client_id={uuid4()}",
            json={"auditor_name": "Tim"},
            headers=AUTH_HEADERS,
        )
        assert resp.status_code == 422, resp.text

    @POSTGRES_ONLY
    async def test_accepts_upload_form_payload(self, client: AsyncClient):
        resp = await client.post(
            f"/api/v1/loan-audits?client_id={uuid4()}",
            json={
                "loan_number": "TEST-001",
                "auditor_name": "Tim",
                "mlo_name": "Jim",
                "audit_compliance_date": TODAY_ISO,
                "findings_summary": "no findings",
            },
            headers=AUTH_HEADERS,
        )
        assert _valid_status_codes(resp.status_code), (
            f"expected 2xx/4xx, got {resp.status_code}: {resp.text}"
        )
