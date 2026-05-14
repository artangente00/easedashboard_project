# ERA-304: Billing Rules Engine

## What Was Built

A billing rules engine that auto-applies discounts, comps, and volume pricing during service order creation.

### Files Created
- `backend/app/services/billing_rules.py` — Core engine with `apply_billing_rules()`, `preview_billing_rules()`, `get_comp_report()`
- `backend/app/api/v1/endpoints/billing_rules.py` — Two endpoints: check (preview) and report
- `backend/tests/test_billing_rules.py` — 47 tests covering all 10 rules + edge cases

### Files Modified
- `backend/app/api/v1/endpoints/service_orders.py` — Replaced inline discount logic (lines ~407-436) with call to `apply_billing_rules()`
- `backend/app/api/v1/router.py` — Registered billing_rules router

## How It Works

`apply_billing_rules(db, draft)` is called inside `POST /api/service-orders` before the order is saved. It:
1. Checks for admin override (non-standard billing code with amount > 0) — passes through as-is
2. Checks for manual comp codes (COMP-ERROR, COMP-REFERRAL) — applies with caps
3. Checks for approval-required codes (COMP-GOODWILL, COMP-PROMO, COMP-DISPUTE) — sets requires_approval=True
4. Auto-detects bundle discounts (COA, COGS, AR) based on client's existing orders
5. Flags zero state fees (STD-ZEROFEE) for invoice display
6. Applies volume discount if no bundle discount already applied

### Rules Implemented

**Auto-Approved (no human intervention):**
| Code | Trigger | Effect |
|------|---------|--------|
| COMP-ERROR | Admin sets code manually | Waives state_fee + elite_fee |
| COMP-REFERRAL | Admin sets code manually | Up to $100 credit |
| COMP-BUNDLE-COA | filing_type=change_of_agent + active RA in jurisdiction | Waives elite_fee |
| COMP-BUNDLE-COGS | filing_type=certificate_of_good_standing + FQ order in last hour | Waives elite_fee |
| COMP-BUNDLE-AR | Annual report + RA signup in last 30 days | Waives elite_fee |
| STD-ZEROFEE | State fee lookup returns $0 | Annotation only, no discount |
| COMP-VOLUME | 5+ active entities, no bundle discount | Percentage off elite_fee only |

**Requires Approval:**
| Code | Max | Approver |
|------|-----|----------|
| COMP-GOODWILL | $150, 1x/year | manager |
| COMP-PROMO | No cap | director |
| COMP-DISPUTE | No cap | manager |

### Priority Order
Bundle discounts (COA > COGS > AR) take priority over volume discounts. If a bundle applies, volume discount is skipped.

## API Endpoints

### GET /api/v1/billing-rules/check
Preview applicable rules without creating an order.
- Query params: `client_id`, `filing_type`, `jurisdiction_code`
- Returns: `{ applicable_rules, volume_tier, estimated_discount, elite_fee }`

### GET /api/v1/billing-rules/report
Comp/waiver report for finance review.
- Query params: `start_date`, `end_date`
- Returns: `{ categories: [{billing_code, order_count, total_discount, ...}], grand_total_discount, grand_total_orders }`

## Design Decisions

1. **Deterministic**: Same inputs always produce same outputs
2. **No DB writes**: Only reads from DB, modifies the draft dict
3. **Audit trail**: Every applied rule logged via `applied_rules` list on the draft
4. **Admin override respected**: Pre-set non-standard billing codes are never overridden
5. **Bundle > Volume priority**: Bundle discounts take precedence over volume discounts

## Tests

47 tests in `test_billing_rules.py`:
- 5 _recalculate_total unit tests
- 2 COMP-ERROR tests
- 3 COMP-REFERRAL tests (cap, under cap, default)
- 2 COMP-BUNDLE-COA tests (with/without RA)
- 3 COMP-BUNDLE-COGS tests (with/without FQ, state fee preservation)
- 3 COMP-BUNDLE-AR tests (corp AR, LLC AR, no recent RA)
- 2 STD-ZEROFEE tests (flag, volume still applies)
- 5 COMP-VOLUME tests (tiers, elite-only, under threshold, bundle priority, 25+)
- 3 COMP-GOODWILL tests (approval, cap, default)
- 2 COMP-PROMO tests (director approval, amount preservation)
- 1 COMP-DISPUTE test
- 2 admin override tests
- 3 determinism tests
- 2 no-side-effects tests
- 3 preview endpoint tests
- 2 report endpoint tests
- 4 edge case tests

## What's Next

- ERA-303: Billing automation (scheduled jobs) could call billing rules for renewal orders
- Frontend: Wire up the `/billing-rules/check` endpoint in the service order wizard for live discount preview
- Add `batch_id` field to ServiceOrderCreate schema if batch ordering is implemented
- Goodwill eligibility check (`_check_goodwill_eligibility`) is implemented but not yet wired into the preview — can be added when admin UI for goodwill comps is built
