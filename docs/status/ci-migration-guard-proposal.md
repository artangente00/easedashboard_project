# CI Migration Guard Proposal

## Change
Added a `migration-validate` job to `.github/workflows/pr-check.yml`. Spins up Postgres 15 as a service container, installs `backend/requirements.txt`, runs `fix_alembic_heads.py`, then `alembic upgrade head` → `downgrade base` → `upgrade head` → single-head assertion. Fails the PR if any step errors. `deploy.yml` is unchanged.

## Why
The 2026-03-22 incident produced 8 hotfix PRs in a single day (#32-35, #40-43), all downstream of prod `alembic upgrade head` failures that `deploy.yml` only surfaced after ECS deploy. This job catches the same class of failure pre-merge.

## Caveats
- Downgrade check is permissive because 10 migrations use `pass` downgrades (020b, 023, 026, 027, 029, 034, 043, 044, 050, 085). It catches broken downgrades but not incomplete ones.
- Migration 092 (`state_rules` → `sos_filings`) is destructive on downgrade; on an empty CI DB this is a no-op, but a future PR that seeds data before downgrade could produce false positives.
- Postgres major version in CI should track RDS; bump `postgres:15` if prod diverges.
- Adds ~2-4 min to PR time on the current 98-migration chain.

## Test plan
- [ ] Push a branch with an intentionally broken migration; confirm the job fails.
- [ ] Push a no-op branch; confirm the job passes in <5 min.
- [ ] Confirm the `checks` job still runs in parallel and is unaffected.
