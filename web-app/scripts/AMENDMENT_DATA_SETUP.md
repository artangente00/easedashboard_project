# Amendment Filing Data Setup Guide

This guide explains how to process the Amendment Filing data from your query and convert it to the fee resolution format.

## Quick Start

### Option 1: Extract from Text File (Recommended)

1. **Save your query data to a text file:**
   ```bash
   # Copy all the JSON data chunks from your query
   # Save to: scripts/amendment-query-data.txt
   ```

2. **Run the extraction script:**
   ```bash
   node scripts/extract-amendment-data.js scripts/amendment-query-data.txt
   ```

3. **Run the conversion:**
   ```bash
   node scripts/convert-amendment-filing.js
   ```

### Option 2: Direct File Creation

1. **Combine all JSON array chunks from your query into one array:**
   - Remove duplicate brackets between chunks
   - Ensure it's one complete JSON array: `[ {...}, {...}, ... ]`

2. **Save to:** `src/data/amendment_filings.json`

3. **Run the conversion:**
   ```bash
   node scripts/convert-amendment-filing.js
   ```

## Scripts Available

### 1. `extract-amendment-data.js`
Extracts JSON arrays from a text file and combines them.

**Usage:**
```bash
node scripts/extract-amendment-data.js <input-file.txt>
```

**What it does:**
- Finds all JSON array chunks in the file
- Parses each array
- Combines them into one array
- Removes duplicates
- Writes to `src/data/amendment_filings.json`

### 2. `process-amendment-query-data.js`
More flexible processor that handles various data formats.

**Usage:**
```bash
node scripts/process-amendment-query-data.js <input-file.txt>
```

### 3. `convert-amendment-filing.js`
Converts the data file to fee resolution format.

**Usage:**
```bash
node scripts/convert-amendment-filing.js
```

**Output:**
- Creates files in: `public/data/filing-fees/amendment/`
- One JSON file per state (e.g., `AL.json`, `CA.json`)

## Data Format

Your input data should have this structure:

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

## What Gets Converted

The conversion script will:

1. **Map entity types:**
   - `domestic_llc`, `foreign_llc` → `LLC`
   - `domestic_corporation_for_profit` → `Corporation`
   - `domestic_corporation_nonprofit` → `Nonprofit`

2. **Map delivery methods:**
   - `online` → `ONLINE`
   - `paper`, `mail` → `PAPER`
   - `portal` → `PORTAL`
   - `in_person`, `walk-in` → `IN_PERSON`

3. **Map expedite levels:**
   - `standard` → `STANDARD`
   - `expedited` → `EXPEDITED`
   - `same day` → `SAME_DAY`
   - `24 hour`, `next day` → `NEXT_DAY`
   - `2 hour`, `1 hour` → `TWO_HOUR`

4. **Process additional fees** from `additional_components`

5. **Create unique scenarios** for each combination

## Troubleshooting

### "No data found"
- Ensure your file contains valid JSON arrays
- Check that arrays contain objects with `"jurisdiction"` field

### "Could not parse file"
- Validate your JSON syntax
- Ensure brackets are properly matched
- Remove any extra text outside JSON arrays

### "No scenarios found"
- Scenarios with `no_specific_form: true` are skipped
- Scenarios with empty `forms` arrays are skipped
- This is expected behavior

## Expected Output

After conversion, you should have:
- 52 JSON files (50 states + DC + Puerto Rico)
- Each file in: `public/data/filing-fees/amendment/[STATE_CODE].json`
- Each file contains scenarios for that state

## Next Steps

After conversion:
1. Verify the output files were created
2. Test fee resolution with sample requests
3. Update the fee resolution service if needed



