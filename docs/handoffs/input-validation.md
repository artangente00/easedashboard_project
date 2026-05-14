# SEC-001: Pydantic Input Validation Hardening

## Status: DONE

## What Was Built

### Shared Validators (`backend/app/core/validators.py`)
Created reusable Pydantic v2 annotated types:
- **SafeStr** (max 500 chars, rejects SQL metacharacters)
- **SafeName** (max 200 chars, rejects SQL metacharacters)
- **ShortStr** (max 100 chars, rejects SQL metacharacters)
- **LongText** (max 10,000 chars, no SQL check)
- **StateCode** (exactly 2 uppercase letters)
- **EmailStr** (max 320 chars)
- **PageParam** (int 1-10,000)
- **PerPageParam** (int 1-100)
- **UUID_PATTERN** (regex for UUID v4 path param validation)

### Endpoint Changes

**requirements_config.py:**
- Added `BulkImportTable` enum (bond_config, filing_config, agency_directory, obligation_templates, sos_annual_filings) to replace raw string `table` param
- Added `BulkImportMode` enum (upsert, replace) to replace raw string `mode` param
- Added `max_length` to all `state`, `license_name`, `filing_type`, `state_name` query params
- Tightened `per_page` from le=500 to le=100 on obligation templates
- Added `le=10000` upper bound on `page` param

**vendors.py:**
- Added UUID regex pattern validation on all `client_id` and `vendor_id` path params via `Path(..., pattern=UUID_PATTERN)`
- Added `max_length` to status, risk_tier, category query params
- Added `max_length` to VendorCreate fields (name: 200, category: 100, risk_tier: 50, description: 5000)
- Added `max_length` to IncidentCreate fields (incident_type: 100, description: 5000)

**leads.py:**
- Added UUID regex pattern on all `lead_id` path params
- Added `max_length` to list query params (status: 200, priority: 50, lead_owner_id: 100, search: 200)
- Tightened `per_page` from le=200 to le=100
- Added `max_length` to LeadCreate fields (names: 200, email: 320, phones: 30, company_name: 300, etc.)
- Added `max_length` to NoteCreate (content: 10000) and ActivityCreate (type: 100, summary: 500, details: 5000)

**hr.py:**
- Added `max_length` to all unvalidated query params across org-chart, employees, PTO, time-entries endpoints
- Added page upper bound (le=10000)
- Added date param max_length=10 for ISO date strings

### Tests (`backend/tests/test_validators.py`)
23 unit tests covering all validator types, boundary conditions, and rejection cases.

## What's Next
- Apply same pattern to remaining high-risk endpoints: service_orders.py (blocked by ERA-201 ownership), clients.py, tasks.py, policies.py
- Consider adding validators to Pydantic body schemas in additional endpoint files
- The `SafeStr`/`SafeName` types are available for use in any new endpoint

## Gotchas
- `service_orders.py` was skipped because it is owned by ERA-201
- When adding `Path(...)` to path params, body params that follow must use `Body(...)` to avoid Python syntax errors (non-default arg after default arg)
- The `BulkImportTable` enum is `str, Enum` so it works as a string in dict lookups, but we use `.value` explicitly in `TABLE_MAP.get()` for clarity
- Pre-existing test failure: `docxtpl` module not installed, unrelated to this work
