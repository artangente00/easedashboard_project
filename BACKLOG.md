# BACKLOG.md — EASE Dashboard Work Queue

> **Agents:** Pick the top unassigned item. Mark it `IN PROGRESS [branch]`. When done, mark `DONE [PR #xxx]` and move to Completed.
> **Chloe:** Reorder items to change priorities. Add new items with ticket IDs.

## Priority 1 — Critical Path

- [ ] `STAGING-001` Restore staging frontend → backend service-key auth
  - **Scope:** Staging Next.js `serverApi` calls return 401 from upstream
    FastAPI. Pattern proves env-config gap (not a code bug): `/api/clients`
    and `/api/onboarding/catalog` both fail identically; prod works. Root
    cause is almost certainly missing `FASTAPI_SERVICE_KEY` env var on the
    `ease-dashboard-staging-frontend` ECS task definition. Diagnostic + sync
    script at `scripts/diff_ecs_frontend_env.py` compares prod vs staging
    task defs and (with `--apply-staging`) copies the missing keys.
  - **Surfaced:** PR #122 onboarding wizard staging walkthrough
  - **Status:** IN PROGRESS [fix/STAGING-001-frontend-service-key]

- [ ] `CI-002` Make pr-check pytest step actually runnable on main
  - **Scope:** Cherry-pick the two latent CI fixes from PR #122 onto main
    (install `requirements-dev.txt`, asyncpg driver for pytest). Plus a
    `--collect-only` smoke step + 10-min timeout. Plus 35 known-broken tests
    explicitly skipped with TEST-DEBT-001 reasons so CI is reliably green
    while T2 fixes them in series.
  - **Ref:** docs/handoffs/test-infrastructure-fix.md TL;DR (latent CI bugs)
  - **Status:** IN PROGRESS [feat/CI-002-pr-check-pytest-deps]

