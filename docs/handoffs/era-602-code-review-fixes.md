# ERA-602: Code Review Fixes

## What Was Done

### Issue #1 — Tenant Isolation
- Fixed INSERT in `service_orders.py` create endpoint: `tenant_id` now set from `current_user.sub` instead of NULL
- Added tenant_id filtering to ALL queries in:
  - `service_orders.py`: _get_order_or_404, list, queue, billing, approvals, bulk-update (via `_TENANT_FILTER` constant using PostgreSQL session variable `current_setting('app.current_user_sub')`)
  - `billing_rules.py`: _check_active_ra_in_jurisdiction, _check_fq_in_batch, _check_recent_ra_signup, _count_client_active_entities, _check_goodwill_eligibility, get_comp_report
  - `service_order_task_sync.py`: get_setting_auto_create, sync_order_status_to_task, sync_task_status_to_order

### Issue #7 — Status Workflow
- Added "pending" to TASK_TRANSITIONS with transitions to ["open", "in_progress", "cancelled"]
- Removed "paid" auto-transition to "ready_to_file" — "paid" is now an observable status for billing confirmation

### Issue #10 — Cost Calculations
- Added `volume_discount_amount` and `discounted_total` to `preview_billing_rules` response
- Annual report completion handler now re-runs billing rules on the next-year draft order
- Extracted `DEFAULT_ELITE_FEE = Decimal("100.00")` to `app/core/constants.py`, imported in service_orders.py and billing_rules.py
- Wired `_check_goodwill_eligibility` into the COMP-GOODWILL handler — checks 3-year tenure + 1x/year limit before applying

### Issue #11 — Billing Rules Inconsistency
- Extracted `ACTIVE_RA_STATUSES` tuple to `app/core/constants.py`
- Updated both `service_orders._check_active_ra_in_jurisdiction` and `billing_rules._check_active_ra_in_jurisdiction` to import and use the same constant

### Issue #12 — Formation Date
- Fixed deadline engine call in create_service_order to fetch `client.formation_date` from DB instead of `date.today()`
- Added `formation_date` to the client SELECT query
- Falls back to `date.today()` with a warning log if client has no formation_date

### Issue #14 — Circular Import
- Extracted `STATUS_TRANSITIONS` to `app/core/constants.py`
- `service_order_task_sync.py` now imports from `app.core.constants` instead of inline importing from `service_orders.py`

## Files Changed
- `backend/app/core/constants.py` — NEW: shared constants (DEFAULT_ELITE_FEE, ACTIVE_RA_STATUSES, STATUS_TRANSITIONS)
- `backend/app/api/v1/endpoints/service_orders.py` — tenant filtering, formation date fix, shared constants
- `backend/app/api/v1/endpoints/tasks.py` — added "pending" to TASK_TRANSITIONS
- `backend/app/api/v1/endpoints/billing_rules.py` — (endpoint file unchanged, passes tenant context)
- `backend/app/services/billing_rules.py` — tenant filtering, shared constants, goodwill check, volume discount response
- `backend/app/services/service_order_task_sync.py` — tenant filtering, fixed circular import
- `backend/app/services/completion_handlers.py` — re-run billing rules on annual report draft
- `backend/tests/test_era602_fixes.py` — NEW: 15+ tests covering all fixes

## Gotchas
- Tenant filtering uses PostgreSQL session variables (`current_setting('app.current_user_sub')`) set by tenant middleware — if middleware doesn't run (e.g., webhooks), these filters will exclude all rows unless `app.is_ease_team` is also set
- The `paid` status is no longer auto-transitioned — frontend code that assumed `paid` would never be observable needs to handle it (check `BillingView.tsx`)
- `TASK_TRANSITIONS["pending"]` is new — any code that iterates all task statuses should be aware

## What's Next
- Verify frontend handles "paid" as a visible status in billing views
- Add RLS policies to service_orders table as defense-in-depth (currently relying on application-level filtering)
- Consider adding tenant_id to the tasks table for direct tenant isolation
