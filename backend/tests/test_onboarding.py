"""Integration tests for the onboarding wizard endpoints (Ships 1–6).

The onboarding wizard at web-app/components/onboarding/NewClientOnboardingWizard.tsx
calls these endpoints via the Next.js proxy:

    GET  /api/v1/clients/{id}/onboarding         — composite client read
    PUT  /api/v1/clients/{id}/onboarding         — per-step save dispatcher
    POST /api/v1/clients/{id}/onboarding/complete — activation gate
    GET  /api/v1/onboarding/catalog              — tier + à la carte rate card

These tests cover:

  - Auth + 4xx contracts (run under SQLite, fast)
  - Per-step persistence to the right columns/tables (POSTGRES_ONLY)
  - Activation gate logic (plan + overview + headquarters + primary contact)
  - The Ship 5 fix: control_persons writes `person_name`, not `full_name`
  - Notes-JSON migration: county/fiscal_year_end_day/no_* live on real columns
"""
from __future__ import annotations

from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import text

from app.core.database import engine
from .conftest import AUTH_HEADERS


POSTGRES_ONLY = pytest.mark.skipif(
    engine.dialect.name not in ("postgresql", "postgres"),
    reason="Requires Postgres (tables + RLS + check constraints)",
)


def _valid_status(code: int) -> bool:
    """2xx/4xx pass; 500 means the handler crashed on its own state."""
    return 200 <= code < 500


# ── Helpers ────────────────────────────────────────────────────────────


