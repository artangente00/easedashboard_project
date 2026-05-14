# ERA-301: Stripe Integration for Elite RA Service Order Billing — Handoff

## Summary
Built Stripe billing integration for Elite RA service orders: invoice creation, webhook handling, RA subscription management, invoice detail retrieval, and annual filing order creation. All endpoints use the separate Elite RA Stripe account (`STRIPE_SECRET_KEY_ELITE_RA`). 39 tests, all passing.

### ERA-602 Test Quality Fixes (2026-03-21)
Fixed tautological tests and added missing coverage per code review:
- **Tautological fixes**: Removed `500` from acceptable status codes in endpoint tests, replaced arithmetic-in-test with production `_recalculate_total()` calls, replaced `assert count >= 0` with specific assertions, added SQL parameter verification to annual filing order tests
- **New coverage (37 tests in test_era602_fixes.py)**: Tenant isolation (10), webhook deduplication (3), volume discount boundaries (6), overdue detection (4), dissolution effects (3), entity type fee variations (4), Stripe customer creation (3), approval thresholds (4)
- **Total**: 577 tests passing (29 errors are pre-existing `docxtpl` missing module, 2 failures are pre-existing auth endpoint checks)

## What Was Done

### Service Layer: `backend/app/services/elite_ra_stripe_service.py` (MODIFIED)
Added 5 new functions to the existing Elite RA Stripe service:

| Function | Description |
|----------|-------------|
| `create_service_order_invoice()` | Creates Stripe invoice for a service order in `pending_invoice` status. Single line item: "{Filing Type} — {Jurisdiction}". Finalizes + sends invoice, updates order to `invoice_sent`. |
| `handle_service_order_webhook()` | Handles `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`. Idempotent — checks current order status before updating. Also updates legacy billing_items. |
| `create_ra_subscription()` | Creates $125/year Stripe subscription for RA renewals. Only for `registered_agent` orders in `completed` status. Send-invoice collection with 14-day terms. |
| `get_service_order_invoice()` | Proxies to Stripe API to fetch invoice details (URL, status, amount, PDF). |
| `create_annual_filing_order()` | Creates child service order from parent for annual filing renewal. Copies all fields, links via `parent_order_id`/`next_order_id`, sets `pending_invoice`. |

### Endpoints: `backend/app/api/v1/endpoints/service_order_billing.py` (NEW)
Two routers registered in `router.py`:

| # | Method | Path | Auth | Description |
|---|--------|------|------|-------------|
| 1 | POST | /api/v1/service-orders/{id}/create-invoice | JWT | Create + send Stripe invoice |
| 2 | POST | /api/v1/webhooks/elite-stripe | None (Stripe signature) | Webhook handler |
| 3 | POST | /api/v1/service-orders/{id}/create-ra-subscription | JWT | $125/yr RA renewal subscription |
| 4 | GET | /api/v1/service-orders/{id}/invoice | JWT | Invoice details from Stripe |
| 5 | POST | /api/v1/service-orders/{id}/create-annual-filing-order | JWT | Child order for annual renewal |

### Tests: `backend/tests/test_service_order_billing.py` (NEW)
39 tests covering:
- **Invoice creation (7):** happy path, description format, wrong status, zero amount, not found, status update, metadata
- **Webhook handling (8):** invoice.paid transition, idempotency, overdue recovery, payment_failed, subscription.updated, unhandled event, event_id, invalid signature
- **RA subscription (6):** happy path, wrong filing type, wrong status, existing subscription, price constant, metadata
- **Invoice details (3):** happy path, no invoice, order not found
- **Annual filing order (6):** child creation, pending_invoice status, parent linking, field copying, not found, custom due_date
- **Route registration (5):** router paths, prefixes, tags
- **Edge cases (4):** missing jurisdiction name, cent conversion, orphan webhook, fee constant

## Architecture Decisions

