# Amendment Filing Data Conversion

This guide explains how to convert Amendment Filing JSON data to the new fee resolution format.

## Quick Start

1. **Prepare your data file:**
   - Create or edit: `web-app/src/data/amendment_filings.json`
   - Paste your complete Amendment Filing JSON data (all states) into this file
   - The file should contain a JSON array of jurisdiction objects

2. **Run the conversion:**
   ```bash
   cd web-app
   node scripts/convert-amendment-filing.js
   ```

3. **Output:**
   - Converted files will be created in: `web-app/public/data/filing-fees/amendment/`
   - One JSON file per state (e.g., `AL.json`, `CA.json`, etc.)

## Data Format

Your `amendment_filings.json` file should have this structure:

```json
[
  {
    "jurisdiction": "State Name",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "...",
        "description": "...",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "...",
            "applies_to_entities": ["..."],
            "notes": "...",
            "fees": [
              {
                "fee_label": "...",
                "amount": 25.00,
                "filing_method": "online",
                "processing_speed": "standard",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "...",
                "additional_components": [],
                "fee_notes": "..."
              }
            ]
          }
        ]
      }
    ]
  }
]
```

## Alternative: Using the Import Script

If you have your data in a separate file, you can use the import script:

```bash
# Option 1: Pipe from a file
node scripts/import-amendment-data.js < your-amendment-data.json

# Option 2: Edit scripts/import-amendment-data.js and paste data in DATA variable
node scripts/import-amendment-data.js
```

## What Gets Converted

The conversion script will:

1. **Map entity types** from `applies_to_entities` and `applies_to_entity_subtype`:
   - `domestic_llc`, `foreign_llc` → `LLC`
   - `domestic_corporation_for_profit` → `Corporation`
   - `domestic_corporation_nonprofit` → `Nonprofit`
   - etc.

2. **Map delivery methods** from `filing_method`:
   - `online` → `ONLINE`
   - `paper`, `mail` → `PAPER`
   - `portal` → `PORTAL`
   - `in_person`, `walk-in` → `IN_PERSON`

3. **Map expedite levels** from `processing_speed`:
   - `standard` → `STANDARD`
   - `expedited` → `EXPEDITED`
   - `same day` → `SAME_DAY`
   - `24 hour`, `next day` → `NEXT_DAY`
   - `2 hour`, `1 hour` → `TWO_HOUR`

4. **Map domestic/foreign**:
   - `domestic` → `DOMESTIC`
   - `foreign` → `FOREIGN`
   - `both` → Creates scenarios for both

5. **Process additional fees** from `additional_components` array

6. **Create unique scenarios** for each combination of:
   - Entity type
   - Domestic/Foreign
   - Expedite level
   - Delivery method

## Output Format

Each state file will have this structure:

```json
{
  "jurisdiction": "AL",
  "filing_type": "AMENDMENT",
  "scenarios": [
    {
      "key": "al-llc-domestic-standard-online",
      "entity_type": "LLC",
      "domestic_or_foreign": "DOMESTIC",
      "expedite_level": "STANDARD",
      "delivery_method": "ONLINE",
      "base_fee": 25.00,
      "additional_fees": [],
      "total_state_fee": 25.00,
      "quote_required": false,
      "county_level": false,
      "publication_required": false,
      "notes": "..."
    }
  ]
}
```

## Notes

- Scenarios with `no_specific_form: true` or empty `forms` arrays are skipped
- Duplicate scenarios (same key) are automatically removed
- The script creates the output directory if it doesn't exist



