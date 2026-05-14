# Billing Handoff — BILL-001

## What Was Done

### New Components
- **CreateSubscriptionModal** (`web-app/app/billing/components/CreateSubscriptionModal.tsx`)
  - Searchable client dropdown (filters clients without active subscriptions)
  - Tier selection as radio cards in a 2-column grid
  - Calls `POST /billing/subscribe/{clientId}` with `{ tier }`
  - Loading state, toast notifications, error handling

- **ChangeTierModal** (`web-app/app/billing/components/ChangeTierModal.tsx`)
  - Shows all 6 tiers, current tier marked and disabled
  - Upgrade/downgrade indicator with prorated billing note
  - Calls `PATCH /billing/subscribe/{clientId}` with `{ new_tier }`

- **CancelSubscriptionModal** (`web-app/app/billing/components/CancelSubscriptionModal.tsx`)
  - Confirmation dialog with warning
  - Radio toggle for "at period end" (default) vs "immediately"
  - Calls `POST /billing/cancel/{clientId}` with `{ at_period_end }`

### Updated Components
- **SubscriptionsTab** (`web-app/app/billing/components/SubscriptionsTab.tsx`)
  - Added "New Subscription" button in header (EASE team only)
  - Replaced single "Manage" button with 3-dot action menu for EASE team:
    - Change Tier, Manage in Stripe, Cancel
  - Non-EASE users still see the original "Manage" button
  - Wired all three modals with proper state management
  - Computes `clientsWithoutSubs` for the create modal

- **BillingView** (`web-app/components/client/BillingView.tsx`)
  - Added "Change Plan" button next to plan title (EASE team only, when active sub exists)
  - Added "Cancel Subscription" text link below billing period (EASE team, non-cancelled subs)
  - Both modals wired to refresh summary + subscriptions on success

## Backend Endpoints Used (Already Exist)
- `POST /billing/subscribe/{client_id}` — Create subscription
- `PATCH /billing/subscribe/{client_id}` — Change tier
- `POST /billing/cancel/{client_id}` — Cancel subscription
- `GET /billing/subscriptions/{client_id}` — List subscriptions
- `GET /billing/portal/{client_id}` — Stripe portal URL

## Needs from Backend
None — all required endpoints already exist.

## Gotchas
- The `allSubs` array in SubscriptionsTab now includes `clientId` to support the action menu routing
- Tier order is hardcoded in the modals (launch=0 through enterprise_plus=5) for upgrade/downgrade detection
- BillingView passes "This Client" as clientName to modals since it doesn't have the client name in props

## What's Next
- Could add reactivation support (re-subscribe after cancellation)
- Could add `lo_band_price_id` support to CreateSubscriptionModal if needed
- Could improve BillingView to pass actual client name from parent context

---

# Revenue Dashboard — REV-001

## What Was Done

### Problem
`GET /api/v1/billing/revenue/dashboard` (and the older `/revenue/summary`) returned all $0 because they derived MRR from `clients.tier` / `clients.billing_status` columns which are mostly empty in the database.

### Fix
Rewrote the `revenue_dashboard` endpoint in `billing.py` to:
1. **Query Stripe directly** — fetches all active subscriptions via `GET /v1/subscriptions?status=active` with expanded price data
2. **Match to EASE clients** — builds a `stripe_customer_id → client` lookup from the `clients` table, maps each subscription to its client
3. **Calculate real MRR** — sums `unit_amount * quantity` for each subscription item, normalizes yearly prices to monthly
4. **5-minute in-memory cache** — avoids hammering Stripe on every dashboard load

### Response Shape
```json
{
  "total_mrr": 85500.00,
  "total_arr": 1026000.00,
  "arr_goal": 1750000,
  "arr_progress_pct": 58.6,
  "active_subscriptions": 32,
  "clients": [
    {
      "client_id": "uuid",
      "client_name": "Acme Mortgage",
      "stripe_customer_id": "cus_xxx",
      "mrr": 2599.00,
      "arr": 31188.00,
      "subscription_id": "sub_xxx",
      "status": "active"
    }
  ]
}
```