- **Separate webhook endpoint** (`/webhooks/elite-stripe`) from existing `/elite-ra-billing/webhooks/stripe` — the existing one handles billing_items/filing_queue; the new one handles service_orders. Both verify against `STRIPE_WEBHOOK_SECRET_ELITE_RA`.
- **Idempotent webhook handling** — checks current order status before updating. `invoice.paid` only transitions from `invoice_sent` or `overdue`. Already-processed orders are silently skipped.
- **Legacy billing_items fallback** — webhook handler also updates billing_items table for backward compatibility with the older billing flow.
- **Single line item per invoice** — per spec, one line item combining state fee + Elite fee: "{Filing Type} — {Jurisdiction}".
- **RA subscription uses per-order pricing** — creates a new Stripe Price per subscription (not a shared product) to support jurisdiction-specific naming.
- **Annual filing order** — full copy of parent order fields with new ID, linked via `parent_order_id`/`next_order_id` self-referential FKs.

## Environment Variables (already configured)
```
STRIPE_SECRET_KEY_ELITE_RA    # Elite RA Stripe secret key
STRIPE_WEBHOOK_SECRET_ELITE_RA  # Elite RA webhook signing secret
```

No new env vars needed — these already exist in `config.py` from the initial Elite RA Stripe setup.

## Files Changed
- `backend/app/services/elite_ra_stripe_service.py` (MODIFIED — added 5 functions + imports)
- `backend/app/api/v1/endpoints/service_order_billing.py` (NEW — 5 endpoints, 2 routers)
- `backend/app/api/v1/router.py` (MODIFIED — registered 2 new routers)
- `backend/tests/test_service_order_billing.py` (NEW — 39 tests)
- `BACKLOG.md` (MODIFIED — added ERA-301)
- `FILE_OWNERSHIP.md` (MODIFIED — added ERA-301 ownership)
- `docs/handoffs/elite-ra-stripe-billing.md` (NEW — this file)

## Stripe Webhook Setup
Register the new webhook endpoint in Stripe Dashboard for the Elite RA account:
- **URL:** `https://api.easecompliance.ai/api/v1/webhooks/elite-stripe`
- **Events:** `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`
- **Signing secret** → set as `STRIPE_WEBHOOK_SECRET_ELITE_RA`

## ERA-302: Elite RA Billing Management View (Frontend)

### What Was Done

**Sidebar Route Fix:** Changed Elite RA → Billing sidebar link from `/billing` (global) to `/elite-registered-agent?tab=billing` (dedicated Elite RA billing tab).

**Backend Enhancements:** `backend/app/api/v1/endpoints/service_orders.py`
- Added `GET /service-orders/billing/summary` — aggregated totals by status (pending_invoice, invoice_sent, paid, overdue) with count + total_amount per status. Supports filters: client_id, filing_type, jurisdiction_code, date_from, date_to, search.
- Enhanced `GET /service-orders/billing` — added filing_type, jurisdiction_code, date_from, date_to, search filters. Added sort_by/sort_dir params. JOINs clients table for client_name.

**New Frontend Component:** `web-app/components/elite-ra/EliteRABillingTab.tsx`
- 4 summary cards: Pending Invoice (yellow), Invoice Sent (blue), Paid (green), Overdue (red)
- Filter bar: status pills, client/entity search, filing type dropdown, date range pickers
- Full table: checkbox, invoice #, client/entity, filing type, jurisdiction, speed tier, state fee/elite fee/discount/total columns, status badge, due date, actions
- Actions: "Create Invoice" (pending_invoice), "View" (opens Stripe URL), "Resend" (invoice_sent)
- Bulk actions: "Create Invoices" for multiple selected, "Export to CSV"
- Pagination with page controls

**Elite RA View Integration:** `web-app/components/elite-registered-agent/EliteRegisteredAgentView.tsx`
- Added "Billing" as 5th tab (with DollarSign icon)
- Routes via `?tab=billing` query param

**Client Profile Update:** `web-app/components/client/BillingView.tsx`
- Added "Filing Service Invoices" section with Shield icon + "Elite RA" badge
- Shows one-time filing service orders separate from subscription invoices
- Columns: Invoice #, Filing Type, Jurisdiction, Amount, Status, Date, Actions (View in Stripe)
- Fetches from `GET /api/service-orders?client_id={id}`

**API Proxy Routes (New):**
- `web-app/app/api/service-orders/billing/route.ts` — proxies GET to `/service-orders/billing`
- `web-app/app/api/service-orders/billing/summary/route.ts` — proxies GET to `/service-orders/billing/summary`
- `web-app/app/api/service-orders/[id]/create-invoice/route.ts` — proxies POST to `/service-orders/{id}/create-invoice`
- `web-app/app/api/service-orders/[id]/invoice/route.ts` — proxies GET to `/service-orders/{id}/invoice`

