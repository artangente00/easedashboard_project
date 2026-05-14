# Pagination Standardization Handoff

## What Was Done

Converted flat-array list endpoints to use the standard `paginated_response` helper from `app.schemas.common`.

### Files Modified

1. **backend/app/api/v1/endpoints/state_rules.py**
   - `list_state_rules` now accepts `page` (default 1) and `per_page` (default 25, max 100)
   - Returns `{ items, total, page, per_page, total_pages }` instead of a flat array

2. **backend/app/api/v1/endpoints/reference.py**
   - `list_license_requirements` converted from `skip`/`limit` to `page`/`per_page` with COUNT query
   - `list_setup_costs` converted from `skip`/`limit` to `page`/`per_page` with COUNT query
   - `list_mlo_costs` converted from `skip`/`limit` to `page`/`per_page` with COUNT query
   - Removed `response_model=List[...]` from setup-costs and mlo-costs (now returns paginated dict)
## What Was Done (PERF-003)

Converted 10 flat-array list endpoints to use the standard `paginated_response` helper from `app.schemas.common`.

### Files Modified

1. **backend/app/api/v1/endpoints/tasks_v2.py** (7 endpoints)
   - `list_checklist_items` — GET /tasks/{task_id}/checklist
   - `list_watchers` — GET /tasks/{task_id}/watchers
   - `list_comments` — GET /tasks/{task_id}/comments
   - `list_milestones` — GET /projects/{project_id}/milestones
   - `list_templates` — GET /project-templates
   - `list_saved_views` — GET /saved-views
   - `list_automation_rules` — GET /automation-rules

2. **backend/app/api/v1/endpoints/training.py** (3 endpoints)
   - `get_training_courses` — GET /training/{client_id}/courses
   - `get_training_users` — GET /training/{client_id}/users
   - `get_training_records` — GET /training/{client_id}/records

### Pattern Applied

Each endpoint now:
- Accepts `page` (default 1, ge=1) and `per_page` (default 25, ge=1, le=100) query params
- Runs a separate COUNT query with the same WHERE/GROUP BY conditions
- Adds `LIMIT :limit OFFSET :offset` to the data query
- Returns `paginated_response(items, total, page, per_page)` instead of a flat list

For GROUP BY endpoints (courses, users), the count query wraps the grouped query in a subquery:
`SELECT COUNT(*) FROM (SELECT 1 ... GROUP BY ...) sub`

### Response Shape (all endpoints)
```json
{
  "items": [...],
  "total": 150,
  "page": 1,
  "per_page": 25,
  "total_pages": 6
}
```

## Needs from Frontend

- Any frontend code calling these endpoints needs to read `response.items` instead of treating the response as a flat array.
- Affected routes:
  - `GET /api/v1/state-rules`
  - `GET /api/v1/reference/licenses`
  - `GET /api/v1/reference/setup-costs`
  - `GET /api/v1/reference/mlo-costs`
- The `skip`/`limit` params on the reference endpoints have been replaced with `page`/`per_page`.
- Any frontend code calling these 10 endpoints needs to read `response.items` instead of treating the response as a flat array.
- Affected routes:
  - `GET /api/v1/tasks/{task_id}/checklist`
  - `GET /api/v1/tasks/{task_id}/watchers`
  - `GET /api/v1/tasks/{task_id}/comments`
  - `GET /api/v1/projects/{project_id}/milestones`
  - `GET /api/v1/project-templates`
  - `GET /api/v1/saved-views`
  - `GET /api/v1/automation-rules`
  - `GET /api/v1/training/{client_id}/courses`
  - `GET /api/v1/training/{client_id}/users`
  - `GET /api/v1/training/{client_id}/records`

## What's Next

- Other list endpoints across the backend may still return flat arrays and could be converted.
# Pagination Handoff

## PERF-002 — Paginate HR list endpoints

### What was done
- Added `paginated_response()` helper to `backend/app/schemas/common.py`
- Converted 7 flat-array list endpoints in `backend/app/api/v1/endpoints/hr.py` to return paginated responses

### Endpoints converted
1. `GET /employees` (list_employees) -- already had page/per_page params but returned flat array; fixed defaults to 25/100
2. `GET /pto-balances` (list_pto_balances)
3. `GET /pto-requests` (list_pto_requests)
4. `GET /time-entries/my-time` (get_my_time_entries)
5. `GET /time-entries` (list_time_entries)
6. `GET /benefits-enrollments` (list_benefits_enrollments)
7. `GET /employee-checklists` (list_checklists)

### Response shape
```json
{
  "items": [...],
  "total": 150,
  "page": 1,
  "per_page": 25,
  "total_pages": 6
}
```