### Files Changed
- `backend/app/api/v1/endpoints/billing.py` — replaced `revenue_dashboard` function (same URL: `GET /billing/revenue/dashboard`)

### Gotchas
- Cache is per-process (in-memory dict). If running multiple ECS tasks, each has its own cache. Fine for current scale — switch to Redis if needed later.
- Subscriptions not matched to a client appear as `"Unknown (cus_xxx)"` — this means the Stripe customer exists but has no `stripe_customer_id` in the clients table.
- The old `/revenue/summary` and `/revenue/clients` endpoints (in `revenue.py`) still use the DB-column approach. They could be deprecated now that this endpoint exists.

### What's Next
- ~~Frontend revenue dashboard should switch from `/api/revenue/summary` to `/api/billing/revenue/dashboard`~~ **Done in REV-002**
- Consider deprecating the old `revenue.py` summary/clients endpoints (still used for client metadata)
- Move cache to Redis (PERF-001) if cache inconsistency across ECS tasks becomes an issue

---

# Frontend Revenue Proxy — REV-002

## What Was Done

### Problem
The Next.js API routes `/api/revenue/summary` and `/api/revenue/clients` proxied to backend endpoints that derived revenue from `clients.tier` DB columns — which are mostly empty, producing $0 MRR across the board. Meanwhile, REV-001 added a working Stripe-powered endpoint at `/billing/revenue/dashboard` with real MRR data.

### Fix
Updated both frontend proxy routes to fetch from the new Stripe-powered endpoint in parallel with the legacy endpoints, merging the best of each:

**`/api/revenue/summary`** (`web-app/app/api/revenue/summary/route.ts`)
- Fetches `/billing/revenue/dashboard` (Stripe MRR/ARR) + `/revenue/summary` (total/active client counts) in parallel
- Returns `SummaryData` shape: `{ total_clients, active_clients, mrr, arr, arr_goal, arr_progress_pct }`
- MRR/ARR come from Stripe; client counts come from legacy DB query (includes non-subscribed clients)

**`/api/revenue/clients`** (`web-app/app/api/revenue/clients/route.ts`)
- Fetches `/billing/revenue/dashboard` (per-client Stripe MRR) + `/revenue/clients` (full client metadata) in parallel
- Builds a `client_id → mrr` lookup from Stripe data
- Overlays real `total_monthly_revenue` and `annual_value` onto each client row
- Preserves all other metadata fields (nmls_number, service_tier, relationship_owner, etc.)

### Files Changed
- `web-app/app/api/revenue/summary/route.ts` — rewrote to merge Stripe + legacy
- `web-app/app/api/revenue/clients/route.ts` — rewrote to merge Stripe MRR onto client rows

### Gotchas
- Both routes gracefully degrade: if the Stripe endpoint fails, they fall back to legacy data (tier-derived revenue)
- Clients without a Stripe subscription will show `total_monthly_revenue: 0` (correct — they have no active subscription)
- The legacy `/revenue/clients` endpoint is still needed for non-revenue metadata (status, tier label, owner, LO count, etc.)
- Two backend requests per frontend call — acceptable since the Stripe endpoint is cached for 5 minutes

### What's Next
- Could consolidate into a single backend endpoint that returns both Stripe MRR + full client metadata
- Could deprecate the old `/revenue/summary` endpoint (only used for client counts now)
- Revenue trend chart (`/api/revenue/trend`) still uses static seed data — needs Stripe historical tracking

---


### What Was Done
1. **Migration 086** — Added `relationship_owner_id` UUID FK column on `clients` → `public_users.id` (nullable, ON DELETE SET NULL). Indexed with partial WHERE deleted_at IS NULL.
2. **GET /api/v1/admin/team-members** — Returns EASE internal staff (is_ease_team=TRUE, client_id IS NULL) with id, full_name, email, role. Used for owner assignment dropdowns.
3. **PATCH /api/v1/clients/{client_id}/relationship-owner** — Accepts `{ owner_id: UUID | null }`. Validates owner is EASE team member. Null clears assignment.
4. **Updated GET /api/v1/revenue/clients** — Changed LEFT JOIN from `primary_ease_owner_id` to `relationship_owner_id` for the `relationship_owner` column.
5. **Updated GET /api/v1/billing/revenue/dashboard** — Added `relationship_owner` field to each client row and `revenue_by_owner` aggregation array (owner, mrr, client count).
6. **Client model** — Added `relationship_owner_id` mapped column to Client ORM class.