### Files Changed (ERA-302)
- `web-app/components/Layout.tsx` (sidebar link fix)
- `web-app/components/elite-registered-agent/EliteRegisteredAgentView.tsx` (billing tab)
- `web-app/components/elite-ra/EliteRABillingTab.tsx` (NEW — main billing view)
- `web-app/components/client/BillingView.tsx` (filing service invoices section)
- `web-app/app/api/service-orders/billing/route.ts` (NEW)
- `web-app/app/api/service-orders/billing/summary/route.ts` (NEW)
- `web-app/app/api/service-orders/[id]/create-invoice/route.ts` (NEW)
- `web-app/app/api/service-orders/[id]/invoice/route.ts` (NEW)
- `backend/app/api/v1/endpoints/service_orders.py` (billing summary + enhanced filters)

## ERA-602 Code Review Fixes (2026-03-21)

### Migration 096: Tenant Isolation + Soft Deletes
- Added `tenant_id` (NOT NULL) to `service_order_activity_log`, `service_order_notes`, `tenant_settings`
- Backfilled NULL `tenant_id` with placeholder `00000000-0000-0000-0000-000000000001` across all 8 Elite RA tables
- Made `tenant_id` NOT NULL on all 8 tables: sos_filings, elite_pricing, service_orders, no_charge_rules, volume_discount_tiers, tenant_settings, service_order_activity_log, service_order_notes
- Added `deleted_at` (TIMESTAMPTZ, nullable) + index on all 8 tables
- Fixed `tenant_settings` unique constraint from global `UNIQUE(key)` to per-tenant `UNIQUE(tenant_id, key)`
- Changed `service_orders.client_id` FK from `ON DELETE CASCADE` to `ON DELETE RESTRICT`
- Added tenant_id indexes on activity_log, notes, tenant_settings

### Migration 097: Data Integrity
- Replaced `sos_filings` unique constraint with functional index using `COALESCE(county_or_locality, '')` to prevent NULL-duplicate rows
- Standardized `entity_type_applicability`: 'corp' → 'corporation' (matches seed data, migration 092, frontend)
- Standardized `entity_type` in service_orders: 'corp' → 'corporation'
- Normalized empty-string `county_or_locality` to NULL in both tables
- Safety-net backfill for any remaining NULL tenant_id in seed tables

### Model Changes (`backend/app/models/elite_ra.py`)
- Created `SoftDeleteMixin` in `base.py` with `deleted_at` column + `not_deleted()` classmethod
- Applied `SoftDeleteMixin` to all 8 Elite RA models
- Changed `ServiceOrder.client_id` FK from CASCADE to RESTRICT
- Made `tenant_id` NOT NULL (was Optional) on all models
- Added 3 new models: `TenantSetting`, `ServiceOrderActivityLog`, `ServiceOrderNote`
- Removed orphaned `UniqueConstraint` from `SosFiling.__table_args__` (now a functional index)

### Tests: `backend/tests/test_era602_fixes.py` (NEW)
29 tests covering: SoftDeleteMixin, tenant_id NOT NULL enforcement, unique constraints, entity type standardization, ON DELETE RESTRICT, new models, deleted_at indexes.

### Production Note
Placeholder tenant `00000000-0000-0000-0000-000000000001` must be replaced with real tenant_id values before deploying migration 096. Run a manual UPDATE first, or coordinate with the data team.

### ERA-602 Frontend Fixes (2026-03-21)

**Issue #4 — Direct backend calls replaced with Next.js proxy routes:**
- Created 11 proxy routes under `web-app/app/api/`:
  - `/api/sos-filings/jurisdictions` (GET)
  - `/api/sos-filings/state/[stateCode]` (GET)
  - `/api/sos-filings` (POST)
  - `/api/sos-filings/[id]` (PUT)
  - `/api/elite-pricing` (GET), `/api/elite-pricing/[id]` (PUT)
  - `/api/volume-discounts` (GET), `/api/volume-discounts/[id]` (PUT)
  - `/api/no-charge-rules` (GET), `/api/no-charge-rules/[id]` (PUT)
  - `/api/admin/bulk-import` (POST — preview + apply)