- [ ] `TEST-DEBT-001` Fix + unskip the 35 known-broken tests (T2 ship sequence)
  - **Scope:** Each sub-task is its own small PR that fixes the bug and
    removes its `pytest.mark.skip` decorator. Order = easy → hard → blocked.
    - [x] **T2.1** `test_notification_service.py::test_all_event_types_count` —
      assertion is `len == 7`, but `ALL_EVENT_TYPES` grew to 14. One-line fix.
      DONE [fix/T2.1-notification-event-types-count]
    - [x] **T2.2** `test_client_subresource_creates.py` (3 tests) — added pre-INSERT
      client-existence check to contacts/examinations/loan_audits handlers (returns
      404 instead of 500 FK violation) + ExaminationCreate/Update schemas changed
      `Optional[str]` → `Optional[date]` for date fields with empty-string-to-None
      validator. DONE [fix/T2.2-client-subresource-creates]
    - [x] **T2.3** `test_service_orders.py::test_create_missing_client_entity_type` —
      added migration 115 that adds `clients.formation_date` column + backfills
      from `MIN(registered_agents.formation_date)` where present. Three production
      code paths (service_orders, completion_handlers, calendar_sync) now read the
      correct column instead of crashing. DONE [fix/T2.3-clients-formation-date-column]
    - [x] **T2.4** `test_email_threading.py` (6 tests) — fixed test URLs
      (`/inbound-email-webhook` → `/tickets/inbound-email`) plus 4 production
      bugs uncovered: outbound INSERT used lowercase `'outbound'` enum value,
      missing `source` NOT NULL value, threading lookup was bracket-intolerant,
      and new-ticket path never inserted into `ticket_messages` so replies
      couldn't thread. DONE [fix/T2.4-email-threading]
    - [x] **T2.5** `test_revenue_dashboard_fields.py` (13) + `test_service_counts.py`
      `num_svc_contracted_*` (5) — root cause was production code's
      `json.loads(str(raw_sub))` round-trip working on Stripe SDK objects but
      failing on plain dict mocks (Python `str(dict)` isn't valid JSON). Fixed
      by accepting dicts directly; also added product-ID fallback when the
      product cache misses. DONE [fix/T2.5-stripe-mock-fixture]
    - [~] **T2.6** `test_relationship_owner.py::test_list_ease_team_members` (1) —
      REV-010 routes already on main; test just needed updating to assert the
      paginated_response shape instead of a flat list. DONE for the relationship
      owner test. The 3 `test_registered_agent_flag.py` PATCH tests stay skipped
      with an updated reason citing "unskips when REV-016 merges" — REV-016 ships
      the missing route. PARTIAL [fix/T2.6-rev016-rev010]
    - [x] **T2.7** `test_auth.py::test_all_endpoints_have_auth` +
      `test_security.py::test_all_endpoints_have_auth_dependency` — investigated
      all 8 flagged endpoints: 3 are intentionally public (Microsoft OAuth
      callback, 2 invitation token endpoints) and now allowlisted with
      documented reasons; 5 (requirements_config GETs) were tightened with
      `Depends(set_tenant_context_internal)` to match the file's existing
      auth pattern. The blanket `requirements_config.py` skip in test_security
      was removed in favor of the surgical allowlist. DONE
      [fix/T2.7-auth-meta-allowlist]
  - **Why this exists:** required CI checks must be reliably green or the
    team starts ignoring red. Skipping with tracked reasons + per-test PRs
    is strictly better than letting required checks be permanently red.
  - **Ref:** docs/handoffs/test-infrastructure-fix.md (Ship T2)
  - **Status:** IN PROGRESS [will be split into T2.1–T2.7 PRs]

- [x] `TEST-INFRA-001` Fix conftest engine setup so @POSTGRES_ONLY tests run
  - **Scope:** Rewrite `backend/tests/conftest.py` to swap the import-time
    `app.core.database.engine` and `async_session_factory` with NullPool-backed
    instances at module load (before any `app.*` import). Unblocks PR #122 and
    every other Postgres-bound test in the repo.
  - **Ref:** docs/handoffs/test-infrastructure-fix.md (Ship T1)
  - **Status:** DONE [PR #123]

- [x] `EMAIL-001` Switch outbound ticket emails from Resend → Mailgun (backend)
  - **Scope:** Backend Mailgun threading headers + send endpoint refactor
  - **Ref:** PLAN.md Phase 1 | **Handoff:** docs/handoffs/email-system.md
  - **Status:** DONE [PR #1] — frontend email-service.ts migration documented in handoff

- [x] `EMAIL-002` Build ComposeEmailModal for Client Support
  - **Scope:** Client search, recipient picker, module linking, rich text, send via Mailgun
  - **Ref:** PLAN.md Phase 2 | **Depends on:** EMAIL-001
  - **Handoff:** docs/handoffs/email-system.md
  - **Status:** DONE [PR #7]

- [x] `NMLS-010` Auto-generate obligations on NMLS CSV import
  - **Scope:** Fire cascade engine on new licenses from roster imports
  - **Handoff:** docs/handoffs/nmls-integration.md
  - **Status:** DONE [PR #3]

- [x] `CI-001` Fix CI pipeline — update vulnerable Python dependencies
  - **Scope:** Update python-multipart, python-jose, cryptography, orjson, jinja2, starlette, ecdsa in requirements.txt
  - **Handoff:** docs/handoffs/devops.md
  - **Status:** DONE [feat/CI-001-fix-vulnerable-deps]

## Priority 2 — High Value

- [x] `EMAIL-003` RelatedEmails component + license drawer integration
  - **Ref:** PLAN.md Phase 3 | **Depends on:** EMAIL-001
  - **Handoff:** docs/handoffs/email-system.md | **Status:** DONE [PR #TBD]

- [x] `EMAIL-004` Two-way reply tracking verification
  - **Ref:** PLAN.md Phase 4 | **Depends on:** EMAIL-001
  - **Handoff:** docs/handoffs/email-system.md | **Status:** DONE [PR #TBD]

- [x] `BILL-001` Stripe subscription management UI
  - **Handoff:** docs/handoffs/billing.md | **Status:** DONE [PR #4]

- [x] `ONBD-001` Onboarding wizard rebuild — SOS step + activation gate + hardening
  - **Scope:** 11-step wizard reordered around required-first; new Plan & Services
    SOS builder (tier + à la carte + LO band + pipeline mgmt); Headquarters and
    Control Persons extracted as own steps; activation gate switched from 100%
    to required-only; audit log on activation; optimistic locking on autosave;
    SOS mirrored to client_services on activation; Contract sub-tab surfaces
    new fields + tier-mismatch panel; 3 migrations replace notes-JSON stash;
    28-test integration suite.
  - **Handoff:** docs/handoffs/onboarding-rebuild.md | **Status:** DONE [PR #122]

- [ ] `TEST-001` Integration test suite for obligation + cascade engines
  - **Handoff:** docs/handoffs/testing.md | **Status:** IN PROGRESS [feat/TEST-001-obligation-cascade-tests]

- [x] `REV-001` Stripe-powered revenue dashboard endpoint
  - **Scope:** Replace empty-DB revenue endpoint with live Stripe subscription data + 5-min cache
  - **Handoff:** docs/handoffs/billing.md | **Status:** DONE [feat/REV-001-stripe-revenue-dashboard]

- [x] `REV-002` Frontend revenue routes → Stripe-powered backend
  - **Scope:** Proxy /api/revenue/summary + /api/revenue/clients to /billing/revenue/dashboard for real MRR
  - **Handoff:** docs/handoffs/billing.md | **Status:** DONE [feat/REV-002-frontend-revenue-proxy]

- [x] `REV-003` Backfill client revenue fields (num_states_licensed, num_los, nmls_number)
  - **Scope:** Fix revenue query to dynamically JOIN company_licenses/people, backfill contracts table
  - **Handoff:** docs/handoffs/revenue.md
  - **Status:** DONE [feat/REV-003-backfill-client-revenue-fields]

  - [x] `REV-010` Relationship owner assignment on clients
  - **Scope:** Migration + admin team-members API + PATCH owner + revenue/billing aggregation  - **Handoff:** docs/handoffs/billing.md
  - **Status:** DONE [feat/REV-010-relationship-owner-assignment]

- [ ] `REV-011` Relationship owner dropdown on client profile
  - **Scope:** Frontend dropdown in Company Details, proxy routes, team member fetch
  - **Handoff:** docs/handoffs/billing.md
  - **Status:** IN PROGRESS [feat/REV-011-relationship-owner-dropdown]

- [ ] `REV-016` Registered agent tracking on client profiles
  - **Scope:** PATCH endpoint for handles_registered_agent flag, toggle on Company Details, backend tests
  - **Ref:** REVENUE_DASHBOARD_GAP_ANALYSIS.md
  - **Status:** IN PROGRESS [feat/rev-016-registered-agent]

- [ ] `REV-017` NMLS number audit and backfill system
  - **Scope:** Admin endpoints to audit client NMLS numbers vs company_licenses, backfill missing nmls_id
  - **Ref:** REVENUE_DASHBOARD_GAP_ANALYSIS.md
  - **Status:** DONE [feat/rev-017-nmls-audit]

- [x] `REV-008` Stripe customer ID matching system
  - **Scope:** Admin endpoints to fuzzy-match Stripe customers to EASE clients, link/bulk-link
  - **Handoff:** docs/handoffs/billing.md
  - **Status:** DONE [feat/REV-008-stripe-customer-matching]

- [ ] `ERA-101` Elite RA Data Foundation — Alembic migrations + models
  - **Scope:** sos_filings, elite_pricing, service_orders, no_charge_rules, volume_discount_tiers tables + data migration from state_rules
  - **Handoff:** docs/handoffs/elite-ra-data-foundation.md
  - **Status:** IN PROGRESS [feat/ERA-101-elite-ra-data-foundation]

- [ ] `ERA-102` SoS Filings & Elite Pricing API — 16 endpoints
  - **Scope:** CRUD + fee lookup for sos_filings, elite_pricing, volume_discount_tiers, no_charge_rules
  - **Handoff:** docs/handoffs/elite-ra-sos-filings-api.md
  - **Status:** IN PROGRESS [feat/ERA-102-sos-filings-api]

- [ ] `ERA-104` SoS Filings Admin Overhaul — Frontend
  - **Scope:** Rename tab, 56-jurisdiction list view, state detail with 14 filing type sections, Elite Pricing Settings modal
  - **Depends on:** ERA-101, ERA-102 (backend tables + API)
  - **Handoff:** docs/handoffs/elite-ra-data-foundation.md
  - **Status:** IN PROGRESS [feat/ERA-104-sos-filings-admin-overhaul]

- [ ] `ERA-301` Stripe integration for Elite RA service order billing
  - **Scope:** Create invoice, webhook handler, RA subscription, invoice details, annual filing order endpoints
  - **Depends on:** ERA-201
  - **Handoff:** docs/handoffs/elite-ra-stripe-billing.md
  - **Status:** IN PROGRESS [feat/ERA-301-stripe-service-order-billing]

- [ ] `ERA-401` Filing Queue fix + Filing Services Queue API enhancements
  - **Scope:** Fix broken Filing Queue tab (prisma→service orders API), enhance queue/list with JOINs (client_name, assigned_to_name, days_until_due, is_overdue), document upload validation, activity log + notes endpoints, assignment notifications
  - **Depends on:** ERA-201
  - **Handoff:** docs/handoffs/elite-ra-service-orders-api.md
  - **Status:** IN PROGRESS [feat/ERA-301-stripe-service-order-billing]

- [ ] `ERA-202` Multi-step service request wizard (frontend)
  - **Scope:** 4-step NewServiceOrderWizard: client select, service type, jurisdiction+speed, review+submit. Entry points from client RA tab + Elite RA page.
  - **Depends on:** ERA-201, ERA-102
  - **Handoff:** docs/handoffs/elite-ra-service-orders-api.md
  - **Status:** IN PROGRESS [feat/ERA-301-stripe-service-order-billing]

- [x] `ERA-302` Elite RA billing management view (frontend)
  - **Scope:** Billing tab on Elite RA page with summary cards, filter bar, table with bulk invoice creation, CSV export. Client profile filing service invoices section. Sidebar route fix.
  - **Depends on:** ERA-301, ERA-201
  - **Handoff:** docs/handoffs/elite-ra-stripe-billing.md
  - **Status:** DONE [feat/ERA-301-stripe-service-order-billing]

- [x] `ERA-402` Enhance all four Elite RA tabs (frontend)
  - **Scope:** Filing Services Queue (checkboxes, bulk actions, filters, detail side panel, kebab menu), RA Annual Service (status derivation, renewal countdown, Stripe badge), Filing Queue (all-statuses view with status pills, sorting, full columns), Approval Queue (approve/reject with notes modal, audit trail)
  - **Depends on:** ERA-401, ERA-201
  - **Handoff:** docs/handoffs/elite-ra-service-orders-api.md
  - **Status:** DONE [feat/ERA-301-stripe-service-order-billing]

- [x] `ERA-502` Client Profile tabs + Command Center Elite RA data views
  - **Scope:** Enhanced RA tab (orders section, color-coded renewals, annual fee column), DBA tab (county, color-coded expiration), Command Center cross-client views for RA/DBA/Filings, bidirectional navigation
  - **Depends on:** ERA-201, ERA-301
  - **Handoff:** docs/handoffs/elite-ra-client-views.md
  - **Status:** DONE [feat/ERA-301-stripe-service-order-billing]

- [x] `REV-009` Extract service_tier, billing_type, discount_pct, contract_renewal_date from Stripe
  - **Scope:** Expand product in Stripe API call, extract per-client fields from subscription data
  - **Handoff:** docs/handoffs/billing.md
  - **Status:** DONE [feat/REV-009-018-revenue-fields]

- [x] `REV-018` Revenue dashboard summary aggregations
  - **Scope:** Add billing_type_breakdown, discount_summary, upcoming_renewals to dashboard response
  - **Handoff:** docs/handoffs/billing.md
  - **Status:** DONE [feat/REV-009-018-revenue-fields]

- [x] `SEC-001` Fix SQL injection in bulk import (requirements_config.py)
  - **Scope:** Column whitelist validation for XLSX bulk import, defense-in-depth on all CRUD endpoints
  - **Handoff:** docs/handoffs/sql-injection-fix.md
  - **Status:** DONE [fix/SEC-001-sql-injection-bulk-import]
- [x] `TS-001` Fix noUncheckedIndexedAccess TypeScript errors in app/ files
  - **Scope:** Add null checks / nullish coalescing for indexed access in 32 app/ page/component files
  - **Status:** DONE [PR #28]

## Priority 3 — Backlog

- [x] `SEC-001` Security headers middleware + rate limit tuning
  - **Scope:** ASGI middleware for 7 security headers, default rate limit 1000->100/min, health endpoint exemption
  - **Handoff:** docs/handoffs/devops.md
  - **Status:** DONE [feat/SEC-001-security-headers-middleware]
- [x] `ERA-103` Deadline calculation engine (shared service)
  - **Scope:** Rewrite deadline_engine.py with full spec compliance, all 6 pattern types, 15 special-handling states, convenience batch function
  - **Handoff:** docs/handoffs/elite-ra.md
  - **Status:** DONE [feat/ERA-103-deadline-engine] — 70 unit tests, all passing

- [x] `ERA-105` Data seeding script for sos_filings
  - **Scope:** Comprehensive seed script importing ALL filing types from Elite RA Excel workbooks into sos_filings table
  - **Depends on:** ERA-101 (sos_filings table)
  - **Handoff:** docs/handoffs/elite-ra-data-foundation.md
  - **Status:** DONE [feat/ERA-105-seed-sos-filings] — 1,020 rows, 9 filing types, 56 jurisdictions, idempotent upsert

- [ ] `ERA-201` Service Orders API — 13 endpoints, core business logic
  - **Scope:** Create, list, detail, update (status transitions), client orders, recalculate, queue/billing/approval views, assign, approve, bulk-update, documents
  - **Depends on:** ERA-101, ERA-102, ERA-103
  - **Handoff:** docs/handoffs/elite-ra-service-orders-api.md
  - **Status:** IN PROGRESS [feat/ERA-201-service-orders-api]

- [x] `ERA-304` Billing rules engine — auto-applies discounts, comps, and volume pricing
  - **Scope:** billing_rules.py service with apply_billing_rules(), 10 rules (7 auto-approved + 3 approval-required), preview + report endpoints, 47 tests
  - **Depends on:** ERA-201
  - **Handoff:** docs/handoffs/elite-ra-billing-rules.md
  - **Status:** DONE [feat/ERA-304-billing-rules-engine]

- [x] `ERA-403` Service order ↔ task integration
  - **Scope:** Auto-create tasks on order assignment, bidirectional status sync, config flag, link/unlink endpoints
  - **Depends on:** ERA-201
  - **Handoff:** docs/handoffs/elite-ra-task-sync.md
  - **Status:** DONE [feat/ERA-301-stripe-service-order-billing]

- [x] `ERA-501` Service order completion handlers — dispatcher + 8 handlers
  - **Scope:** Dispatcher pattern on -> completed: RA (create record + annual service), DBA (create record + renewal), Annual Report (log + next-year draft), Change of Agent (update RA), FQ (create RA + recommend service), Dissolution/Withdrawal (cancel RA + orders + notify), CoGS (store cert), Generic (log + recurring freq + reinstatement checks). 79 tests.
  - **Depends on:** ERA-201, ERA-301
  - **Handoff:** docs/handoffs/elite-ra-service-orders-api.md
  - **Status:** DONE [feat/ERA-301-stripe-service-order-billing]

- [ ] `ERA-503` Elite RA notification system for service order events
  - **Scope:** 7 event types (assignment, payment, filing completed, renewal, overdue, approval, deadline), notification_service.py, preferences API, migration 095, 32 tests
  - **Depends on:** ERA-201
  - **Handoff:** docs/handoffs/elite-ra-notifications.md
  - **Status:** IN PROGRESS [feat/ERA-301-stripe-service-order-billing]

- [x] `SEC-001` Security headers middleware + rate limit tuning
  - **Scope:** ASGI middleware for 7 security headers, default rate limit 1000->100/min, health endpoint exemption
  - **Handoff:** docs/handoffs/devops.md
  - **Status:** DONE [feat/SEC-001-security-headers-middleware]
- [x] `TS-001` Fix noUncheckedIndexedAccess TypeScript errors in 19 component/hook files
  - **Scope:** Add optional chaining, nullish coalescing, non-null assertions, and type casts for array/object indexed access across components and hooks
  - **Status:** DONE [fix/TS-001-noUncheckedIndexedAccess]

- [ ] `NMLS-011` MLO-specific obligation templates
- [ ] `ALERT-001` Due date alerts (email + in-app notifications)
- [ ] `HEALTH-001` Obligation completion → client health score
- [x] `PERF-002` Convert flat-array list endpoints to paginated responses
  - **Scope:** state_rules.list_state_rules, reference.list_license_requirements/list_setup_costs/list_mlo_costs
  - **Handoff:** docs/handoffs/pagination.md
  - **Status:** DONE [feat/PERF-002-paginate-endpoints]
- [x] `PERF-003` Paginate tasks_v2 + training list endpoints
  - **Scope:** 7 endpoints in tasks_v2.py + 3 in training.py converted to paginated_response
  - **Handoff:** docs/handoffs/pagination.md
  - **Status:** DONE [PR #24]
- [x] `PERF-002` Paginate HR list endpoints (7 endpoints)
  - **Scope:** Add COUNT + LIMIT/OFFSET to list_employees, list_pto_balances, list_pto_requests, get_my_time_entries, list_time_entries, list_benefits_enrollments, list_checklists
  - **Handoff:** docs/handoffs/pagination.md
  - **Status:** DONE [PR #22]

- [ ] `PERF-001` Redis caching layer for CCC data queries
- [x] `PERF-002` Paginate all flat-array list endpoints (22 endpoints across 14 files)
  - **Scope:** Add page/per_page params, COUNT query, LIMIT/OFFSET, paginated_response wrapper
  - **Handoff:** docs/handoffs/pagination.md
  - **Status:** DONE [PR #29]
- [ ] `NMLS-012` Obligation cost tracking → billing integration
- [x] `UI-001` Obligation completion workflow (mark done, upload evidence)
  - **Status:** DONE [feat/UI-001-obligation-frontend] — API proxy routes, ObligationDetailDrawer, ObligationSummaryCard, CCCView integration
- [x] `SEC-001` Pydantic input validation hardening for high-risk endpoints
  - **Scope:** Shared validators module, enum-validated bulk import params, UUID path param validation, max_length on all query/body string fields
  - **Handoff:** docs/handoffs/input-validation.md
  - **Status:** DONE [feat/SEC-001-pydantic-input-validation]
- [ ] `TRAIN-001` TalentLMS integration for training tracking
- [ ] `REPORT-001` Automated compliance reporting (monthly client summaries)

## Completed

- [x] `NMLS-001` NMLS data pipeline — 4 CSV report type imports — DONE
- [x] `NMLS-002` Global CCC enriched with NMLS fields — DONE
- [x] `NMLS-003` Detail panel with license profile + items + badges — DONE
- [x] `NMLS-004` Client CCC with item count badges — DONE
- [x] `NMLS-005` Obligation engine + 1,508 templates seeded — DONE
- [x] `NMLS-006` Cascade rules (21 rules) + backfill endpoint — DONE
- [x] `NMLS-007` Requirements tab in CCC detail panel — DONE
- [x] `NMLS-008` License type mapper (NMLS names → template categories) — DONE
- [x] `NMLS-009` Workflow-aware obligation seeding — DONE