### Files Changed
- `backend/migrations/versions/086_add_relationship_owner_id_to_clients.py` (new)
- `backend/app/api/v1/endpoints/admin_team.py` (new)
- `backend/app/api/v1/endpoints/clients.py` — added PATCH relationship-owner endpoint
- `backend/app/api/v1/endpoints/revenue.py` — updated JOIN to relationship_owner_id
- `backend/app/api/v1/endpoints/billing.py` — added owner to dashboard query + revenue_by_owner
- `backend/app/api/v1/router.py` — registered admin_team router
- `backend/app/models/client.py` — added relationship_owner_id column
- `backend/tests/test_relationship_owner.py` (new)

### Gotchas
- `relationship_owner_id` is separate from `primary_ease_owner_id`. The latter was used before but points to a different concept. Revenue queries now use `relationship_owner_id`.
- The `contracts.relationship_owner` VARCHAR column still exists for legacy/manual data. The new `clients.relationship_owner_id` is the proper FK-backed field.
- revenue_by_owner in billing dashboard aggregates from Stripe subscription data — only clients with active Stripe subscriptions appear.

### What's Next
- Frontend: Add relationship owner dropdown to client profile and revenue table (consuming admin/team-members + PATCH endpoint)
- Migrate existing `contracts.relationship_owner` text values to `clients.relationship_owner_id` UUIDs via backfill script
- Add relationship owner filter to revenue/clients endpoint

---

# Stripe Customer Matching — REV-008

## What Was Done

### Problem
Stripe customers are not always linked to EASE clients. The revenue dashboard shows "Unknown (cus_xxx)" for unlinked customers. Admins need a way to fuzzy-match Stripe customers to EASE clients and bulk-link them.

### New Endpoints

#### `GET /api/v1/admin/stripe-customer-match`
Lists all Stripe customers (paginates through all) and fuzzy-matches each to an EASE client. Matching strategy (in priority order):
1. `customer.metadata.ease_company_id` or `client_id` → exact match (confidence 1.0)
2. 2. Existing `clients.stripe_customer_id` link  exact match (confidence 1.0)
3. Fuzzy company name match — normalizes names (strips LLC/Inc/Corp suffixes, lowercases), then uses token-overlap similarity (Jaccard + substring containment)

Returns sorted by confidence descending:
```json
[
  {
    "stripe_customer_id": "cus_xxx",
    "stripe_name": "Acme Mortgage LLC",
    "stripe_email": "billing@acme.com",
    "matched_client_id": "uuid",
    "matched_client_name": "Acme Mortgage",
    "confidence_score": 1.0
  }
]
```

#### `POST /api/v1/admin/stripe-customer-match/link`
Links a single Stripe customer to an EASE client. Validates both IDs exist. Prevents duplicate links (409 if stripe_customer_id already linked to a different client).
```json
{ "client_id": "uuid", "stripe_customer_id": "cus_xxx" }
```

#### `POST /api/v1/admin/stripe-customer-match/bulk-link`
Batch version — links multiple Stripe customers at once. Returns count of successful links + error messages for failures.
```json
{ "links": [{ "client_id": "uuid", "stripe_customer_id": "cus_xxx" }, ...] }
```

### Files Changed
- `backend/app/api/v1/endpoints/stripe_customer_match.py` — New endpoint module (3 endpoints)
- `backend/app/api/v1/router.py` — Registered new router
- `backend/tests/test_stripe_customer_match.py` — 14 tests (fuzzy matching, auth, validation)

### Auth
All endpoints require `require_admin` (admin-only with tenant context).

### Gotchas
- The fuzzy matching uses a 0.3 confidence threshold — matches below this are excluded
- Name normalization strips common business suffixes (LLC, Inc, Corp, Ltd, Co) for better matching
- The GET endpoint paginates through ALL Stripe customers — may be slow for large Stripe accounts. Consider adding Redis caching if needed.
- Bulk link validates each pair individually and commits at the end — partial success is possible