- Updated SosFilingsTab, SosFilingsStateDetail, ElitePricingSettings, ConfigTableEditor to use proxy routes
- Verified zero `/api/v1/` calls remain in any component file

**Issue #6 — NoChargeApprovalQueue authorization:**
- Added role-based approval thresholds via AuthContext:
  - Director (super_admin, admin): unlimited approval authority
  - Manager (team_member, compliance_officer): can approve up to $500 discount
  - Other roles: cannot see approve/reject buttons
- Approval level badges on each pending order (Manager Approval / Director Approval Required)
- Threshold indicator in header showing current user's approval limit
- Detail modal respects same role checks

**Issue #13a — DBA county validation:**
- Added `COUNTY_REQUIRED_STATES` set (CA, CT, DE, MA, NV, NC)
- `canProceedStep3` now requires `countyOrLocality` when filing is DBA in a county-required state
- County field shows required indicator (*) and validation message when empty

**Issue #13b — Resend Invoice idempotency:**
- Added `resendInvoice()` with confirmation dialog: "This will create a new invoice. The previous invoice will be voided. Continue?"
- Resend button now calls `resendInvoice` instead of `createInvoice` directly

**Issue #13c — Recent approvals date filter:**
- Added `updated_at` field to ServiceOrder interface
- `fetchRecent` now filters to orders with `updated_at` within last 30 days
- Sorts by `updated_at` instead of `created_at` for accurate recency

**Issue #13d — FILING_TYPE_LABELS deduplication:**
- Created `web-app/lib/constants/filing-types.ts` with unified `SERVICE_ORDER_FILING_TYPE_LABELS`
- Updated 7 files to import from shared constant:
  - SosFilingsStateDetail, NoChargeApprovalQueue, EliteRABillingTab
  - FilingQueueTab, FilingServicesTab, BillingView, CCCRegisteredAgents

**Issue #13e — Client-side search on paginated data:**
- FilingQueueTab: converted to server-side search with 300ms debounce, passes `search` query param
- FilingServicesTab: same — server-side search with debounce
- Note: backend `/service-orders` and `/service-orders/queue` endpoints already support `search` param

### Files Changed (ERA-602 Frontend)
- `web-app/lib/constants/filing-types.ts` (NEW — shared filing type labels)
- `web-app/app/api/sos-filings/` (NEW — 4 proxy routes)
- `web-app/app/api/elite-pricing/` (NEW — 2 proxy routes)
- `web-app/app/api/volume-discounts/` (NEW — 2 proxy routes)
- `web-app/app/api/no-charge-rules/` (NEW — 2 proxy routes)
- `web-app/app/api/admin/bulk-import/route.ts` (NEW)
- `web-app/components/admin/SosFilingsTab.tsx` (proxy routes)
- `web-app/components/admin/SosFilingsStateDetail.tsx` (proxy routes + shared labels)
- `web-app/components/admin/ElitePricingSettings.tsx` (proxy routes)
- `web-app/components/admin/ConfigTableEditor.tsx` (bulk import proxy)
- `web-app/components/elite-ra/NoChargeApprovalQueue.tsx` (rewritten — auth + date filter + labels)
- `web-app/components/elite-ra/EliteRABillingTab.tsx` (shared labels + resend confirmation)
- `web-app/components/elite-ra/NewServiceOrderWizard.tsx` (county validation)
- `web-app/components/elite-registered-agent/FilingQueueTab.tsx` (shared labels + server search)
- `web-app/components/elite-registered-agent/FilingServicesTab.tsx` (shared labels + server search)
- `web-app/components/client/BillingView.tsx` (shared labels)
- `web-app/components/client/CCCRegisteredAgents.tsx` (shared labels)

### Decisions Needed
- ConfigTableEditor still uses direct `/api/v1${endpoint}` calls for CRUD on requirements config tables. These are pre-existing non-ERA endpoints. Should these also get proxy routes?

## What's Next
- **ERA-303:** Billing automation — scheduled job to call `create-annual-filing-order` when deadlines approach
- **ERA-304:** Email notifications on invoice sent / payment received
- RA subscription management UI (cancel, update payment method)
- Stripe Customer Portal integration for self-service invoice payments
- Replace placeholder tenant_id in production data before deploying 096

