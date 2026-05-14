# Handoff: NMLS Integration

## Last Updated
March 2, 2026 — NMLS-010 auto-obligation seeding on CSV import

## Current State
ALL DEPLOYED AND WORKING:
- 4 CSV report type imports (Company Roster, Individual Roster, Company/Individual License Items)
- NMLS worker for background processing with status change detection
- Global CCC enriched with NMLS fields
- Detail panel with license profile, items (P1/P2/P3 badges), contacts, address
- Client CCC with item count badges and Renewed Thru column
- Obligation engine + 1,508 templates seeded (51 states x 5 workflows)
- 21 cascade trigger rules for license lifecycle automation
- Requirements tab in CCC detail panel
- License type mapper (NMLS names to template categories via regex)
- Workflow-aware obligation seeding
- Backfill endpoint live at POST /api/v1/licenses/backfill-obligations
- Auto-obligation seeding on CSV import (NMLS-010)

## NMLS-010: What Was Built
When the NMLS worker processes Company Branch Roster or Individual Roster CSVs and detects NEW licenses (not updates to existing), it now automatically fires the cascade engine to seed obligations.

### Implementation Details
- Added `_fire_cascade_for_new_licenses()` helper to bridge sync psycopg2 worker to async cascade engine via `asyncio.run()`
- Added `_fire_cascade_async()` inner async function that creates an async DB session and calls `fire_triggers()` for each new license
- In `_process_company_branch_roster`: collects new license metadata (entity_id, state_code, license_type) during INSERT, fires cascade after commit with `entity_type="company_license"`
- In `_process_individual_roster`: collects new MLO license metadata during INSERT, fires cascade after commit with `entity_type="mlo_license"`
- Error handling: cascade failures are logged but do not fail the import (import always succeeds)
- Extra context includes `state_code` and `license_type` so `seed_playbook` action works correctly

### Files Modified
- `backend/worker/nmls_worker.py` (added cascade bridge + collection in both roster processors)
- `backend/tests/test_obligation_cascade.py` (added 7 tests for cascade bridge)

## UI-001: Obligation Completion Workflow (Frontend)
Added March 20, 2026.

### What Was Built
**API Proxy Routes (5 new):**
- `web-app/app/api/obligations/[id]/complete/route.ts` -- POST proxy to `/obligations/{id}/complete`
- `web-app/app/api/obligations/[id]/status/route.ts` -- POST proxy to `/obligations/{id}/status`
- `web-app/app/api/obligations/[id]/history/route.ts` -- GET proxy to `/obligations/{id}/history`
- `web-app/app/api/obligations/[id]/evidence/presigned/route.ts` -- POST proxy to presigned URL endpoint
- `web-app/app/api/obligations/clients/[clientId]/summary/route.ts` -- GET proxy to summary endpoint

**Components (2 new):**
- `web-app/components/obligations/ObligationDetailDrawer.tsx` -- Slide-out drawer with status change, mark complete, evidence upload (presigned S3), and activity timeline
- `web-app/components/obligations/ObligationSummaryCard.tsx` -- Dashboard stats card with completion %, stacked bar, and status breakdown grid

**CCCView Integration:**
- Updated `handleReqStatusChange` to use `POST /status` for history tracking (was using PATCH)
- Added `handleQuickComplete` function for inline mark-complete button
- Added `refreshRequirements` helper for drawer callback
- Added `selectedObligation` state and click handler on each obligation row to open drawer
- Added CheckCircle "Mark Done" button inline on each obligation row (hidden when already done)
- Updated status dropdown options to the 7 valid backend statuses (Not Started, In Progress, Under Review, Compliant, Non-Compliant, Waived, Deferred)
- Added new statuses to STATUS_COLORS map (Compliant, Under Review, Non-Compliant, Waived, Deferred)
- Updated done-check logic to include Compliant status