async def _mk_client(client: AsyncClient, name: str = "Test Co") -> str:
    """Create an onboarding-status client via the FastAPI POST /clients
    route. Goes through the proper request lifecycle (one session per
    request) so we don't trip the pool/loop crossing that direct
    `get_db()` access causes under pytest-asyncio."""
    resp = await client.post(
        "/api/v1/clients",
        json={
            # ClientBase schema requires company_name; the wizard later writes
            # `clients.name` via PUT step="overview". For test setup we just
            # need the row to exist.
            "company_name": name,
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code in (200, 201), f"Failed to create client: {resp.text}"
    return resp.json()["id"]


async def _read_client(client: AsyncClient, cid: str) -> dict:
    """Fetch the composite onboarding payload for assertions in tests
    that previously SELECT'd directly. Same data, via the API."""
    resp = await client.get(
        f"/api/v1/clients/{cid}/onboarding",
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


# ── Catalog endpoint ───────────────────────────────────────────────────


@pytest.mark.asyncio
async def test_catalog_requires_auth(client: AsyncClient):
    resp = await client.get("/api/v1/onboarding/catalog")
    # Without service key or JWT — 401 or 403.
    assert resp.status_code in (401, 403), resp.text


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_catalog_shape(client: AsyncClient):
    resp = await client.get("/api/v1/onboarding/catalog", headers=AUTH_HEADERS)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    # All six tiers present with prices.
    tier_keys = {t["key"] for t in body["tiers"]}
    assert tier_keys == {
        "launch", "grow", "scale", "thrive", "enterprise", "enterprise_plus"
    }
    for t in body["tiers"]:
        assert t["monthly_cents"] > 0
        assert isinstance(t["included_services"], list)
    # À la carte rate card has the band columns.
    assert body["alacarte"], "à la carte should not be empty"
    sample = body["alacarte"][0]
    assert "price_launch_grow" in sample
    assert "price_scale" in sample
    assert "price_thrive_ent" in sample
    # LO bands include the synthetic band-0 ("Not applicable").
    bands = [b["band"] for b in body["lo_bands"]]
    assert 0 in bands
    assert max(bands) == 7
    # Pipeline models + levels populated.
    assert len(body["pipeline_models"]) == 2
    assert len(body["pipeline_levels"]) == 4


# ── PUT shape / 4xx contracts ─────────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_put_unknown_client_returns_404(client: AsyncClient):
    resp = await client.put(
        f"/api/v1/clients/{uuid4()}/onboarding",
        json={"step": "overview", "data": {"legalName": "X"}},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 404, resp.text


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_put_unknown_step_returns_400(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "nonsense", "data": {}},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 400, resp.text


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_put_missing_step_field_returns_422(client: AsyncClient):
    resp = await client.put(
        f"/api/v1/clients/{uuid4()}/onboarding",
        json={"data": {"legalName": "X"}},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 422, resp.text


# ── GET composite shape ────────────────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_get_unknown_client_returns_404(client: AsyncClient):
    resp = await client.get(
        f"/api/v1/clients/{uuid4()}/onboarding",
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 404, resp.text


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_get_returns_composite_shape(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.get(
        f"/api/v1/clients/{cid}/onboarding",
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    # Top-level fields the wizard's resume flow consumes.
    expected_keys = {
        "id", "name", "status",
        "client_services", "client_service_levels",
        "company_licenses", "documents", "contacts",
        "branding", "people", "branches", "teams",
        "control_persons", "documentsNotAvailable",
        "engagement_type", "tier", "alacarte_band",
        "lo_band", "pipeline_mgmt_model", "pipeline_mgmt_level",
        "ein", "dba_name", "category",
        "no_branches", "no_dba_team", "no_corporate_team",
        "fiscal_year_end_month", "fiscal_year_end_day", "county",
    }
    missing = expected_keys - set(body.keys())
    assert not missing, f"GET response missing keys: {missing}"


# ── Plan step (Ship 2) ─────────────────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_plan_full_service_persists_tier_columns(
    client: AsyncClient
):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "plan",
            "data": {
                "engagementType": "full_service",
                "tier": "scale",
                "addOns": [],
                "loBand": 3,
                "preferredPartnerCredit": False,
            },
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text

    # Verify columns hold the right values.
    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text(
                "SELECT engagement_type, tier::text AS tier, alacarte_band, "
                "lo_band, monthly_subscription "
                "FROM clients WHERE id = :id"
            ),
            {"id": cid},
        )).first()
        break
    assert row.engagement_type == "full_service"
    assert row.tier == "SCALE"
    assert row.alacarte_band is None
    assert row.lo_band == 3
    assert float(row.monthly_subscription) == 2599.0


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_plan_alacarte_only_persists_band(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "plan",
            "data": {
                "engagementType": "alacarte_only",
                "alacarteBand": "scale",
                "addOns": [],
                "loBand": 0,
            },
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text(
                "SELECT engagement_type, tier::text AS tier, alacarte_band, "
                "monthly_subscription FROM clients WHERE id = :id"
            ),
            {"id": cid},
        )).first()
        break
    assert row.engagement_type == "alacarte_only"
    assert row.tier is None
    assert row.alacarte_band == "scale"
    # No tier base fee for à la carte engagement.
    assert float(row.monthly_subscription) == 0.0


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_plan_writes_contracted_lines(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "plan",
            "data": {
                "engagementType": "full_service",
                "tier": "launch",
                "addOns": [
                    {"serviceName": "Bond Audit", "qty": 1},
                    {"serviceName": "Marketing Audit – Social Media", "qty": 1},
                ],
            },
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    from app.core.database import get_db
    async for db in get_db():
        rows = (await db.execute(
            text(
                "SELECT service_name, is_contracted, billing_frequency, "
                "unit_price FROM client_service_levels WHERE client_id = :id"
            ),
            {"id": cid},
        )).fetchall()
        break
    # Filter to the rows the user actually picked — the auto_seed_client_service_levels
    # trigger pre-populates non-contracted rows for the full service catalog at
    # client creation, so checking `all(r.is_contracted for r in rows)` would
    # also flag those baseline rows.
    picked = {"Bond Audit", "Marketing Audit – Social Media"}
    contracted_picked = [r for r in rows if r.service_name in picked]
    names = {r.service_name for r in contracted_picked}
    assert "Bond Audit" in names
    assert "Marketing Audit – Social Media" in names
    assert all(r.is_contracted for r in contracted_picked)


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_plan_replaces_contracted_lines_only(
    client: AsyncClient
):
    """A second plan save should replace contracted rows, but `is_performing`
    rows (operational state) must survive."""
    cid = await _mk_client(client)
    from app.core.database import get_db
    async for db in get_db():
        # Flip a pre-seeded row (auto_seed_client_service_levels trigger
        # creates one per service at client creation) to is_performing=true.
        # The plan handler should NOT touch performing-only rows.
        await db.execute(
            text(
                """
                UPDATE client_service_levels
                SET is_performing = true, is_contracted = false
                WHERE client_id = :cid AND service_name = 'BSA/AML & OFAC Audit'
                """
            ),
            {"cid": cid},
        )
        await db.commit()
        break

    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "plan",
            "data": {
                "engagementType": "full_service",
                "tier": "launch",
                "addOns": [{"serviceName": "Bond Audit", "qty": 1}],
            },
        },
        headers=AUTH_HEADERS,
    )

    async for db in get_db():
        rows = (await db.execute(
            text(
                "SELECT service_name, is_contracted, is_performing "
                "FROM client_service_levels WHERE client_id = :cid "
                "ORDER BY service_name"
            ),
            {"cid": cid},
        )).fetchall()
        break
    by_name = {r.service_name: r for r in rows}
    # Performing-only row preserved.
    assert "BSA/AML & OFAC Audit" in by_name
    assert by_name["BSA/AML & OFAC Audit"].is_performing
    # New contracted row written.
    assert "Bond Audit" in by_name
    assert by_name["Bond Audit"].is_contracted


# ── Overview step (Ship 4) — proper columns, not notes JSON ───────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_overview_writes_proper_columns(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "overview",
            "data": {
                "legalName": "Acme Mortgage LLC",
                "entityType": "LLC",
                "stateOfFormation": "DE",
                "dateOfFormation": "2020-01-15",
                "fiscalYearEndMonth": "12",
                "fiscalYearEndDay": "31",
                "ein": "12-3456789",
                "dbaName": "Acme Loans",
                "category": "broker",
                "nmlsStatus": "active",
                "nmlsId": "999999",
                "streetAddress": "1 Main St",
                "city": "Wilmington",
                "state": "DE",
                "zipCode": "19801",
                "county": "New Castle",
            },
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text

    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text(
                "SELECT name, ein, dba_name, category, county, "
                "fiscal_year_end_month, fiscal_year_end_day, "
                "nmls_status, notes FROM clients WHERE id = :id"
            ),
            {"id": cid},
        )).first()
        break
    assert row.name == "Acme Mortgage LLC"
    assert row.ein == "12-3456789"
    assert row.dba_name == "Acme Loans"
    assert row.category == "broker"
    assert row.county == "New Castle"
    assert row.fiscal_year_end_month == 12
    assert row.fiscal_year_end_day == 31
    assert row.nmls_status == "active"
    # Critically: notes JSON is NOT being used as a stash anymore.
    assert (row.notes is None) or ("county" not in (row.notes or ""))


# ── Branches/Headquarters split (Ship 4) ──────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_headquarters_writes_main_office(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "headquarters",
            "data": {
                "headquarters": [{
                    "name": "HQ",
                    "address": "1 Main St",
                    "city": "Wilmington",
                    "state": "DE",
                    "zipCode": "19801",
                }],
            },
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    from app.core.database import get_db
    async for db in get_db():
        rows = (await db.execute(
            text(
                "SELECT name, is_main_office FROM client_branches "
                "WHERE client_id = :id"
            ),
            {"id": cid},
        )).fetchall()
        break
    assert len(rows) == 1
    assert rows[0].is_main_office is True
    assert rows[0].name == "HQ"


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_branches_writes_toggle_columns(client: AsyncClient):
    cid = await _mk_client(client)
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "branches",
            "data": {
                "branches": [],
                "teams": [],
                "noBranch": True,
                "noDBATeam": True,
                "noCorporateTeam": False,
            },
        },
        headers=AUTH_HEADERS,
    )
    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text(
                "SELECT no_branches, no_dba_team, no_corporate_team "
                "FROM clients WHERE id = :id"
            ),
            {"id": cid},
        )).first()
        break
    assert row.no_branches is True
    assert row.no_dba_team is True
    assert row.no_corporate_team is False


