# ERA-101: Elite RA Data Foundation — Handoff

## Summary
Created the data foundation for the Elite Registered Agent module: 5 new tables + 1 data migration across 6 Alembic migrations (087-092), plus SQLAlchemy models and updated API endpoints.

## What Was Done

### Step 0 — Existing Schema Investigation
- **`sos_annual_filings`**: Actually stored in `state_rules` table (created in migration 047). 51 rows with LLC/Corp columns side-by-side per state. Used by `GET/POST/PUT/DELETE /api/v1/requirements/sos-annual-filings` endpoints and the ConfigTableEditor frontend component.
- **`fiscal_year_end_month`**: Already exists on `clients` table (migration 047). INTEGER CHECK 1-12. No new migration needed.
- **`client_registered_agents`**: Legacy `registered_agents` table exists in `client.py` (simple provider tracking). The richer `RegisteredAgentService` model exists in `filing.py`.
- **`client_dbas`**: Exists in `client.py` with branding linkage.
- **`service_order`**: Did not exist. Created as `service_orders`.
- **`invoice`**: Exists in `billing.py` as `Invoice` model.
- **No `tenant_id` pattern** in existing codebase — tenant isolation is via PostgreSQL RLS session variables. Added `tenant_id` as nullable UUID (no FK, no tenants table exists) with documentation.

### Migration 1 — fiscal_year_end_month: SKIPPED (already exists)

### Migration 087 — sos_filings table
- Unified flat table: one row per (state, filing_type, entity_type, domestic_foreign)
- 38 columns covering fees (3 speed tiers), processing times, filing methods, deadlines, agency info
- CHECK constraints on filing_type (14 valid values) and domestic_foreign
- UNIQUE constraint on (tenant_id, state_code, filing_type, entity_type_applicability, domestic_foreign, county_or_locality)
- 4 composite indexes for query patterns

### Migration 088 — elite_pricing table
- 10 columns, UNIQUE on (tenant_id, service_type)
- Seeded with 13 service types and their pricing from the Elite RA pricing table

### Migration 089 — service_orders table
- 37 columns with full cost breakdown, status workflow (11 valid statuses), Stripe integration, renewal chain, document storage (JSONB)
- CHECK constraints on status, speed_tier, priority
- 6 composite indexes
- Self-referential FKs for renewal chaining (parent_order_id, next_order_id)

### Migration 090 — no_charge_rules table
- 14 columns with UNIQUE on (tenant_id, billing_code)
- Seeded with 14 no-charge scenarios (COMP-ERROR, COMP-REFERRAL, COMP-BUNDLE-COA, etc.)

### Migration 091 — volume_discount_tiers table
- 9 columns
- Seeded with 3 tiers: 5-9 entities = 10%, 10-24 = 15%, 25+ = 20%

### Migration 092 — Data migration
- Copies state_rules → sos_filings:
  - LLC columns → rows with filing_type='llc_annual_report', entity_type='llc'
  - Corp columns → rows with filing_type='corp_annual_report', entity_type='corporation'
  - DBA columns → rows with filing_type='dba_trade_name', entity_type='all'
- Expected ~153 rows from 51 source rows (LLC + Corp + DBA per state)
- state_rules marked as DEPRECATED via table comment (NOT dropped)
- Prints row count verification during migration

### SQLAlchemy Models
- New file: `backend/app/models/elite_ra.py`
- 5 models: SosFiling, ElitePricing, ServiceOrder, NoChargeRule, VolumeDiscountTier
- Registered in `backend/app/models/__init__.py`
- Total metadata tables after: 209

### API Endpoint Updates
- `GET /api/v1/requirements/sos-annual-filings` now reads from `sos_filings` by default
- Added `filing_type` query param for filtering
- Added `source=legacy` param to read from deprecated `state_rules` if needed
- POST/PUT/DELETE still operate on `state_rules` (migrate those in a follow-up)
- Bulk import handler supports `sos_filings` table

## Decisions / Notes
- **tenant_id is nullable** with no FK: The codebase uses RLS via session variables for tenant isolation, not explicit FK columns. `tenant_id` column added for future multi-tenant support but is nullable now.
- **state_rules NOT dropped**: Retained for backward compatibility. Frontend ConfigTableEditor still references it. Full cutover should happen after frontend is updated.
- **No-charge scenarios**: Seeded 14 scenarios based on standard Elite RA no-charge policy. The original spec files (Elite_RA_Additional_Services_Build_Spec.md) were not in the repo, so scenarios follow the pricing table and policy structure from the task spec.

