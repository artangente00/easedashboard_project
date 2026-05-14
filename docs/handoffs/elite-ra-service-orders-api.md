# ERA-201: Service Orders API — Handoff

## Summary
Built the complete Service Orders API: 13 endpoints covering order creation with auto-pricing, status workflow enforcement, queue/billing/approval views, bulk operations, and document attachment. Includes 82 tests (71 unit tests passing, 11 HTTP endpoint tests require PostgreSQL).

## What Was Done

### Endpoint File: `backend/app/api/v1/endpoints/service_orders.py`

**1 router registered in `router.py`:**
- `/api/v1/service-orders` — 13 endpoints

### Endpoints Built

| # | Method | Path | Description |
|---|--------|------|-------------|
| 1 | POST | /api/v1/service-orders | Create order with auto-pricing |
| 2 | GET | /api/v1/service-orders | List with 8 filters, pagination, sorting |
| 3 | GET | /api/v1/service-orders/{id} | Full detail with sos_filings data |
| 4 | PUT | /api/v1/service-orders/{id} | Update with status transition enforcement |
| 5 | GET | /api/v1/service-orders/client/{client_id} | All orders for a client |
| 6 | POST | /api/v1/service-orders/{id}/recalculate | Recalculate cost breakdown |
| 7 | GET | /api/v1/service-orders/queue | Filing Services Queue view |
| 8 | GET | /api/v1/service-orders/billing | Billing view |
| 9 | GET | /api/v1/service-orders/approvals | Approval Queue view |
| 10 | PUT | /api/v1/service-orders/{id}/assign | Assign to team member |
| 11 | PUT | /api/v1/service-orders/{id}/approve | Approve/reject order |
| 12 | POST | /api/v1/service-orders/bulk-update | Bulk update with per-order results |
| 13 | POST | /api/v1/service-orders/{id}/documents | Upload document attachment |

### Core Business Logic

**Order Creation (POST) auto-calculates:**
- Fetches client profile → validates entity_type + state_of_formation present
- Auto-determines domestic/foreign from state_of_formation vs jurisdiction
- Calls internal fee lookup (replicates /sos-filings/lookup logic)
- Looks up elite_fee from elite_pricing table (defaults to $100)
- Volume discount: 5+ entities → auto-apply tier discount to elite_fee
- Change of Agent + active RA → auto-apply COMP-BUNDLE-COA (waive elite_fee)
- Certificate of Good Standing + same-session FQ → auto-apply COMP-BUNDLE-COGS
- Pre-approval: reinstatement, conversion, miscellaneous → pending_approval
- Calls deadline engine for annual reports / RA filings
- Total = state_fee + elite_fee - discount (floor at $0)

**Status Transitions (enforced on PUT):**
```
pending_approval → pending_invoice, on_hold
pending_invoice → invoice_sent
invoice_sent → paid, overdue
paid → ready_to_file (auto-transition)
ready_to_file → assigned
assigned → in_progress, on_hold
in_progress → submitted_to_state, on_hold
submitted_to_state → completed, on_hold
on_hold → in_progress, assigned, ready_to_file
overdue → paid
completed → (terminal)
```

**Side effects on transitions:**
- → assigned: records assigned_to + timestamp
- → completed: records completed_at
- → paid: auto-transitions to ready_to_file

### Tests: `backend/tests/test_service_orders.py`
82 tests covering:
- Schema validation (8): filing_type, jurisdiction, speed_tier normalization + rejection
- Constants (8): status count, transition graph integrity, filing types, state names
- Status transitions (21): every valid transition, invalid transitions, terminal state, backward blocked
- Helper functions (11): order lookup, elite fee lookup/default, volume discount, entity count, RA check, FQ check
- Pricing logic (4): fee lookup with speed tiers, missing data, no-filing-required
- HTTP endpoints (11): route registration + validation (require PostgreSQL)
- Auto-discount logic (7): volume discount percentages, COA/COGS waivers, total floor
- Pre-approval logic (4): reinstatement, conversion, miscellaneous
- Domestic/foreign detection (3): same state, different state, case insensitive
- Paid auto-transition (1)
- Full workflow (4): happy path, approval path, on-hold recovery, overdue recovery

## Files Changed
- `backend/app/api/v1/endpoints/service_orders.py` (NEW — ~700 lines)
- `backend/app/api/v1/router.py` (MODIFIED — added router registration)
- `backend/tests/test_service_orders.py` (NEW — 82 tests)
- `BACKLOG.md` (MODIFIED — added ERA-201)
- `FILE_OWNERSHIP.md` (MODIFIED — added ERA-201 ownership)
- `docs/handoffs/elite-ra-service-orders-api.md` (NEW — this file)

