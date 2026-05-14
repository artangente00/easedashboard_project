# Onboarding Rebuild — Deploy Runbook

PR: [#122](https://github.com/EASE-Compliance-Advisors/EASE-Dashboard_V2/pull/122) (`feat/onboarding-rebuild`)

The New Client Onboarding wizard was rebuilt around the SOS contract structure
plus a hardening pass. Six commits, +4,608 / -683. **The deploy order
matters** — backend before migrations before frontend — or the wizard hits
404s and the proxy reads columns that don't exist.

---

## What this changes

| Change | Surface |
|---|---|
| Wizard steps reordered to 11; 4 required for activation | `/clients/new` |
| New SOS-driven Plan & Services step with tier + à la carte | Step 1 |
| Headquarters extracted as its own step | Step 3 |
| Control Persons (MU2) added as its own step | Step 8 |
| Activation gate switched from "100% complete" to "required steps complete" | "Activate Client" button |
| Audit log row written on every activation | `audit_log_entries` |
| Optimistic locking on autosave (409 → auto-refresh + replay) | wizard PUT |
| SOS mirrored to `client_services` at activation | Sidebar modules light up |
| 4 new SOS fields editable on Contract sub-tab | Company Profile → Contract |
| Tier-mismatch warning panel on Contract sub-tab | Same |
| 3 migrations replace `clients.notes` JSON stash with real columns | DB |
| 28-test integration suite | `backend/tests/test_onboarding.py` |

---

## Pre-deploy checks (run BEFORE merging the PR)

### 1. Migrations against a copy of prod

The 3 migrations include backfill from `clients.notes` JSON. Test on a
restored prod snapshot first:

```bash
# In a staging environment with a copy of prod data
cd backend
alembic upgrade head     # applies 112, 113, 114

# Spot-check the backfill
psql $DATABASE_URL -c "
SELECT
  COUNT(*) FILTER (WHERE county IS NOT NULL)      AS with_county,
  COUNT(*) FILTER (WHERE fiscal_year_end_day IS NOT NULL) AS with_fy_day,
  COUNT(*) FILTER (WHERE no_branches IS true)     AS no_branches,
  COUNT(*) FILTER (WHERE engagement_type IS NULL) AS no_engagement
FROM clients;
SELECT COUNT(*) FROM client_document_waivers;
"
```

The `with_county` and `with_fy_day` numbers should roughly match how many
existing clients had `notes::jsonb -> 'county'` / `'fiscalYearEndDay'`
populated before the migration.

### 2. Run the test suite against real Postgres

```bash
cd backend
DATABASE_URL=postgresql+asyncpg://user:pw@host/db_for_tests \
  pytest tests/test_onboarding.py -v
```

Expected: **28 passed.** If anything fails, the test reveals the actual bug —
fix before merging.

Locally without Postgres only 1 of 28 runs (the unauthenticated catalog
check) — the rest are `@POSTGRES_ONLY` and skip cleanly. CI must run them
against Postgres.

### 3. Smoke walkthrough

In staging:

- Create a brand-new test client through the wizard → activate → confirm:
  - Status flipped to `ACTIVE`, `is_active = true`
  - Row in `audit_log_entries` with `action = 'client.activate'`
  - `client_services` populated with modules matching the tier + add-ons
  - `client_service_levels` has `is_contracted = true` rows for à la carte
- Resume an in-progress client → wizard lands on the first incomplete step
- Open two browser tabs on the same client, edit different steps in each →
  the second save returns 409, console logs "reloading", retry succeeds
- Open Contract & Subscription sub-tab on the activated client → SOS
  fields visible and editable; tier-mismatch panel either shows reasons
  or stays hidden

---

## Deploy order

1. **Backend deploys first** — endpoints become available but no migrations
   yet. Existing wizard routes still work because the legacy
   `/clients/{id}/onboarding-steps` was renamed (the wizard itself is
   broken until step 3, which is the current state anyway).
2. **Run migrations** — `alembic upgrade head` (applies 112, 113, 114).
   Backfill is fast on this DB (~49 clients).
3. **Frontend deploys** — wizard now hits live endpoints; Plan step
   loads the catalog; Contract sub-tab shows new fields.

If you flip the order — frontend first — the wizard catalog fetch 500s and
the Plan step renders its "Failed to load pricing catalog" error state
until the backend catches up.

---

## Rollback per ship

Each commit is independently revertable.

| Commit | What breaks if reverted |
|---|---|
| `23c380c` (backend) | Wizard goes back to silently 404'ing — NO existing data lost. Migrations stay applied (downgrade separately if needed). |
| `a5fd894` (wizard frontend) | Reverts to old step layout. Backend endpoints stay live but unused. |
| `9ff1137` (HQ refactor) | The orphaned `OnboardingStepBranchesTeams` HQ section comes back; harmless duplication. |
| `480eac7` (Contract sub-tab) | New SOS fields disappear from UI, mismatch panel disappears. Data persists. |
| `3704d73` (servicesData) | localStorage fallback comes back. No risk. |
| `2b5dee8` (tests) | Test file removed. No runtime impact. |

To revert just the migrations (last resort):

```bash
alembic downgrade -3   # rolls back 114, 113, 112
```

Note: `notes` JSON stash data was already backfilled to columns. The
downgrade drops the columns — you'd need to re-stash from `clients.notes`
if you've been updating those notes after upgrade. Unlikely to matter
since the new code doesn't write notes JSON anymore.

---

## Authorization

- `POST /clients/{id}/onboarding/complete` — requires `is_team_member`
  role (gated explicitly because activation is billing-impacting).
- All other onboarding endpoints — `set_tenant_context_internal` (the
  same auth other client-scoped endpoints use). The wizard is staff-only
  by convention.

---

## Known follow-ups

- Stripe customer auto-creation at activation — kept hands-off per
  product call. Add when needed.
- `_compute_completion_percent` does ~10 sequential queries per call.
  Fine at current 49 clients; revisit at scale.
- Performance pass on `/onboarding/catalog` (no caching, hits 3 tables on
  every Plan step mount).
- The `clients.notes` column is now free-form again — nothing reads it
  for onboarding. Other features may still use it.