### Evidence Upload Flow
1. User clicks upload area in ObligationDetailDrawer
2. File picker opens, user selects file
3. POST to `/api/obligations/{id}/evidence/presigned` to get S3 presigned PUT URL
4. PUT file directly to S3 using presigned URL
5. POST to `/api/obligations/{id}/evidence` to save metadata
6. Evidence list and timeline refresh automatically

### Gotchas
- The ObligationDetailDrawer uses `api.get()` (client-side direct to FastAPI) for evidence and history reads, but `fetch()` to the proxy routes for mutations. This matches the pattern in CCCView where reads go direct and writes go through proxy.
- Mark Complete returns 422 if evidence_required=True and no evidence exists. The drawer shows a warning and disables the button in that case.
- The drawer renders inside the DetailPanel's fixed container but has z-50 + backdrop to overlay properly.

## UI-001: Obligation Completion Workflow (Backend)
Added March 20, 2026.

### What Was Built
- Migration 084: `obligation_status_history` table with RLS, indexes on obligation_id and client_id
- `POST /obligations/{id}/complete` -- validates evidence if required, sets Compliant, creates fulfillment + history
- `POST /obligations/{id}/status` -- change status with history (validates against 7 allowed statuses)
- `GET /obligations/{id}/history` -- merged timeline of status changes, fulfillments, evidence uploads
- `GET /obligations/clients/{client_id}/obligations/summary` -- counts by status, overdue count, completion %
- `POST /obligations/{id}/evidence/presigned` -- S3 presigned PUT URL for direct browser upload
- Updated existing `POST /obligations/{id}/fulfill` to also write status history record

### Needs from Frontend
- Call `POST /{id}/complete` instead of `POST /{id}/fulfill` for the completion workflow (complete validates evidence_required)
- Use `POST /{id}/evidence/presigned` to get upload URL, then PUT file directly to S3, then `POST /{id}/evidence` to save metadata
- Use `GET /{id}/history` to render the obligation timeline
- Use `GET /clients/{client_id}/obligations/summary` for dashboard stats/progress bars
- Status dropdown should use `POST /{id}/status` for transitions like Not Started -> In Progress

### Gotchas
- The `/complete` endpoint returns 422 if `evidence_required=True` and no evidence docs exist yet
- The `/history` timeline merges 3 event types (status_change, fulfillment, evidence_upload) sorted by created_at DESC
- Valid statuses: Not Started, In Progress, Under Review, Compliant, Non-Compliant, Waived, Deferred

## What's Next
- NMLS-011: MLO-specific obligation templates
- TEST-001: Integration test suite for obligation + cascade engines (with real DB)
- Consider adding cascade firing for status CHANGES (not just new licenses) via the existing `nmls_cascade_pending` table

## Key Files
| File | Purpose |
|------|---------|
| backend/app/services/obligation_engine.py | Generates obligations from templates |
| backend/app/services/license_type_mapper.py | Maps NMLS names to template categories |
| backend/app/services/cascade_engine.py | Event-driven automation |
| backend/app/api/v1/endpoints/licenses.py | Requirements endpoint |
| backend/app/api/v1/endpoints/nmls_import.py | NMLS CSV import + license items |
| backend/worker/nmls_worker.py | Background NMLS processing + cascade bridge |
| web-app/components/CCCView.tsx | Requirements section UI |

## Gotchas
- Migrations 058-061 already deployed to production
- Backfill endpoint is idempotent (ON CONFLICT DO NOTHING)
- License type mapper uses regex -- NMLS names vary by state
- RDS is VPC-restricted -- cannot connect directly from local
- The is_recurring column was removed from obligation_engine INSERT (caused errors)
- Data flow: Excel -> JSON -> migration 061 -> obligation_templates -> obligation_engine -> obligations -> API -> UI
- The sync-to-async bridge uses `asyncio.run()` which creates a new event loop; this is correct for the worker since it runs in a sync psycopg2 context with no existing event loop
- Cascade fires AFTER the sync commit, so the license row exists in the DB when the async cascade engine reads it