# ── Documents waivers (Ship 5) — new table, not notes JSON ────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_documents_reconciles_waivers(client: AsyncClient):
    cid = await _mk_client(client)
    # First save: waive two doc types.
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "documents",
            "data": {
                "notAvailable": {
                    "EIN_LETTER_CP575": True,
                    "PAST_EXAM_REPORT": True,
                },
            },
        },
        headers=AUTH_HEADERS,
    )
    from app.core.database import get_db
    async for db in get_db():
        rows = (await db.execute(
            text(
                "SELECT document_type FROM client_document_waivers "
                "WHERE client_id = :id ORDER BY document_type"
            ),
            {"id": cid},
        )).fetchall()
        break
    assert {r.document_type for r in rows} == {
        "EIN_LETTER_CP575", "PAST_EXAM_REPORT"
    }

    # Second save: remove one, add a third.
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "documents",
            "data": {
                "notAvailable": {
                    "EIN_LETTER_CP575": True,
                    "POLICIES_AND_PROCEDURES": True,
                },
            },
        },
        headers=AUTH_HEADERS,
    )
    async for db in get_db():
        rows = (await db.execute(
            text(
                "SELECT document_type FROM client_document_waivers "
                "WHERE client_id = :id ORDER BY document_type"
            ),
            {"id": cid},
        )).fetchall()
        break
    assert {r.document_type for r in rows} == {
        "EIN_LETTER_CP575", "POLICIES_AND_PROCEDURES"
    }


