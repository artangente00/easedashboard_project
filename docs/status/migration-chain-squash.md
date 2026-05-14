# Migration Chain Squash — 2026-04-20

## What this is

The Alembic migration chain (`backend/migrations/versions/`) was historically broken: it couldn't run from an empty database. Pre-Alembic the schema was stood up via raw SQL files (`001_initial_schema.sql`, `002_full_schema.sql`, `003_final.sql`) plus `SQLAlchemy.Base.metadata.create_all`. Alembic was stamped in after the fact starting at revision `004`. Migrations `005+` therefore referenced tables (`clients`, `tasks`, `public_users`, `company_licenses`, `mlo_state_licenses`, `consumer_complaints`, `client_branches`, `suspicious_activity_reports`, …) that no migration creates.

Result: `alembic upgrade head` against a fresh Postgres always failed somewhere between 005 and 009. This blocked the `migration-validate` CI guard (PR #47) indefinitely and meant new developers couldn't spin up local envs without copying a dump.

This squash replaces migrations 001–098 with a single idempotent baseline (`001_prod_baseline_squash.py`) that loads `backend/migrations/baseline.sql` — a `pg_dump --schema-only` snapshot of prod taken on 2026-04-20, including all 293 tables, 98 enums, 265 RLS policies, 356+ indexes, triggers, and extensions.

## What changed

- `backend/migrations/versions/` now contains only:
    - `001_prod_baseline_squash.py` — new root (`down_revision = None`)
    - `099_ra_unification_schema.py` — unchanged logic, `down_revision` changed from `"098"` → `"001"`
- `backend/migrations/archive/` — 100 files moved out of `versions/` (98 Python revs + 5 legacy .sql files + `020b_seed_client_revenue.py`). Preserved in git history. Never executed by Alembic (Alembic only scans its configured `script_location`, which is `versions/`).
- `backend/migrations/baseline.sql` — 15,072-line pg_dump snapshot, committed to the repo. Regenerated via `backend/scripts/dump-prod-schema.sh`.

## Why it's safe for prod

Prod's `alembic_version` table is at `"099"`. After this PR merges and deploys:
- Alembic reads `versions/`, sees chain `[001 → 099]`.
- Revision `"099"` is still in the chain, so Alembic accepts the current state.
- `alembic upgrade head` is a no-op (prod is already at head).
- No stamping runbook required.

The `001_prod_baseline_squash.py` upgrade checks `SELECT to_regclass('public.clients')` and skips execution if that returns non-NULL (prod path). Only fresh DBs (CI, new dev envs) actually run the baseline SQL.

## Why it's safe for CI / fresh DBs

Verified locally via Docker on 2026-04-20:

```
docker run --rm -d --name test -e POSTGRES_PASSWORD=pw -p 5433:5432 postgres:17-alpine
export DATABASE_URL=postgresql://postgres:pw@localhost:5433/postgres
alembic upgrade head
# Running upgrade -> 001, 001 — Prod baseline squash.
# Running upgrade 001 -> 099, 099 — Registered Agent unification schema.
```

Result:
- 293 tables created ✅
- `registered_agents` has `provider_type`, `service_id`, `is_elite_ra` (all expected) ✅
- `alembic_version = '099'` ✅

The baseline was dumped AFTER migration 099 had already applied to prod, so the post-baseline state includes the `ra_provider_type` enum + `provider_type` + `service_id` columns. Migration 099 then runs with `IF NOT EXISTS` / `DO $$ EXISTS` guards throughout — on a post-099 schema it's a no-op.

## Implementation notes

1. `pg_dump` v17 emits `\restrict <token>` / `\unrestrict <token>` psql meta-commands. These aren't SQL, so psycopg2 rejects them. `001_prod_baseline_squash.py` strips them before execution.
2. `pg_dump` sets `search_path = ''` at the top of the dump. That setting sticks on the session and breaks Alembic's subsequent `INSERT INTO alembic_version`. The baseline migration resets `search_path` to `public` after loading the dump.
3. `conn.exec_driver_sql(sql)` is used instead of `conn.execute(text(sql))` because the baseline contains PL/pgSQL functions with embedded semicolons; `text()` would try to split on them. `exec_driver_sql` executes the raw string unchanged.
4. `downgrade()` raises `NotImplementedError`. A squashed baseline can't be reversed safely; for CI reversibility checks the harness should drop and recreate the database instead.

## When to regenerate `baseline.sql`

Keep it current as a reference for what prod looks like. Regenerate via `backend/scripts/dump-prod-schema.sh` any time prod gains substantial schema drift that isn't in the migrations — for example, DBAs applying manual DDL, or after squashing the chain again.

Do **not** regenerate just because a normal migration landed. Normal migrations should be idempotent and additive; they flow forward via future revisions (100, 101, …) without touching the baseline.

## What this unblocks

- **PR #47** (`ci/migration-validation-guard`) — the `migration-validate` CI job now succeeds because `alembic upgrade head` on a fresh Postgres completes without error. Rebase #47 after this PR merges; its CI will go green.
- **New developer onboarding** — `docker compose up` can now actually bootstrap a working local DB.
- **Disaster recovery** — `baseline.sql` is a committed, version-controlled snapshot of prod schema.

## Not in scope

- Stripping `is_elite_ra` from `registered_agents` (future migration after frontend fully uses `provider_type`).
- Reconciling archived migrations with prod DDL drift (archived migrations aren't run; their content is a historical artifact).
- Changes to the deploy pipeline (`deploy.yml` is unchanged — it still calls `fix_alembic_heads.py` then `alembic upgrade head`, which remains a no-op on prod).
