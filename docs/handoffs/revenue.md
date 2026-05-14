# Revenue Dashboard Handoff

## REV-003 — Backfill Client Revenue Fields

**Branch:** `feat/REV-003-backfill-client-revenue-fields`
**Status:** Complete, ready for PR

### Problem
The revenue dashboard (`/api/v1/revenue/clients`) showed 0 for `num_states_licensed`, `num_los`, and `nmls_number` for all 49 clients. Root cause:

1. **num_states / num_los**: Revenue query reads from `contracts` table (default 0), but actual data was seeded into `clients` table columns (`num_states_licensed`, `num_los`) by migration 020b.
2. **nmls_number**: Revenue query used `c.nmls_id`, but seed scripts populated `c.nmls_number` (a separate column added by migration 016). The `nmls_id` column was left NULL.

### What Changed

#### `backend/app/api/v1/endpoints/revenue.py`
- **`GET /revenue/clients`**: Added `LEFT JOIN LATERAL` subqueries to dynamically count:
  - `num_states_licensed` from `company_licenses` (COUNT DISTINCT state)
  - `num_los` from `people` (COUNT DISTINCT where nmls_id IS NOT NULL)
- Uses `COALESCE` cascade: dynamic count → `clients` table value → `contracts` table value → 0
- Fixed `nmls_number` to use `COALESCE(c.nmls_number, c.nmls_id)`
- Fixed search filter to check both `nmls_number` and `nmls_id` columns
- **`POST /revenue/backfill-client-fields`**: New endpoint to sync contracts.num_states/num_los from live data + clients table, and copy nmls_number → nmls_id where missing

#### `backend/migrations/versions/085_backfill_contract_revenue_fields.py`
- One-time migration that syncs contracts table from live company_licenses/people data with fallback to clients table values
- Also copies `clients.nmls_number` → `clients.nmls_id` where nmls_id is NULL

### Data Flow (Priority Order)
```
num_states_licensed: company_licenses (live) → clients.num_states_licensed (seed) → contracts.num_states → 0
num_los:            people table (live)      → clients.num_los (seed)              → contracts.num_los   → 0
nmls_number:        clients.nmls_number      → clients.nmls_id
```

### How to Verify
1. Run migration 085: `alembic upgrade head`
2. Hit `GET /api/v1/revenue/clients` — fields should now populate
3. Optional: call `POST /api/v1/revenue/backfill-client-fields` for on-demand refresh

### Gotchas
- The `clients` table has BOTH `nmls_id` (ORM model) and `nmls_number` (added by migration 016, not in ORM). Long-term, these should be consolidated.
- `company_licenses` and `people` tables may not have data for all clients yet — the COALESCE fallback to `clients` table seed data handles this.
- The pre-existing test failure (`test_api_shapes.py` SQLite pool config) is unrelated.

### What's Next
- Consider adding `nmls_number` to the Client ORM model or migrating all data to `nmls_id`
- When company_licenses/people tables are fully populated, the dynamic counts will automatically take priority over seed data
- Consider a scheduled job to periodically call `/revenue/backfill-client-fields` to keep contracts table in sync