# ── Control Persons (Ship 5 fix) ──────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_control_persons_uses_person_name_column(
    client: AsyncClient
):
    """Locks in the Ship 5 fix: the table uses person_name (legacy schema
    from archived migration 006), not full_name."""
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "control_persons",
            "data": {
                "controlPersons": [{
                    "personName": "Jane Officer",
                    "title": "CEO",
                    "ownershipPct": 51.5,
                    "roleType": "Officer",
                    "backgroundCheckStatus": "Cleared",
                }],
            },
        },
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text(
                "SELECT person_name, ownership_pct, role_type, "
                "background_check_status FROM control_persons "
                "WHERE client_id = :id AND deleted_at IS NULL"
            ),
            {"id": cid},
        )).first()
        break
    assert row.person_name == "Jane Officer"
    assert float(row.ownership_pct) == 51.5
    assert row.role_type == "Officer"
    assert row.background_check_status == "Cleared"


# ── Contacts step ─────────────────────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_save_contacts_replaces_list(client: AsyncClient):
    cid = await _mk_client(client)
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={
            "step": "contacts",
            "data": {
                "contacts": [
                    {
                        "name": "Pat Compliance",
                        "email": "pat@acme.com",
                        "title": "CCO",
                        "roles": ["Primary Compliance Contact"],
                    },
                ],
            },
        },
        headers=AUTH_HEADERS,
    )
    from app.core.database import get_db
    async for db in get_db():
        rows = (await db.execute(
            text(
                "SELECT name, email, roles FROM client_contacts "
                "WHERE client_id = :id"
            ),
            {"id": cid},
        )).fetchall()
        break
    assert len(rows) == 1
    assert rows[0].name == "Pat Compliance"
    assert "Primary Compliance Contact" in (rows[0].roles or [])


# ── Activation gate (Ship 3) ──────────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_complete_blocks_when_required_steps_missing(
    client: AsyncClient
):
    cid = await _mk_client(client)
    resp = await client.post(
        f"/api/v1/clients/{cid}/onboarding/complete",
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 400, resp.text
    detail = resp.json().get("detail", "")
    # Should name the missing required steps.
    for required in ("Plan & Services", "Company Details",
                     "Headquarters", "Primary Compliance Contact"):
        assert required in detail, detail


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_complete_succeeds_when_required_steps_done(
    client: AsyncClient
):
    cid = await _mk_client(client)
    # Plan + overview + headquarters + a primary compliance contact.
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "plan", "data": {
            "engagementType": "full_service", "tier": "launch", "addOns": [],
        }},
        headers=AUTH_HEADERS,
    )
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "overview", "data": {
            "legalName": "Acme", "entityType": "LLC",
            "stateOfFormation": "DE",
        }},
        headers=AUTH_HEADERS,
    )
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "headquarters", "data": {"headquarters": [{
            "name": "HQ", "address": "1 Main St", "city": "Wilmington",
            "state": "DE", "zipCode": "19801",
        }]}},
        headers=AUTH_HEADERS,
    )
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "contacts", "data": {"contacts": [{
            "name": "Pat", "email": "pat@acme.com",
            "roles": ["Primary Compliance Contact"],
        }]}},
        headers=AUTH_HEADERS,
    )

    resp = await client.post(
        f"/api/v1/clients/{cid}/onboarding/complete",
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["ok"] is True
    # Critical: returns ACTUAL completion %, not forced 100. Required steps
    # alone won't get it to 100 (optional steps are still empty).
    assert 0 < body["completionPercent"] < 100

    # And the client is actually flipped to ACTIVE.
    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text("SELECT status::text AS status, is_active "
                 "FROM clients WHERE id = :id"),
            {"id": cid},
        )).first()
        break
    assert row.status == "ACTIVE"
    assert row.is_active is True


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_completion_percent_starts_at_zero(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "review", "data": {}},
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["completionPercent"] == 0


