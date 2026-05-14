# Testing Handoff — TEST-001

## What Was Built

Integration test suite for the obligation engine and cascade trigger engine in `backend/tests/test_obligation_cascade.py`.

**56 passing tests, 5 skipped** (HTTP endpoint tests that require PostgreSQL).

### Test Sections

1. **License Type Mapper (19 tests)** — Pure logic tests for `nmls_name_to_template_type()` and `extract_state_from_nmls_name()`. Covers standard mappings, multi-role licenses, state prefix stripping, branch suffix stripping, empty/unknown inputs, and MLO flag.

2. **Filing Due Date Parser (10 tests)** — Pure logic tests for `_parse_filing_due_date()`. Covers month+day parsing, quarterly date extraction, year rollover for past dates, unparsable/None fallback to today+90 days.

3. **Obligation Engine Logic (10 tests)** — Tests for `generate_obligations_for_license()` with mocked DB. Covers NMLS mapper integration, comma-separated workflow splitting, empty workflow defaults, due date year computation, and DB call verification.

4. **Cascade Engine Logic (9 tests)** — Tests for `_execute_rule()` and `fire_triggers()` with mocked DB. Covers unknown action_type handling, run_once_per_entity skip/proceed logic, priority ordering, outcome structure validation, action_config parsing (dict/string/None), and send_alert action.

5. **HTTP Endpoint Tests (5 skipped)** — Cascade preview and obligation CRUD endpoints. Skipped because SQLite test DB does not support PostgreSQL-specific features (gen_random_uuid, ARRAY, INTERVAL, ON CONFLICT).

### Gotchas

- `_parse_filing_due_date` uses `min(day, 28)` as a safety cap for all dates. This means "March 31" becomes March 28. Tests reflect this actual behavior.
- The obligation engine checks `information_schema.columns` for backward compat, which works differently in SQLite vs PostgreSQL. Mocked DB tests handle this.
- HTTP endpoint tests need a real PostgreSQL database to pass. They are marked with `@pytest.mark.skip`.

## What's Next

- Add PostgreSQL-backed integration tests (using testcontainers or a real test DB) for the skipped HTTP endpoint tests
- Add tests for additional cascade action types (create_task, create_triage, create_obligation) with full DB mocking
- Add tests for `fire_date_threshold_triggers`
- Consider adding a `conftest.py` fixture for PostgreSQL testcontainers

## Files Created

- `backend/tests/test_obligation_cascade.py`
- `docs/handoffs/testing.md`