## Architecture Decisions
- **Internal fee lookup** rather than calling HTTP endpoint — avoids self-HTTP call overhead, keeps logic in-process
- **Raw SQL with text()** — consistent with all other endpoints in codebase
- **Status transitions as dict** — simple, testable, no state machine library needed
- **paid → ready_to_file auto-transition** — handled at endpoint level, transparent to caller
- **Document storage** — local filesystem with configurable UPLOAD_DIR, S3 upgrade path ready

## ERA-202: Frontend Service Order Wizard

Built `NewServiceOrderWizard.tsx` — a 4-step slide-over wizard replacing the old `ServiceOrderModal`.

### Files Added/Changed
- `web-app/components/elite-ra/NewServiceOrderWizard.tsx` (NEW — ~600 lines)
- `web-app/app/api/service-orders/route.ts` (NEW — POST+GET proxy to FastAPI)
- `web-app/app/api/sos-filings/lookup/route.ts` (NEW — GET proxy for fee lookup)
- `web-app/components/elite-registered-agent/EliteRegisteredAgentView.tsx` (MODIFIED — swapped old modal for wizard)
- `web-app/components/client/CCCRegisteredAgents.tsx` (MODIFIED — renamed button to "Add Registered Agent Service")

### Wizard Steps
1. **Select Client** — searchable client list from `useClients()` context. Validates entity_type + state_of_formation present. Skipped when launched from client profile with `initialClientId`.
2. **Select Service Type** — card-style grouped selection (7 categories, 14 filing types). Shows bundle/waiver banners, approval notices.
3. **Jurisdiction + Speed** — searchable 56-jurisdiction list with domestic/foreign badge auto-detection. Speed tier radio cards from `/sos-filings/lookup`. DBA county/name fields when needed. No-filing-required warning.
4. **Review & Submit** — order summary, cost breakdown with manual discount ($ or %), filing info from SoS, client-visible toggle, internal notes. Calls `POST /service-orders`.

### Entry Points
1. Elite Registered Agent page → "New Service Order" button → opens wizard (no client pre-selected)
2. Client Profile → Compliance → Registered Agents tab → "Add Registered Agent Service" button → opens existing inline RA form (same as before, just renamed)

### Session-Level Features
- FQ order tracking: when a Foreign Qualification order is created, subsequent Certificate of Good Standing orders for the same client show "Service fee waived — bundled" banner
- Change of Agent shows "may be waived for existing RA clients" info banner

## ERA-401: Filing Queue Fix + Queue API Enhancements

### Bug Fix — Filing Queue Tab
The FilingQueueTab was calling `/api/elite-registered-agent/filing-queue` which used `filing-queue-service.ts` with `const prisma: any = null` — every call crashed.

**Fix:** Rewrote `FilingQueueTab.tsx` to fetch from `/api/service-orders` (the Next.js proxy → FastAPI) with no default status filter, giving the full-pipeline view across all statuses. Added pagination, search, status/jurisdiction filters, and summary stats.

### Enhanced Endpoints

**GET /api/v1/service-orders** and **GET /api/v1/service-orders/queue** — Added JOINs:
- `client_name` (LEFT JOIN clients)
- `assigned_to_name` (LEFT JOIN public_users, CONCAT first_name + last_name)
- `days_until_due` (calculated: due_date::date - CURRENT_DATE)
- `is_overdue` (boolean: due_date < CURRENT_DATE)

**PUT /api/v1/service-orders/{id}/assign** — Now:
- Logs activity to `service_order_activity_log`
- Creates notification in `notifications` table for the assigned user (non-blocking)

**POST /api/v1/service-orders/{id}/documents** — Added validation:
- File types: PDF, DOC, DOCX, JPG, PNG only
- Max file size: 10MB per file
- Max 5 files per order
- Logs activity on upload

**PUT /api/v1/service-orders/{id}** — Now logs status changes to activity log

### New Endpoints

| # | Method | Path | Description |
|---|--------|------|-------------|
| 14 | GET | /api/v1/service-orders/{id}/activity-log | Chronological activity log with pagination |
| 15 | POST | /api/v1/service-orders/{id}/notes | Add internal/external note |
| 16 | GET | /api/v1/service-orders/{id}/notes | List notes (filterable by is_internal) |

### Migration 094
Added two tables:
- `service_order_activity_log` — event_type, description, performed_by, metadata (JSONB), created_at
- `service_order_notes` — content, is_internal, created_by, created_at

### Files Changed
- `web-app/components/elite-registered-agent/FilingQueueTab.tsx` (REWRITTEN)
- `backend/app/api/v1/endpoints/service_orders.py` (MODIFIED — enhanced list/queue/assign/documents, added activity-log + notes)
- `backend/migrations/versions/094_service_order_activity_log_and_notes.py` (NEW)

