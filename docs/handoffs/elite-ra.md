# Elite RA Handoff — ERA-103

## What Was Done

### Deadline Calculation Engine (complete rewrite)
- **File:** `backend/app/services/deadline_engine.py`
- Rewrote `calculate_next_deadline()` with full spec-compliant signature:
  - `state_code`, `entity_type`, `formation_date`, `current_date`, `fiscal_year_end_month`, `filing_type`, `domestic_or_foreign`
- Returns rich `DeadlineResult` dataclass: `due_date`, `grace_deadline`, `filing_pattern`, `filing_frequency`, `is_overdue`, `is_in_grace_period`, `days_until_due`, `state_fee`, `notes`
- Returns `None` for no-filing-required state/entity combinations

### Filing Pattern Support
All 6 pattern types from spec Section 3.4:
1. **anniversary** — OR, LA, CO, IL
2. **anniversary_month_end** — CA, NV, ID, UT
3. **fixed_date** — FL (May 1), KY (Jun 30), MD (Apr 15)
4. **fiscal_year_based** — NC (15th of 4th month after FY end), MA Corps
5. **anniversary_month_prior_end** — NJ (end of month before anniversary)
6. **biennial** — IA, NE, AK, WY with parity rules

### Special Handling States (all implemented via override maps)
| State | Handling |
|-------|----------|
| Arizona | LLCs return None |
| Ohio | All entities return None |
| Oklahoma | Corps return None |
| South Carolina | LLCs return None |
| California | LLCs are biennial |
| Connecticut | LLCs fixed March 31; Corps anniversary |
| Michigan | LLCs Feb 15; Corps May 15 |
| North Dakota | LLC Nov 15, Dom Corp Aug 1, For Corp May 15 |
| Delaware | LLCs return None; Dom Corp Mar 1, For Corp Jun 30 |
| Massachusetts | Corps = fiscal_year_based (2.5mo after FY end) |
| Pennsylvania | LLC Sept 30 ($7); Corps June 30 (decennial) |
| Iowa | LLCs biennial, odd years, April 1 |
| Nebraska | LLCs biennial, odd years, April 1 |
| Alabama | No report in seed; notes indicate revenue-based fee |
| Wyoming | Biennial, formation_year parity |

### Convenience Function
- `calculate_all_upcoming_deadlines(db, client_id, lookahead_days=90)` — queries `registered_agent_services` + `clients` for active RA services, returns sorted list of upcoming deadlines within the window

### Tests
- **File:** `backend/tests/test_deadline_engine.py`
- **70 test cases** covering:
  - All 6 pattern types (unit + integration)
  - All 15 special handling states
  - Grace period logic
  - Biennial parity (even, odd, formation_year)
  - Decennial (PA Corps)
  - Fiscal year raises without FY month
  - Edge cases (missing state, foreign fees, to_dict)
  - `calculate_all_upcoming_deadlines` batch function

## Architecture Notes
- Override maps (`_SPECIAL_NO_REPORT`, `_FIXED_DATE_OVERRIDES`, `_PATTERN_OVERRIDES`, `_FREQUENCY_OVERRIDES`, `_PARITY_OVERRIDES`) encode spec corrections where seed data is incomplete
- Uses `state_rules` table (task spec references `sos_filings` which doesn't exist — same table)
- All DB access is async via SQLAlchemy `text()` queries
- Tests mock the DB layer — no database required

## What's Next
- Wire deadline engine into billing automation cron (BILL-xxx)
- Wire into filing queue generator
- Fix seed data: several states have incomplete `fixed_month`/`fixed_day`/`biennial_parity` — currently handled by code overrides
- Consider a migration to backfill `state_rules` so overrides can be removed

## Gotchas
- Alabama has `no_report=true` in seed for both LLCs and Corps — the revenue-based filing is not modeled as a standard deadline
- Massachusetts LLC uses anniversary pattern (from seed), but Corps need fiscal_year_end_month — callers must ensure this field is populated
- Pennsylvania Corps are decennial (every 10 years) — the engine handles this but the `state_rules` seed says "Annual"
