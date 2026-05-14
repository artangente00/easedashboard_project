# SEC-001: SQL Injection Fix in Bulk Import

## What Was Done
Fixed SQL injection vulnerability in `backend/app/api/v1/endpoints/requirements_config.py` where XLSX column headers from user-uploaded files were directly interpolated into SQL queries without validation.

### Changes
1. **New file: `backend/app/core/sql_safety.py`** -- SQL safety utility with:
   - `validate_identifier()` -- regex check that a string is a safe SQL identifier (letters, digits, underscores only)
   - `validate_column_names()` -- whitelist validation of column names per table for bulk import
   - `BULK_IMPORT_COLUMNS` -- per-table column whitelists for 6 tables
   - `ALLOWED_TABLES` -- frozenset of known safe table names

2. **Fixed `requirements_config.py`**:
   - Added `validate_column_names()` call in `apply_bulk_import` before building SQL from XLSX headers (the critical fix)
   - Added `ALLOWED_PREVIEW_TABLES` validation in `preview_bulk_import`
   - Added `sos_filings` to the TABLE_MAP in `apply_bulk_import`
   - Added `validate_identifier()` defense-in-depth to all CREATE and UPDATE endpoints (Pydantic keys are already safe, but this guards against future regressions)

3. **New test file: `backend/tests/test_sql_safety.py`** -- 20 tests covering:
   - Valid and invalid identifier patterns
   - SQL injection attempts (semicolons, parens, quotes, spaces)
   - Column whitelist validation per table
   - Case normalization and whitespace stripping
   - Unsupported table rejection

## What's Next
- No additional work needed for this security fix.

## Needs from Frontend
- Nothing.