### What's Next
- Frontend admin UI for reviewing and approving matches
- Consider adding Levenshtein distance for better fuzzy matching (current token-overlap works well for company names)
- Consider caching the Stripe customer list (similar to revenue dashboard 5-min cache)

---

## REV-011 — Relationship Owner Dropdown on Client Profile

### What Was Done
- Added "Relationship Owner" dropdown to the Company Details section of `CompanyProfileTab.tsx`
- Created Next.js proxy route `GET /api/admin/team-members` → backend `GET /api/v1/admin/team-members`
- Created Next.js proxy route `PATCH /api/clients/[id]/relationship-owner` → backend `PATCH /api/v1/clients/{id}/relationship-owner`
- Updated backend `company-profile` GET to include `relationship_owner_id` in response
- Dropdown fetches EASE team members on mount, shows "Unassigned" as default
- On change, PATCHes immediately with optimistic UI and success/error toast
- Styled to match existing Company Details form fields (same `inputStyle`/`labelStyle`)

### Files Changed
- `web-app/components/client/CompanyProfileTab.tsx` — dropdown + state + handler
- `web-app/app/api/admin/team-members/route.ts` — new proxy route
- `web-app/app/api/clients/[id]/relationship-owner/route.ts` — new proxy route
- `backend/app/api/v1/endpoints/company_profile.py` — added `relationship_owner_id` to SELECT

### Dependencies
- REV-010 (backend migration + endpoints) must be merged first

### What's Next
- Revenue dashboard client table already shows `relationship_owner` — no changes needed
- Consider adding relationship owner filter/sort on revenue dashboard
# Revenue Dashboard Fields — REV-009 / REV-018

## What Was Done

### Problem
The revenue dashboard returned per-client rows with only MRR/ARR and basic identifiers. Missing: service tier (product name), billing cadence (monthly vs annual), discount percentage, and contract renewal date. The summary also lacked aggregations for billing type breakdown, discount stats, and upcoming renewals.

### Changes to `GET /api/v1/billing/revenue/dashboard`

#### Per-client fields added (REV-009)
- **`service_tier`**: Product name from the highest-MRR subscription item. Extracted by expanding `data.items.data.price.product` in the Stripe API call. If a client has multiple items, the highest monthly-normalized amount determines the tier.
- **`billing_type`**: `"Monthly"` | `"Annual"` | `"Unknown"` — derived from the `price.recurring.interval` of the highest-MRR item.
- **`discount_pct`**: If `subscription.discount.coupon.percent_off` exists, use it directly. If `coupon.amount_off` exists, calculates `(amount_off / sub_mrr_cents * 100)`. Defaults to `0`.
- **`contract_renewal_date`**: `subscription.current_period_end` converted to `YYYY-MM-DD` ISO 8601 string.

#### Summary aggregations added (REV-018)
- **`billing_type_breakdown`**: `{ monthly: N, annual: N, unknown: N }`
- **`discount_summary`**: `{ active_discounts: N, expired_discounts: N, no_discount: N }`
- **`upcoming_renewals`**: `{ next_30_days: N, next_90_days: N }`

### Files Changed
- `backend/app/api/v1/endpoints/billing.py` — updated `revenue_dashboard` function
- `backend/tests/test_revenue_dashboard_fields.py` — 13 new tests

### Gotchas
- The Stripe API expand now includes `data.items.data.price.product` and `data.discount.coupon` — this increases response size slightly but stays within Stripe's expand depth limit.
- If a product is not expanded (returns string ID instead of object), `service_tier` will be the raw product ID string. This only happens if Stripe's expand fails silently.
- `discount.end` timestamp is used to distinguish active vs expired discounts in the summary. A discount with no `end` is treated as active.
- Renewal date counting uses the server's current UTC time — accurate to the day.

### What's Next
- Frontend should display the new per-client fields in the revenue table (service_tier, billing_type, discount_pct, contract_renewal_date)
- Frontend summary cards for billing type breakdown, discount overview, upcoming renewals
- Consider adding `payment_method` field (card vs ACH) from Stripe customer default payment method
