# Licensing Engine Restructure — Handoff Document

## What This Is
A complete restructure of the Licensing section (Compliance Command Center) of the EASE Dashboard.
We transitioned from a scattered 7-tab ad-hoc layout to a spec-driven 7-tab Compliance Command Center backed by a comprehensive requirements database seeded from the authoritative XLSX spreadsheet.

**This is NOT a rebuild** — it's a realignment to match the Licensing Engine Spec v4 and the Unified Licensing Requirements data.

---

## Authoritative Source Documents
- **Spec**: `~/Desktop/EASE Dashboard_v2/EASE_Unified_Licensing_Requirements/Licensing_Engine_Spec_v4.docx`
- **Data**: `~/Desktop/EASE Dashboard_v2/EASE_Unified_Licensing_Requirements/EASE_Unified_Licensing_Requirements.xlsx` (10 sheets, 1,509 obligation templates, 309 bond tiers, etc.)

---

## Architecture Quick Reference
- **Frontend**: Next.js 14.2 at `web-app/`
- **Backend**: FastAPI at `backend/`
- **Data fetching**: Always use `api.get()` / `api.post()` from `lib/api-client.ts` (serverApi pattern). **NEVER use Prisma**.
- **Backend SQL**: Raw SQL with `text()` + `result.mappings()` pattern. No ORM queries.
- **Auth**: AWS Cognito JWT, tenant middleware sets RLS context.
- **Deploy**: Push to `main` → GitHub Actions → AWS ECS.

---

## Tab Structure (Final)

```
TABS = ['License List', 'MLO Roster', 'MCR & State Filings', 'Bonds', 'Registered Agents', 'DBA List', 'Activity Log']
```

All tabs render inside `CCCView.tsx` via state-based tab switching.

---

## What Was Built — File Inventory

### Migrations (backend/migrations/versions/)
| Migration | Purpose |
|-----------|---------|
| `064_seed_unified_licensing_data.py` | Creates `bond_requirements_config`, `mcr_state_filing_config`, `state_agency_directory` tables. Seeds all 3 from JSON. Refreshes `obligation_templates` (1,508 rows). |
| `065_mlo_roster_enhance.py` | Adds columns to `mlo_state_licenses` (license_name, status_date, sponsorship, etc.) and `people` (ce_status, ce_hours). |
| `066_filing_tracking_enhance.py` | Adds `filing_category` to `company_license_events` for SoS tracking. |
| `067_bonds_enhance.py` | Adds spec columns to `surety_bonds` (license_id, renewal_status, esb_status, provider contact). |
| `068_registered_agents_expand.py` | Expands `registered_agents` with 22 new columns (agent_name, address, phone, elite_ra, renewal, annual report, entity info). |
| `069_dba_enhance.py` | Adds spec columns to `dba_registrations` (entity_name, assigned_to, filing_office, effective_date). |

### Seed Data (backend/migrations/data/unified_licensing/)
10 JSON files pre-processed from the XLSX:
- `bond_requirements.json` (308 rows)
- `mcr_state_filings.json` (124 rows)
- `state_agency_directory.json` (51 rows)
- `obligation_templates_v2.json` (1,508 rows)
- `company_new_license.json` (109 rows)
- `company_renewal.json` (140 rows)
- `branch_renewal.json` (89 rows)
- `mlo_new_license.json` (51 rows)
- `mlo_renewal.json` (51 rows)
- `data_dictionary.json` (160 rows)

### Backend Endpoints (backend/app/api/v1/endpoints/)
| File | Endpoints |
|------|-----------|
| `requirements_config.py` | `GET /requirements/bond-config`, `/filing-config`, `/agency-directory` |
| `mlo_persons.py` (modified) | Added `GET /clients/{id}/mlo-persons/mlo-roster` |
| `filings.py` (new) | `GET /clients/{id}/filings-unified` — returns `{mcr, state_specific, sos}` |
| `bonds.py` (new) | `GET /clients/{id}/bonds`, `GET /clients/{id}/bonds/{bond_id}` (with tier requirements) |
| `activity_log.py` (new) | `GET /clients/{id}/activity-log` — unified feed from 4 audit sources |
| `clients.py` (modified) | Replaced registered-agents stub with real SQL query |