# ── H4 — Optimistic locking on autosave ───────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_put_returns_version_and_increments(client: AsyncClient):
    cid = await _mk_client(client)
    r1 = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "review", "data": {}},
        headers=AUTH_HEADERS,
    )
    assert r1.status_code == 200
    v1 = r1.json()["version"]
    r2 = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "review", "data": {}},
        headers=AUTH_HEADERS,
    )
    v2 = r2.json()["version"]
    assert v2 == v1 + 1


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_put_with_stale_version_returns_409(client: AsyncClient):
    cid = await _mk_client(client)
    # Bump the version once.
    r1 = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "review", "data": {}},
        headers=AUTH_HEADERS,
    )
    stale = r1.json()["version"] - 1  # old version, now stale by 1
    conflict = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "review", "data": {}, "version": stale},
        headers=AUTH_HEADERS,
    )
    assert conflict.status_code == 409, conflict.text
    body = conflict.json()
    assert body["detail"]["error"] == "version_conflict"


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_put_omitting_version_skips_lock(client: AsyncClient):
    """Backwards compat: callers that don't send a version (legacy clients)
    aren't blocked. Lock only fires when the client opts in."""
    cid = await _mk_client(client)
    # Bump version a few times via no-op saves.
    for _ in range(3):
        await client.put(
            f"/api/v1/clients/{cid}/onboarding",
            json={"step": "review", "data": {}},
            headers=AUTH_HEADERS,
        )
    # No version in body — must succeed regardless of current version.
    r = await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "review", "data": {}},
        headers=AUTH_HEADERS,
    )
    assert r.status_code == 200, r.text


# ── H3 — Activation audit log ─────────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_activation_writes_audit_row(client: AsyncClient):
    """Activation flips status to ACTIVE; an audit_log_entries row must
    record who/when with completion %."""
    cid = await _mk_client(client, name="Audit Co")
    # Bring required steps to complete.
    for step, data in [
        ("plan", {"engagementType": "full_service", "tier": "launch", "addOns": []}),
        ("overview", {"legalName": "Audit Co", "entityType": "LLC",
                      "stateOfFormation": "DE"}),
        ("headquarters", {"headquarters": [{
            "name": "HQ", "address": "1 Main St", "city": "Wilmington",
            "state": "DE", "zipCode": "19801",
        }]}),
        ("contacts", {"contacts": [{
            "name": "Pat", "email": "pat@audit.co",
            "roles": ["Primary Compliance Contact"],
        }]}),
    ]:
        await client.put(
            f"/api/v1/clients/{cid}/onboarding",
            json={"step": step, "data": data},
            headers=AUTH_HEADERS,
        )
    activation = await client.post(
        f"/api/v1/clients/{cid}/onboarding/complete",
        headers=AUTH_HEADERS,
    )
    assert activation.status_code == 200, activation.text

    from app.core.database import get_db
    async for db in get_db():
        row = (await db.execute(
            text(
                """
                SELECT action, entity_type, client_id, details
                FROM audit_log_entries
                WHERE client_id = :cid AND action = 'client.activate'
                ORDER BY created_at DESC
                LIMIT 1
                """
            ),
            {"cid": cid},
        )).first()
        break
    assert row is not None, "audit row not written"
    assert row.action == "client.activate"
    assert row.entity_type == "clients"
    assert "completion_percent" in (row.details or {})


