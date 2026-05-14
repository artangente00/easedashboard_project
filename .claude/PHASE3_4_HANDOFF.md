# Phase 3+4 Handoff — Cascade Logic + Requirements Admin

**Date**: March 6, 2026
**Deploy**: #268 (cc1a283) + hotfixes through #270 (6bfba42)
**Status**: Live on easecompliance.ai ✅

---

## What Shipped

### Phase 3: Cascade Logic (auto-create related entities)

When a license is created or approved, the cascade engine now automatically:
- **Creates surety bonds** from `bond_requirements_config` (required amount pre-filled)
- **Creates registered agent entries** from `state_agency_directory` (filing office pre-filled)
- **Creates filing events** from `mcr_state_filing_config` (MCR + state-specific filings)
- **Seeds renewal obligations** 90 days before license/bond expiry
- **Creates reminder tasks** at 60 days, **triage items** at 30 days
- **Updates related entities** on terminal status changes (surrendered/revoked/expired → deactivate bonds, close obligations)

**13 new cascade rules** seeded across migrations 071 + 072.

**Cascade preview endpoint**: `POST /cascade/preview` — dry-run to see what rules would fire for a given state/license type without executing anything.

### Phase 4: Requirements Admin UI

New admin-only page at `/requirements-admin` with 4 tabs:
- **Bond Requirements** (308 configs) — state bond amounts by license type
- **Filing Config** (124 configs) — MCR and state-specific filing requirements
- **Agency Directory** (51 entries) — regulatory agency contacts per state
- **Obligation Templates** (1,476 templates) — obligation playbooks by state/license/workflow

Each tab supports:
- Search/filter by state
- Add new / Edit / Delete (soft-delete)
- Audit trail (all changes logged to `audit_log_entries`)
- Bulk XLSX import with diff preview

---

## Files Created

| File | Purpose |
|------|---------|
| `backend/migrations/versions/070_cascade_dedup_constraints.py` | Unique constraints + cascade_source tracking columns |
| `backend/migrations/versions/071_seed_license_cascade_rules.py` | 5 license creation cascade rules |
| `backend/migrations/versions/072_seed_renewal_and_terminal_rules.py` | 5 renewal window + 3 terminal status rules |
| `backend/migrations/versions/073_config_tables_crud_support.py` | Soft-delete + audit columns on config tables |
| `backend/app/services/state_mapper.py` | State code ↔ full name mapping (AL ↔ Alabama) |
| `backend/app/api/v1/endpoints/cascade_preview.py` | POST /cascade/preview dry-run endpoint |
| `backend/app/schemas/requirements_config.py` | Pydantic models for config table CRUD |
| `backend/scripts/backfill_license_cascades.py` | One-time backfill for existing licenses |
| `web-app/app/requirements-admin/page.tsx` | Admin page (role-gated: super_admin, admin) |
| `web-app/components/admin/RequirementsAdmin.tsx` | 4-tab container component |
| `web-app/components/admin/ConfigTableEditor.tsx` | Reusable table editor + bulk import modal |

## Files Modified

| File | Changes |
|------|---------|
| `backend/app/services/cascade_engine.py` | +4 action handlers (bond, RA, filings, update_related) + `preview_matching_rules()` |
| `backend/app/services/nightly_scheduler.py` | +bond expiry check in `fire_expiry_triggers()` |
| `backend/app/api/v1/endpoints/requirements_config.py` | Full CRUD + impact preview + bulk import (was read-only) |
| `backend/app/api/v1/endpoints/licenses.py` | Removed `response_model=LicenseResponse` (was stripping fields) |
| `backend/app/api/v1/router.py` | Registered cascade_preview endpoint |
| `backend/app/schemas/license.py` | Updated LicenseResponse with all NMLS-enriched fields |
| `backend/requirements.txt` | Added openpyxl==3.1.5 |
| `web-app/components/Layout.tsx` | Added Requirements Admin nav entry with Wrench icon |
| `web-app/lib/role-routes.ts` | Added /requirements-admin route (super_admin, admin) |

---

## Bug Fixed This Session

**Client profile Compliance tab showing dashes instead of license types**
- **Root cause**: `LicenseResponse` Pydantic schema only had 8 fields. The `response_model=PaginatedResponse[LicenseResponse]` on the client license endpoint stripped `license_name_type` and all NMLS-enriched fields before returning. The global CCC endpoint returns raw dicts (no response_model) so it worked fine.
- **Fix**: Updated schema to include all 40+ fields AND removed `response_model` from GET/POST/PATCH endpoints to match global endpoint pattern.
- **Commits**: `e95831d` + `a638497`

---

## Outstanding Items

### Backfill Script (not yet run)
```bash
# Run on ECS after deploy to populate bonds/RA/filings for existing ~50 active licenses
python3 -m scripts.backfill_license_cascades
```
Safe to run multiple times (uses `run_once_per_entity` + `ON CONFLICT DO NOTHING`).

### Verify Client Profile Fix
The `response_model` removal deployed in commit `a638497` (deploy #269). Verify that:
1. Navigate to any client → Compliance tab → License Type column shows names, not dashes
2. License detail sidebar loads correctly with all fields

### Uncommitted Files (not ours)
These modified files were present before this session and are NOT part of Phase 3+4:
- `backend/app/api/v1/endpoints/health_score.py`
- `backend/app/api/v1/endpoints/inbound_email.py`
- `backend/app/api/v1/endpoints/training.py`
- `web-app/components/client/TrainingTab.tsx`

---

## Architecture Notes

### Cascade Engine Flow
```
License created/updated → fire_triggers() → match rules from cascade_trigger_rules
  → dispatch to action handler (seed_playbook, create_bond_from_config, etc.)
  → INSERT with ON CONFLICT DO NOTHING (idempotent)
  → log to cascade_trigger_log (audit trail)
```

### Nightly Scheduler Flow
```
Cron → fire_expiry_triggers()
  → check company_licenses.expires_date at [90,60,30,14,7,2,1] day thresholds
  → check surety_bonds.expiration_date at same thresholds (NEW)
  → fire_date_threshold_triggers() for matching rules
```

### Config Table CRUD Pattern
```
GET  /requirements/bond-config          → list (WHERE deleted_at IS NULL)
POST /requirements/bond-config          → create + audit_log
PUT  /requirements/bond-config/{id}     → update + before/after audit
DELETE /requirements/bond-config/{id}   → soft-delete + audit
POST /requirements/bond-config/impact-preview → show affected clients
POST /requirements/bulk-import/preview  → parse XLSX, show diff
POST /requirements/bulk-import/apply    → upsert rows + audit each change
```

### Rollback
All new cascade rules can be disabled without migration:
```sql
UPDATE cascade_trigger_rules SET is_active = false
WHERE rule_name LIKE 'company_license.created.seed_%'
   OR rule_name LIKE '%expiry%'
   OR rule_name LIKE '%update_related%';
```