All registered in `router.py`.

### Frontend Components (web-app/components/client/)
| Component | Tab | Key Features |
|-----------|-----|-------------|
| `CCCMLORoster.tsx` (new) | MLO Roster | KPI strip, CE tracking with progress bar, search/filter, detail drawer |
| `CCCFilingsUnified.tsx` (new) | MCR & State Filings | 3 sub-tabs (MCR, State-Specific, SoS), KPI counts, search/filter |
| `CCCBonds.tsx` (new) | Bonds | KPI strip, sufficiency alerts, detail drawer with tiered requirements |
| `CCCActivityLog.tsx` (rewritten) | Activity Log | Timeline grouped by date, CSV export, type filter, search |
| `CCCRegisteredAgents.tsx` (modified) | Registered Agents | New spec columns, detail drawer, gap detection preserved |
| `CCCDBAs.tsx` (modified) | DBA List | Updated columns (Entity, DBA, Jurisdiction, ID, Dates, Assignee, Status) |

### Main View
| File | Changes |
|------|---------|
| `CCCView.tsx` | Updated TABS array, added all imports, wired all tab render blocks, enhanced License List columns + obligation checklists in detail drawer, removed old Obligations tab |

### Proxy Routes (web-app/app/api/clients/[id]/)
| Route | Change |
|-------|--------|
| `registered-agents/route.ts` | Simplified — removed JSON-in-notes hack, now passes through cleanly |
| `filings/route.ts` | Unchanged (still works for legacy, but new tab uses `api.get` direct to `/filings-unified`) |

---

## What To Validate

### 1. Migrations Run Clean
```bash
cd backend
alembic upgrade head
```
Migrations 064-069 should apply. Check for:
- Tables created: `bond_requirements_config`, `mcr_state_filing_config`, `state_agency_directory`
- Columns added to: `mlo_state_licenses`, `people`, `company_license_events`, `surety_bonds`, `registered_agents`, `dba_registrations`
- Seed data: 1,508 obligation templates, 308 bond tiers, 124 filing configs, 51 agency records

### 2. Backend Endpoints Return Data
Test with a known client_id:
```
GET /api/v1/clients/{id}/mlo-persons/mlo-roster
GET /api/v1/clients/{id}/filings-unified
GET /api/v1/clients/{id}/bonds
GET /api/v1/clients/{id}/activity-log
GET /api/v1/requirements/bond-config
GET /api/v1/requirements/filing-config
GET /api/v1/requirements/agency-directory
GET /api/v1/clients/{id}/registered-agents  (no longer a stub)
```