## Gotchas
- The `paid` status auto-transitions to `ready_to_file` — both the webhook handler and the existing ERA-201 PUT endpoint implement this. The webhook does `invoice_sent → ready_to_file` directly (skipping the transient `paid` state) since the payment is confirmed.
- Two webhook endpoints exist for Elite RA Stripe: `/elite-ra-billing/webhooks/stripe` (billing_items) and `/webhooks/elite-stripe` (service_orders). Both should be registered in Stripe. The new handler also updates billing_items for backward compat.
- RA subscription creates a new Stripe Price per order — this is intentional for jurisdiction-specific product names, but means you cannot share pricing across subscriptions.
- The `create_annual_filing_order` function copies cost fields from the parent. If pricing has changed, the new order should be recalculated via the existing `/recalculate` endpoint before invoicing.

## ERA-602: Code Review Fixes (2026-03-21)

### What Was Done

**Issue #1 — Tenant Isolation (4 files):**
- `elite_ra_stripe_service.py`: Added tenant_id filter to all client/order lookups. Added `_get_tenant_id()` helper. All INSERTs now include tenant_id.
- `notifications.py`: Added tenant_id to all SELECT, UPDATE, INSERT queries. Uses `current_setting('app.current_tenant_ids')` for defense-in-depth alongside RLS.
- `notification_service.py`: Added tenant_id param to `_create_notification()`. INSERT now populates tenant_id column. Added tenant_id to `_check_preference()`.
- `completion_handlers.py`: All `_log_order_activity()` and `_create_notification()` calls now pass tenant_id from the order dict. All handler functions accept tenant_id kwarg.

**Issue #5 — Stripe Integration:**
- **Event idempotency**: New `stripe_processed_events` table (migration 098). Webhook handler checks for existing event before processing; records event after success. Duplicate events return 200 immediately.
- **Price reuse**: `create_ra_subscription` checks tenant_settings cache and Stripe price list before creating new Price. Caches price_id in tenant_settings for reuse.
- **Stripe/DB rollback**: `create_service_order_invoice` voids Stripe invoice if DB update fails. `create_ra_subscription` cancels subscription if DB fails. Compensation failures logged for manual review.

**Issue #8 — Column Mismatch:**
- `completion_handlers._create_notification` fixed: `message` → `body` column name. Matches migration 081 schema.
- Audited all notification INSERTs across codebase — `notification_service.py` and `notifications.py` already used `body`.

**Issue #9 — Notification Triggers:**
- Wired notification calls into `service_orders.py` PUT endpoint for: assigned, completed, pending_approval, invoice_sent, ready_to_file/in_progress/submitted_to_state transitions.
- Wired approval notification on order creation when `requires_approval=True`.
- Fixed `notification_service.py` line 620: `so.jurisdiction` → `COALESCE(so.jurisdiction_name, so.jurisdiction_code)`.
- All notification calls are non-blocking (wrapped in try/except).

### Migration
- `098_stripe_processed_events.py` — Creates `stripe_processed_events` table with UNIQUE on `stripe_event_id`.

### Tests
- `tests/test_era602_code_review.py` — 20 new tests covering: event dedup (2), price reuse (2), rollback (2), column names (2), notification triggers (4), tenant isolation (8).
- All 39 existing `test_service_order_billing.py` tests still pass.
- Updated `_mock_db_for_order` helper in existing tests to handle new `stripe_processed_events` and `current_setting` queries.

### Files Changed
- `backend/app/services/elite_ra_stripe_service.py` (tenant isolation, idempotency, price reuse, rollback)
- `backend/app/api/v1/endpoints/notifications.py` (tenant isolation on all queries)
- `backend/app/services/notification_service.py` (tenant_id in INSERT, jurisdiction fix)
- `backend/app/services/completion_handlers.py` (column fix, tenant_id threading)
- `backend/app/api/v1/endpoints/service_orders.py` (notification trigger wiring)
- `backend/migrations/versions/098_stripe_processed_events.py` (NEW)
- `backend/tests/test_era602_code_review.py` (NEW — 20 tests)
- `backend/tests/test_service_order_billing.py` (mock fix for new queries)