### Query params added
- `page: int = Query(1, ge=1)`
- `per_page: int = Query(25, ge=1, le=100)`

### Pattern used
Each endpoint now runs two queries:
1. `SELECT count(*) FROM ... WHERE {same conditions}` for total
2. `SELECT ... FROM ... WHERE {same conditions} ORDER BY ... LIMIT :limit OFFSET :offset` for data

### Endpoints NOT converted (by design)
- `get_org_chart` -- returns structured tree
- `get_employee_compensation` -- returns single employee's data
- `get_employee_pto_balance` -- returns single employee's PTO
- `get_pto_calendar` -- returns calendar data

### Needs from Frontend
- All HR list pages that consume these endpoints need to handle the new `{items, total, page, per_page, total_pages}` shape instead of a flat array
- The frontend should pass `page` and `per_page` query params and render pagination controls

### What's next
- Other endpoint files with flat-array list endpoints could be converted using the same `paginated_response` helper
- The helper is reusable: `from app.schemas.common import paginated_response`
# PERF-002: Paginate All Flat-Array List Endpoints

## What Was Done

Converted 22 list endpoints across 14 backend files from returning flat arrays to paginated responses.

### Pattern Applied

Each endpoint was updated to:
1. Accept `page: int = Query(1, ge=1)` and `per_page: int = Query(25, ge=1, le=100)` query params
2. Run a `SELECT COUNT(*)` query with the same WHERE conditions
3. Add `LIMIT :limit OFFSET :offset` to the data query
4. Return `paginated_response(items, total, page, per_page)` instead of the flat list

### Response Shape

```json
{
  "items": [...],
  "total": 42,
  "page": 1,
  "per_page": 25,
  "total_pages": 2
}
```

### Files Modified (15 endpoint files + 1 schema + 1 test)

| File | Endpoints Paginated |
|------|-------------------|
| `backend/app/schemas/common.py` | Added `paginated_response()` helper |
| `backend/app/api/v1/endpoints/admin_team.py` | `list_ease_team_members` |
| `backend/app/api/v1/endpoints/billing_items.py` | `list_billing_items` |
| `backend/app/api/v1/endpoints/company_profile.py` | `list_control_persons` |
| `backend/app/api/v1/endpoints/compliance_alerts.py` | `list_templates` |
| `backend/app/api/v1/endpoints/compliance_explorer.py` | `list_states` |
| `backend/app/api/v1/endpoints/compliance_huddle.py` | `list_unmatched` |
| `backend/app/api/v1/endpoints/contracts.py` | `list_service_levels`, `get_lo_bands` |
| `backend/app/api/v1/endpoints/dba_registrations.py` | `list_client_dbas` |
| `backend/app/api/v1/endpoints/elite_ra_additional.py` | `list_misc_filings`, `list_no_charge_rules`, `list_service_orders` |
| `backend/app/api/v1/endpoints/forms_resources.py` | `list_forms_resources`, `list_all_forms_resources` |
| `backend/app/api/v1/endpoints/inbound_email.py` | `list_ticket_messages`, `list_related_records` |
| `backend/app/api/v1/endpoints/ra_services.py` | `list_ra_services` |
| `backend/app/api/v1/endpoints/service_orders.py` | `get_client_orders`, `list_notes` |
| `backend/app/api/v1/endpoints/sos_filings.py` | `list_elite_pricing`, `list_volume_discounts`, `list_no_charge_rules` |
| `backend/tests/test_sos_filings.py` | Updated 3 tests for new paginated response shape |

### Needs from Frontend

All API consumers that call these endpoints and expect a flat array will need to unwrap `response.items` instead. The following frontend patterns need updating:

- Any `fetch()` or `apiClient` call to these 22 endpoints should expect `{ items, total, page, per_page, total_pages }` instead of `[...]`
- TanStack Query hooks that map over the response directly need `.items` accessor
- Pagination controls can now use `total`, `page`, `per_page`, `total_pages` from the response

## What's Next

- Frontend needs to update all consumers of these endpoints to handle paginated response shape
- Consider adding cursor-based pagination for real-time data (activity logs, notifications)
- `PERF-001` Redis caching can layer on top of these paginated queries

## Gotchas

- The `paginated_response` helper was added to `backend/app/schemas/common.py` -- it did not exist before
- `compliance_explorer.list_states` returns scalar strings in `items`, not dicts
- `service_orders.py` uses `_TENANT_FILTER` constant for tenant isolation in WHERE clauses
- Tests that call endpoints directly (not via TestClient) must pass `page=1, per_page=25` explicitly since `Query()` defaults are not resolved outside FastAPI's DI
