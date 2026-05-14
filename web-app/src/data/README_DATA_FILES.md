# JSON Data Files Location Guide

## Overview

All filing fee data JSON files are located in: **`web-app/src/data/`**

## File Locations

The following JSON files need to be populated with full datasets (all states, DC, and Puerto Rico):

### 1. State Registration - LLC
**File:** `web-app/src/data/state_registration_llc.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `{ "state_registration_fees": [ { "state": "...", "domestic_llc_filings": [...], "foreign_llc_filings": [...], "domestic_annual_report": {...}, "foreign_annual_report": {...} } ] }`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 2. State Registration - Corporation
**File:** `web-app/src/data/state_registration_corp.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `{ "state_corp_registration_fees": [ { "state": "...", "domestic_corp_filings": [...], "foreign_corp_filings": [...], "domestic_annual_report": {...}, "foreign_annual_report": {...} } ] }`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 3. DBA / Trade Name
**File:** `web-app/src/data/dba_trade_name.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `{ "jurisdictions": [ { "state": "...", "filing_level": "...", "allows_dba": true/false, "scenarios": [...] } ] }`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 4. Statement of Change RA/RO
**File:** `web-app/src/data/statement_of_change_ra_ro.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `[ { "jurisdiction": "...", "filing_type": "...", "forms": [...] } ]`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 5. Amendment Filings
**File:** `web-app/src/data/amendment_filings.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `[ { "jurisdiction": "...", "filing_type": "...", "scenarios": [...] } ]`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 6. Certificate of Authority
**File:** `web-app/src/data/certificate_of_authority.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `[ { "jurisdiction": "...", "filing_type": "...", "forms": [...] } ]`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 7. Conversion Filings
**File:** `web-app/src/data/conversion_filings.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `[ { "jurisdiction": "...", "filing_type": "Conversion", "forms": [...] } ]`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

### 8. Reinstatement / Cure Delinquency
**File:** `web-app/src/data/reinstatement_cure_delinquency.json`
- **Current Status:** Contains placeholder data (Alabama only)
- **Structure:** `[ { "jurisdiction": "...", "filing_type": "Reinstatement / Cure Delinquency", "forms": [...] } ]`
- **Action:** Replace the array with entries for all 50 states, DC, and Puerto Rico

## How to Populate the Files

### Option 1: Direct File Replacement (Recommended)

1. **Locate your full dataset files** (wherever you have the complete JSON data with all states)

2. **For each file above:**
   - Open the file in `web-app/src/data/`
   - Replace the entire contents with your full dataset
   - Make sure the JSON structure matches exactly (validate JSON syntax)
   - Save the file

3. **Verify the structure:**
   - The adapters expect specific field names and structures
   - Check the adapter files in `web-app/src/services/adapters/` to see the expected structure
   - Each adapter has TypeScript type definitions that show the expected shape

### Option 2: Merge/Append Data

If your full datasets are in separate files or formats:

1. **Combine all jurisdiction entries** into a single array
2. **Ensure consistent field names** match what the adapters expect
3. **Validate JSON syntax** before saving

### Option 3: Use a Script

If you have the data in a different format (CSV, Excel, etc.), you can:
1. Write a conversion script to transform your data into the expected JSON structure
2. Place the script in `web-app/scripts/` or run it locally
3. Output the result to the appropriate file in `web-app/src/data/`

## Important Notes

- **DO NOT modify the JSON structure** - only replace the data values
- **Keep field names consistent** - the adapters rely on specific field names
- **Validate JSON syntax** - use a JSON validator before saving
- **Test after updating** - run the fee resolution service to ensure it works

## Testing After Populating

After populating a file, you can test it by:

1. Creating a `FilingRequest` with the appropriate `filingType`
2. Calling the fee resolution service
3. Verifying that fees are resolved correctly for different jurisdictions

## File Structure Examples

Each adapter file in `web-app/src/services/adapters/` contains TypeScript type definitions that show the exact expected structure. For example:

- `state_registration_llc_adapter.ts` shows the expected structure for `state_registration_llc.json`
- `reinstatement_cure_delinquency_adapter.ts` shows the expected structure for `reinstatement_cure_delinquency.json`

## Need Help?

If you have questions about:
- **File structure:** Check the corresponding adapter file's type definitions
- **Field names:** Look at the adapter's matching logic
- **Data format:** Review the placeholder examples in each file