## ERA-104: SoS Filings Admin Overhaul (Frontend)

### What Was Done
- **Renamed tab** from "SoS Annual Filings" (`sos-annual-filings`) to "SoS Filings" (`sos-filings`) in RequirementsAdmin.tsx
- **New SosFilingsTab component** — replaces ConfigTableEditor for this tab:
  - Shows all 56 jurisdictions (50 states + DC + 5 territories) with columns: Code, State Name, Type (State/Territory/District), Filing Types Configured (X of 14), Data Completeness (progress bar), Last Verified
  - Each row is clickable → opens state detail view
  - Toolbar: state search filter, Pricing Settings button, Import XLSX, Refresh, Add New
- **New SosFilingsStateDetail component** — state detail view:
  - Header with back button, state name/code/type badge, Last Verified badge, Mark All Verified button
  - 14 collapsible filing type sections with visual indicators (green check/yellow warning/gray circle)
  - Each section shows read-only view of existing filings or "Add Data" button for empty sections
  - Full editable form per filing with all fields from the spec: entity type, dom/foreign, display name override, county, 4 fee tiers, fee notes, 3 processing time tiers, same day toggle, 3 filing method toggles, frequency, pattern, fixed month/day (conditional), biennial parity (conditional), grace period, no filing required, publication required, required forms, filing agency, agency URL, notes, fee last verified, verification source
  - Save/Create buttons per filing entry; Add Entry for additional entries per type
- **New ElitePricingSettings modal** — 3-tab settings panel:
  - Service Pricing: editable table of elite pricing with base/expedited/same-day fees
  - Volume Discounts: editable min/max entities, discount %, notes
  - No-Charge Rules: editable billing codes, descriptions, auto-apply toggle, notes
  - Per-row save buttons that appear when edits are made
- **Updated ConfigTableEditor** — added `sos-filings` to TABLE_MAP for bulk import; kept `sos-annual-filings` for backward compatibility
- **API paths migrated**: All frontend API calls updated from old `/requirements/sos-annual-filings` to new ERA-102 endpoints (`/sos-filings/*`, `/elite-pricing/*`, `/volume-discounts/*`, `/no-charge-rules/*`)
- **Bulk import**: Still uses `/requirements/bulk-import` with `table=sos_filings` (unchanged)
- **Backward compatibility**: ConfigTableEditor TABLE_MAP still has `sos-annual-filings` key for old XLSX imports

### Decisions
- **Custom component instead of ConfigTableEditor**: The jurisdiction list + state detail drill-down UI is too different from the generic table pattern. SosFilingsTab replaces ConfigTableEditor for this tab only.
- **"Add New" button**: Opens state detail in `__new__` mode (placeholder for future "create jurisdiction" flow)
- **ElitePricingSettings calls 3 endpoints** (`/elite-pricing`, `/volume-discounts`, `/no-charge-rules`) — new ERA-102 endpoints.
- **Jurisdictions endpoint enhanced**: Added `types_configured`, `total_filing_types`, and `last_verified` fields to `GET /sos-filings/jurisdictions` so the list view can show "X of 14" filing types and last verified date.
- **State detail uses `/sos-filings/state/{code}`**: Returns filings grouped by `filings_by_type` dict; the frontend flattens this back to an array for rendering.

### What's Next
- ~~Update frontend ConfigTableEditor to use the new `sos_filings` schema~~ (Done — ERA-104)
- ~~Merge ERA-102 (backend API endpoints) to enable Pricing Settings modal to function~~ (ERA-102 endpoints now live)
- ~~Seed `sos_filings` with additional filing types beyond annual reports~~ (Done — ERA-105)
- Build the deadline engine using `sos_filings.filing_pattern` + `clients.fiscal_year_end_month`
- Build service order workflow API endpoints
- Integrate service_orders with Stripe billing
- Build no-charge policy engine

## ERA-105: Data Seeding Script — sos_filings

### What Was Done
Created `backend/scripts/seed_sos_filings.py` — comprehensive data seeding script that imports ALL filing data from Elite RA Excel workbooks into the unified `sos_filings` table.

**Data Sources:**
- `Elite_RA_Master_Data_All_States.xlsx` — "Annual Report Rules" tab, "DBA Trade Name Fees" tab
- `Elite_RA_Additional_Services_Master_Final.xlsx` — Amendment Fees, Change of Agent Fees, Dissolution Fees, Withdrawal Fees, Certificate of Good Standing, Miscellaneous Filings tabs