## ERA-402: Enhanced Elite RA Tabs (Frontend)

Complete overhaul of all four tabs under Elite Registered Agent.

### Tab 1 — Filing Services Queue (`FilingServicesTab.tsx`)
Rewrote from scratch. Now fetches from `/api/service-orders/queue` instead of `/api/elite-registered-agent/ra-services`.
- Checkbox column for bulk selection
- Full columns: Entity Name, Filing Type (badge), Jurisdiction, Entity Type, Dom/For badge, Speed Tier, Status (color-coded), Assigned To (avatar or Unassigned dropdown), Priority badge, Due Date (red if overdue, yellow within 7d), Total Cost, Filing Method icon, Actions kebab menu
- Status pills filter bar (Ready to File, Assigned, In Progress, Submitted, On Hold, All)
- Dropdowns: Jurisdiction, Filing Type, Assigned To (team members), Priority
- Sortable columns (due_date, priority, total_amount, status, etc.)
- Click row → opens detail side panel with: full order info, activity log/timeline, notes (internal + external), status change dropdown (valid next statuses only), assign dropdown, priority selector, due date picker
- Bulk actions bar: "Assign To..." and "Change Priority..." with Apply buttons, calls `/api/service-orders/bulk-update`
- Kebab menu: View, Assign, Change Status, Add Note, Upload Doc

### Tab 2 — RA Annual Service (`RAAnnualServiceTab.tsx`)
Enhanced with derived RA statuses and more columns.
- Summary cards: Active, Pending Renewal, At Risk, Lapsed (clickable to filter)
- RA Status derived from billing date proximity: Active (60+ days), Pending Renewal (14-60 days), At Risk (0-14 days), Lapsed (overdue)
- New columns: Service Start Date, Next Renewal Date, Next Billing Date, Days Until Renewal (color-coded green/yellow/orange/red), Stripe Subscription status badge
- Status + jurisdiction filters, search

### Tab 3 — Filing Queue (`FilingQueueTab.tsx`)
Full pipeline view showing ALL service orders across ALL statuses.
- Status pills for all 11 statuses including: Pending Approval, Pending Invoice, Invoice Sent, Paid, Ready to File, Assigned, In Progress, Submitted, Completed, On Hold, Overdue
- Full columns matching Tab 1 plus Created date
- Sortable columns, jurisdiction + filing type filters
- Summary stat cards (Total Orders, Overdue, In Progress, Completed)
- Pagination with page count

### Tab 4 — Approval Queue (`NoChargeApprovalQueue.tsx`)
Rebuilt with proper approval workflow.
- Pending approvals table: Entity Name, Filing Type, Jurisdiction, Requested By, Approval Reason (billing_code or auto-generated), Discount/Comp Amount, Date Requested, Actions (View Details, Approve green, Reject red)
- Approve: calls `PUT /api/service-orders/{id}/approve` with `approved=true`
- Reject: opens notes modal for rejection reason, then calls with `approved=false` and notes
- View Details: modal showing full order info with approve/reject actions
- Recently Approved/Rejected audit trail (last 30 days) showing decision badges

### API Changes
- `GET /api/v1/service-orders/approvals` — now includes `client_name` via LEFT JOIN clients
- 8 new Next.js proxy routes: queue, approvals, [id]/route, [id]/approve, [id]/assign, [id]/activity-log, [id]/notes, bulk-update

### Files Changed
- `web-app/components/elite-registered-agent/FilingServicesTab.tsx` (REWRITTEN — ~700 lines)
- `web-app/components/elite-registered-agent/RAAnnualServiceTab.tsx` (REWRITTEN — ~250 lines)
- `web-app/components/elite-registered-agent/FilingQueueTab.tsx` (REWRITTEN — ~400 lines)
- `web-app/components/elite-ra/NoChargeApprovalQueue.tsx` (REWRITTEN — ~400 lines)
- `backend/app/api/v1/endpoints/service_orders.py` (MODIFIED — approvals endpoint JOIN)
- `web-app/app/api/service-orders/queue/route.ts` (NEW)
- `web-app/app/api/service-orders/approvals/route.ts` (NEW)
- `web-app/app/api/service-orders/[id]/route.ts` (NEW — GET + PUT)
- `web-app/app/api/service-orders/[id]/approve/route.ts` (NEW)
- `web-app/app/api/service-orders/[id]/assign/route.ts` (NEW)
- `web-app/app/api/service-orders/[id]/activity-log/route.ts` (NEW)
- `web-app/app/api/service-orders/[id]/notes/route.ts` (NEW — GET + POST)
- `web-app/app/api/service-orders/bulk-update/route.ts` (NEW)