# ── H5 — Activation mirrors SOS to UI module toggles ──────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_activation_mirrors_sos_to_client_services(
    client: AsyncClient
):
    """When a client is activated with a tier + contracted add-ons, the
    matching UI modules should appear in client_services so the client's
    sidebar lights up. Staff toggles are preserved (insert-ignore)."""
    cid = await _mk_client(client, name="Mirror Co")
    # Pre-existing manual toggle the staff already set — must survive.
    from app.core.database import get_db
    async for db in get_db():
        await db.execute(
            text(
                "INSERT INTO client_services (id, client_id, service_id) "
                "VALUES (:id, :cid, 'audit-hound')"
            ),
            {"id": str(uuid4()), "cid": cid},
        )
        await db.commit()
        break

    # Walk required steps + add a contracted line item.
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "plan", "data": {
            "engagementType": "full_service", "tier": "scale",
            "addOns": [{"serviceName": "Bond Audit", "qty": 1}],
        }},
        headers=AUTH_HEADERS,
    )
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "overview", "data": {
            "legalName": "Mirror Co", "entityType": "LLC",
            "stateOfFormation": "DE",
        }},
        headers=AUTH_HEADERS,
    )
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "headquarters", "data": {"headquarters": [{
            "name": "HQ", "address": "1", "city": "X", "state": "DE",
            "zipCode": "19801",
        }]}},
        headers=AUTH_HEADERS,
    )
    await client.put(
        f"/api/v1/clients/{cid}/onboarding",
        json={"step": "contacts", "data": {"contacts": [{
            "name": "P", "email": "p@x.co",
            "roles": ["Primary Compliance Contact"],
        }]}},
        headers=AUTH_HEADERS,
    )
    activation = await client.post(
        f"/api/v1/clients/{cid}/onboarding/complete",
        headers=AUTH_HEADERS,
    )
    assert activation.status_code == 200, activation.text

    async for db in get_db():
        rows = (await db.execute(
            text("SELECT service_id FROM client_services WHERE client_id = :cid"),
            {"cid": cid},
        )).fetchall()
        break
    ids = {r.service_id for r in rows}
    # Bond Audit add-on → bond-audit module.
    assert "bond-audit" in ids
    # Scale tier includes BSA/AML & OFAC Audit (Wait — actually Thrive+ only).
    # But Scale DOES include Reporting, Compliance Trainings, Pipeline Mgmt,
    # so check one of those.
    assert "compliance-committee" in ids or "pipeline-management" in ids \
        or "mlo-training" in ids
    # Pre-existing manual toggle preserved.
    assert "audit-hound" in ids


# ── H7 — Tier mismatch detection ──────────────────────────────────────


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_tier_mismatch_clean_for_fresh_client(client: AsyncClient):
    cid = await _mk_client(client)
    resp = await client.get(
        f"/api/v1/clients/{cid}/tier-mismatch",
        headers=AUTH_HEADERS,
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    # No tier set, no add-ons, no perf data — nothing to flag.
    assert body["has_mismatch"] is False
    assert body["reasons"] == []


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_tier_mismatch_flags_overdelivery(client: AsyncClient):
    cid = await _mk_client(client)
    from app.core.database import get_db
    async for db in get_db():
        await db.execute(
            text(
                "UPDATE clients SET num_svc_contracted = 3, "
                "num_svc_performing = 7 WHERE id = :cid"
            ),
            {"cid": cid},
        )
        await db.commit()
        break
    resp = await client.get(
        f"/api/v1/clients/{cid}/tier-mismatch",
        headers=AUTH_HEADERS,
    )
    body = resp.json()
    assert body["has_mismatch"] is True
    assert any("over-delivery" in r.lower() for r in body["reasons"])


@pytest.mark.asyncio
@POSTGRES_ONLY
async def test_tier_mismatch_flags_underpriced_tier(
    client: AsyncClient
):
    """Recurring add-ons that exceed 25% of the tier base flag the tier
    as under-priced for the client's actual usage."""
    cid = await _mk_client(client)
    from app.core.database import get_db
    async for db in get_db():
        await db.execute(
            text(
                "UPDATE clients SET monthly_subscription = 999, "
                "monthly_alacarte = 500 WHERE id = :cid"
            ),
            {"cid": cid},
        )
        await db.commit()
        break
    resp = await client.get(
        f"/api/v1/clients/{cid}/tier-mismatch",
        headers=AUTH_HEADERS,
    )
    body = resp.json()
    assert body["has_mismatch"] is True
    assert any("upgrading" in r.lower() or "exceed" in r.lower()
               for r in body["reasons"])