**Filing Types Seeded (9 of 14):**

| Filing Type | Rows | Source Tab |
|---|---|---|
| amendment | 224 | 4-way split (LLC/Corp × Dom/For × 52 jurisdictions) |
| change_of_agent | 224 | 4-way split (LLC/Corp × Dom/For × 52 jurisdictions) |
| corp_annual_report | 112 | 2-way split (Dom/For × 51 + territories) |
| llc_annual_report | 112 | 2-way split (Dom/For × 51 + territories) |
| dissolution | 112 | 2-way split (LLC/Corp × 52 jurisdictions) |
| withdrawal | 112 | 2-way split (LLC/Corp × 52 jurisdictions) |
| certificate_of_good_standing | 56 | All entity types, 51 states + 5 territories |
| dba_trade_name | 52 | All entity types, 52 jurisdictions |
| miscellaneous | 16 | 16 template categories (Reinstatement, Name Change, etc.) |
| **TOTAL** | **1,020** | **56 jurisdictions** |

**Special Handling Implemented:**
- AZ, OH: `no_filing_required=true` for LLC annual reports
- MO: `no_filing_required=true` for LLC annual reports (LLCs have no filing)
- OK: Corp domestic annual reports flagged appropriately
- CA: LLC `filing_frequency='biennial'`
- ID, WA, VA, MT, AR, IN, IA, OR: Change of Agent `fee_standard=0`
- CA, GA, UT: Dissolution `fee_standard=0` (LLC); CA, GA, UT, CT: Corp dissolution $0
- CA, UT: Withdrawal `fee_standard=0`
- FL, MN, NE, GA, AZ, NY, PA: DBA `publication_required=true`
- CA, CT, DE, MA, NV, NC: DBA `county_or_locality` set for county-level filing
- CGS display names: "Certificate of Existence" (AL, GA, ID, IN, KY, MT, NC, OR, SC, TN, WA), "Certificate of Status" (CA, FL, MD, WI), "Certificate of Legal Existence" (CT)
- Fee detail parsing: extracts standard/expedited/same-day fees, processing days, and filing methods from free-text descriptions

**Territories:**
- PR: 18 rows (includes real DBA data from spreadsheet + placeholders)
- GU, VI, AS, MP: 17 rows each (all placeholders with "Research Needed" notes)

**Script Features:**
- `--tenant-id` CLI parameter (required)
- `--db-url` or `DATABASE_URL` env var
- `--master-xlsx` / `--additional-xlsx` path overrides
- UPSERT logic via `ON CONFLICT ... DO UPDATE` — safe to re-run
- Validation: no negative fees, valid state codes, valid filing types
- Uses empty string for `county_or_locality` instead of NULL (PostgreSQL UNIQUE treats NULL≠NULL)
- Detailed logging with per-type breakdown

**Verified Against Dev Database:**
- 1,020 rows total, 0 validation errors
- Idempotent: re-running produces identical count (no duplicates)
- Spot-checked: AZ no_filing, CA biennial, OH no_filing, ID $0 COA, AL amendment tiers, FL DBA publication

## Files Changed
- `backend/migrations/versions/087_sos_filings.py` (NEW)
- `backend/migrations/versions/088_elite_pricing.py` (NEW)
- `backend/migrations/versions/089_service_orders.py` (NEW)
- `backend/migrations/versions/090_no_charge_rules.py` (NEW)
- `backend/migrations/versions/091_volume_discount_tiers.py` (NEW)
- `backend/migrations/versions/092_migrate_state_rules_to_sos_filings.py` (NEW)
- `backend/app/models/elite_ra.py` (NEW)
- `backend/app/models/__init__.py` (MODIFIED — added elite_ra imports)
- `backend/app/api/v1/endpoints/requirements_config.py` (MODIFIED — updated sos-annual-filings endpoint)
- `backend/scripts/seed_sos_filings.py` (NEW — ERA-105: comprehensive data seeding script)
- `web-app/components/admin/SosFilingsTab.tsx` (NEW — ERA-104)
- `web-app/components/admin/SosFilingsStateDetail.tsx` (NEW — ERA-104)
- `web-app/components/admin/ElitePricingSettings.tsx` (NEW — ERA-104)
- `web-app/components/admin/RequirementsAdmin.tsx` (MODIFIED — ERA-104: renamed tab, custom component)
- `web-app/components/admin/ConfigTableEditor.tsx` (MODIFIED — ERA-104: updated TABLE_MAP)