## ERA-501: Service Order Completion Handlers

Built `backend/app/services/completion_handlers.py` — dispatcher pattern that fires the appropriate handler when a service order transitions to `completed`.

### Architecture
- **Dispatcher**: `handle_completion(db, order)` routes by `filing_type` to one of 8 handlers
- **Transactional**: Handlers run *before* `db.commit()` in the update endpoint — if a handler raises, the status change rolls back
- **Idempotent**: Each handler checks for existing records before creating (upsert pattern)
- **Integration point**: Called from `PUT /api/v1/service-orders/{id}` when status → completed

### Handlers

| # | Filing Type(s) | Actions |
|---|----------------|---------|
| 1 | registered_agent | Upsert `registered_agents` record, create/update `registered_agent_services` entry (ACTIVE, billing dates), flag for Stripe subscription creation |
| 2 | dba_trade_name | Create DBA record, look up renewal period from `sos_filings`, schedule renewal if applicable |
| 3 | corp_annual_report, llc_annual_report | Log with confirmation_number, calculate next deadline via deadline engine, create next-year draft order (pending_invoice), link parent→child |
| 4 | change_of_agent | Update `registered_agents` record with Elite RA as provider, update `registered_agent_services` to ACTIVE |
| 5 | foreign_qualification | Create RA record for new state, flag RA service recommendation if not already ordered |
| 6 | dissolution, withdrawal | Terminate RA services in jurisdiction, put pending orders on hold, flag Stripe subscriptions for cancellation, create notification |
| 7 | certificate_of_good_standing | Log with confirmation_number, note certificate documents |
| 8 | Generic (reinstatement, conversion, amendment, misc, other) | Log with confirmation_number, detect recurring frequency from sos_filings, reinstatement checks for overdue annual reports |

### Files Changed (ERA-501)
- `backend/app/services/completion_handlers.py` (NEW — ~580 lines, 8 handlers + dispatcher)
- `backend/app/api/v1/endpoints/service_orders.py` (MODIFIED — added import + completion handler call in PUT endpoint)
- `backend/tests/test_completion_handlers.py` (NEW — 79 tests, all passing)
- `BACKLOG.md` (MODIFIED — added ERA-501)
- `FILE_OWNERSHIP.md` (MODIFIED — added ERA-501 ownership)
- `docs/handoffs/elite-ra-service-orders-api.md` (MODIFIED — this section)

### Tests: `backend/tests/test_completion_handlers.py`
79 tests covering:
- Constants (6): fees, provider, lead days, handler map coverage
- Dispatcher routing (11): every filing type + unknown fallback
- Registered Agent handler (8): create/update RA, create/update service, Stripe flag, idempotency
- DBA handler (6): create record, skip duplicate, renewal scheduling, county in notes
- Annual Report handler (6): next-year draft, parent linking, deadline calc, graceful failure
- Change of Agent handler (4): update/create RA, provider value
- Foreign Qualification handler (5): create RA, skip existing, recommend service
- Dissolution/Withdrawal handler (7): terminate RA, flag Stripe subs, notification, action word
- Certificate of Good Standing handler (4): store cert, no cert, confirmation number, edge case
- Generic handler (7): log, recurring frequency, reinstatement overdue checks
- Parse date helper (6): ISO, date string, datetime obj, date obj, None, Z suffix
- DBA renewal years (6): annual/biennial/5yr/10yr/none/null
- Idempotency (3): RA, DBA, FQ duplicate prevention

## What's Next
- Wire "Add Registered Agent Service" button to open the wizard instead of inline form
- Stripe invoice integration (create invoice on → invoice_sent)
- Email notifications on status transitions
- WebSocket/SSE for real-time queue updates
- S3 document storage (currently local filesystem)
- Redis caching for queue/billing views
- Client portal: filter notes with `include_internal=false`
- Document upload UI in side panel (currently opens detail panel only)

## Gotchas
- The `paid` status auto-transitions to `ready_to_file` — callers setting status to "paid" will see "ready_to_file" in the response
- `miscellaneous` filing type requires approval (hardcoded in endpoint, not in REQUIRES_APPROVAL_FILING_TYPES set)
- Deadline engine is called but failures are non-blocking (logged as warning)
- Volume discount only applies when no manual discount is set (manual takes precedence)
- HTTP endpoint tests require PostgreSQL — run full suite with Docker
- Activity log and notification inserts are non-blocking — failures are logged as warnings, not raised
- The old `filing-queue-service.ts` (Prisma-based) is now dead code — can be cleaned up