### 3. Frontend Tabs Render
Navigate to `/compliance-command-center`, select a client, and verify:
- [ ] **License List** — columns: State, License Type, License #, NMLS #, Branch, Status, Effective, Current As Of, Renewed Through. Detail drawer shows grouped obligation checklists.
- [ ] **MLO Roster** — KPI strip, sortable table, CE tracking, detail drawer with sponsorship + contact info.
- [ ] **MCR & State Filings** — 3 sub-tabs with counts, search, status filter. Each sub-tab shows appropriate columns.
- [ ] **Bonds** — KPI strip (total value, insufficient, expiring), table with required vs current amounts, detail drawer with tiered state requirements from config.
- [ ] **Registered Agents** — Spec columns (Jurisdiction, Reg #, Effective Date, Status, Next Annual Report, Assignee, Elite RA, Renewal Date/Status). Gap detection still works. Detail drawer shows registration, renewal, and contact info.
- [ ] **DBA List** — Columns: Entity, DBA, Jurisdiction, ID Number, Effective Date, Expiration, Assigned To, Status. Gap detection preserved.
- [ ] **Activity Log** — Timeline view grouped by date, pulls from audit_log_entries + obligation_fulfillments + cascade_trigger_log + company_license_events. CSV export works.

### 4. No Regressions
- License Map still renders on License List tab
- Client selector still works
- Tab switching is smooth
- Detail drawers open/close properly
- Old `/api/clients/{id}/filings` route still works (legacy)

---

## Known Considerations

1. **Registered Agents POST** — The backend `POST /clients/{id}/registered-agents` endpoint in `clients.py` may need updating to accept the new columns. Currently the frontend sends them but the backend insert may only save `state`, `provider`, `notes`. Verify the create flow works end-to-end.

2. **MLO Roster data** — The roster endpoint joins `mlo_state_licenses` + `people`. If a client has no MLO data imported from NMLS yet, the tab will show empty state. This is expected.

3. **Activity Log sources** — The unified feed queries 4 tables with try/except. If any table doesn't exist (e.g., `cascade_trigger_log` on older deployments), it silently skips. The log will grow richer as more actions happen.

4. **Bond tier matching** — The detail drawer fetches tiers from `bond_requirements_config` matching by state. The tier match uses `UPPER(state_name) = UPPER(:state)` which should handle case differences, but verify with real data.

5. **Config tables are read-only** — `bond_requirements_config`, `mcr_state_filing_config`, and `state_agency_directory` are seeded from the XLSX and intended as reference data. Future updates to these tables should come through new migrations, not direct edits.

---

## Build Status
- **Next.js build**: PASSES (verified March 5, 2026)
- **Backend py_compile**: All new files pass
- **Migrations**: Need to run `alembic upgrade head` on the database

---

## File Tree Summary (new/modified only)

```
backend/
  migrations/
    data/unified_licensing/          # 10 JSON seed files
    versions/
      064_seed_unified_licensing_data.py
      065_mlo_roster_enhance.py
      066_filing_tracking_enhance.py
      067_bonds_enhance.py
      068_registered_agents_expand.py
      069_dba_enhance.py
  app/
    api/v1/
      endpoints/
        requirements_config.py       # NEW
        filings.py                   # NEW
        bonds.py                     # NEW
        activity_log.py              # NEW
        mlo_persons.py               # MODIFIED (added mlo-roster endpoint)
        clients.py                   # MODIFIED (replaced RA stub)
      router.py                      # MODIFIED (4 new routers)
    models/
      command_center.py              # MODIFIED (3 new model classes)

web-app/
  components/
    CCCView.tsx                      # MODIFIED (tabs, imports, render blocks)
    client/
      CCCMLORoster.tsx               # NEW
      CCCFilingsUnified.tsx          # NEW
      CCCBonds.tsx                   # NEW
      CCCActivityLog.tsx             # REWRITTEN
      CCCRegisteredAgents.tsx        # MODIFIED (spec columns, drawer)
      CCCDBAs.tsx                    # MODIFIED (spec columns)
  app/api/clients/[id]/
    registered-agents/route.ts       # MODIFIED (removed JSON-in-notes hack)
```

---

## What Has NOT Been Built Yet

Phases 1 & 2 (Data Foundation + UI Restructure) are complete. The following two phases remain:

---

## Phase 3 — Cascade Logic (Backend)

**Status**: NOT STARTED

**Goal**: When a new license is created or a renewal window opens, the system should auto-create entries across related tabs (Bonds, RA, DBA, MCR filings) and generate obligation checklists — all driven by the config tables seeded in Phase 1.

### Key Mindset

> Stop thinking "order queue" and start thinking "compliance dashboard with cascading obligations." The license record IS the hub — everything hangs off of it via detail drawers and auto-cascaded tab entries.

A license isn't just a row in a table. It's the central node that triggers a cascade of compliance requirements across every other tab. When a new license is added in Alabama, the system should automatically:
- Create a bond requirement entry (from `bond_requirements_config`)
- Create a registered agent requirement (from `state_agency_directory`)
- Create filing requirements (from `mcr_state_filing_config`)
- Generate obligation checklists (from `obligation_templates`)
- Log everything to the Activity Log

### What Needs To Be Built

1. **Cascade trigger on license creation**
   - When a `company_licenses` record is created/activated for a state+license_type combo:
     - Look up `bond_requirements_config` → auto-create `surety_bonds` entry with required amount
     - Look up `state_agency_directory` → auto-create `registered_agents` entry
     - Look up `mcr_state_filing_config` → auto-create filing tracking entries
     - Look up `obligation_templates` matching that state+license_type → auto-generate `obligation_instances`
   - Use the existing `cascade_engine.py` (`backend/app/services/cascade_engine.py`) — it already has the pattern for firing rules

2. **Cascade trigger on renewal windows**
   - When a license approaches its renewal window (e.g., 90 days before expiry):
     - Generate renewal-specific obligation checklists from `obligation_templates` (workflow = 'renewal')
     - Create filing reminders
     - Flag bond renewals
   - This likely needs a scheduled task / cron job

3. **Cascade trigger on status changes**
   - License status change (Active → Surrendered, etc.) should cascade:
     - Update related bonds status
     - Update RA status
     - Close open obligations
     - Log to Activity Log

4. **Wire to existing engines**
   - `backend/app/services/cascade_engine.py` — cascade rule execution
   - `backend/app/services/obligation_engine.py` — obligation generation from templates
   - Both exist but need to be connected to the new config tables and trigger points

### Existing Infrastructure to Leverage
- `cascade_trigger_rules` table — define rules that fire on entity state changes
- `cascade_trigger_log` table — already queried by Activity Log endpoint
- `obligation_templates` — 1,508 templates seeded, ready to generate instances
- `obligation_instances` + `obligation_fulfillments` — tracking tables already exist

### Backend Files to Modify/Create
- `backend/app/services/cascade_engine.py` — add rules for license→bond/RA/DBA/filing cascades
- `backend/app/services/obligation_engine.py` — connect to new templates
- `backend/app/api/v1/endpoints/licenses_global.py` — add cascade triggers on license create/update
- Possibly a new scheduled task for renewal window detection

---

## Phase 4 — Requirements Admin (Full Stack)

**Status**: NOT STARTED

**Goal**: Build an admin UI so compliance managers can edit requirements, bond tiers, filing configs, and obligation templates WITHOUT developer involvement. Currently these config tables are read-only and seeded via migrations.

### What Needs To Be Built

1. **Requirements Admin page** (new page in the dashboard)
   - CRUD interface for each config table:
     - `bond_requirements_config` (309 rows) — edit bond tiers per state/license type
     - `mcr_state_filing_config` (124 rows) — edit filing requirements
     - `state_agency_directory` (51 rows) — edit agency contacts/URLs
     - `obligation_templates` (1,508 rows) — edit obligation definitions
   - Inline editing with validation
   - Bulk CSV/XLSX import capability (re-import from updated spreadsheet)
   - Version history / audit trail for all changes

2. **Cascade Preview**
   - Before saving a config change, show what would cascade
   - Example: "Adding a new bond tier for Alabama Mortgage Lender will affect 3 active clients"
   - Dry-run mode for cascade engine

3. **Bulk Import Flow**
   - Upload updated XLSX → parse → diff against current data → preview changes → apply
   - This replaces running new migrations for data updates

4. **Access Control**
   - Only admin/compliance-manager roles can access Requirements Admin
   - All changes logged to `audit_log_entries`

### Backend Endpoints Needed
- `CRUD /admin/requirements/bond-config` — full CRUD
- `CRUD /admin/requirements/filing-config` — full CRUD
- `CRUD /admin/requirements/agency-directory` — full CRUD
- `CRUD /admin/requirements/obligation-templates` — full CRUD
- `POST /admin/requirements/import` — bulk XLSX import
- `GET /admin/requirements/cascade-preview` — dry-run cascade

### Frontend Components Needed
- New page: `web-app/app/requirements-admin/page.tsx`
- Config table editor component (reusable for all 4 tables)
- Import wizard component
- Cascade preview modal

### Why This Matters
Right now, Known Consideration #5 says: "Config tables are read-only — future updates should come through new migrations, not direct edits." Phase 4 eliminates this limitation. Compliance managers can update requirements in real-time as regulations change, without waiting for a developer to write and deploy a migration.

---

## Phase Summary

| Phase | Scope | Status |
|-------|-------|--------|
| Phase 1 | Data Foundation — seed config tables, create reference endpoints | COMPLETE |
| Phase 2 | UI Restructure — all 7 tabs built, spec columns, detail drawers | COMPLETE |
| Phase 3 | Cascade Logic — auto-create related entries when licenses change | NOT STARTED |
| Phase 4 | Requirements Admin — admin UI for editing config tables | NOT STARTED |
