# Quick Reference: Where to Replace JSON Data Files

## 📍 Location

All JSON data files are located in:
```
web-app/src/data/
```

## 📋 Files That Need Full Datasets

Replace the placeholder data in these files with your complete datasets (all 50 states, DC, and Puerto Rico):

| File Name | Full Path | Current Status |
|-----------|-----------|----------------|
| `state_registration_llc.json` | `web-app/src/data/state_registration_llc.json` | Placeholder (Alabama only) |
| `state_registration_corp.json` | `web-app/src/data/state_registration_corp.json` | Placeholder (Alabama only) |
| `dba_trade_name.json` | `web-app/src/data/dba_trade_name.json` | Placeholder (Alabama only) |
| `statement_of_change_ra_ro.json` | `web-app/src/data/statement_of_change_ra_ro.json` | Placeholder (Alabama only) |
| `amendment_filings.json` | `web-app/src/data/amendment_filings.json` | Placeholder (Alabama only) |
| `certificate_of_authority.json` | `web-app/src/data/certificate_of_authority.json` | Placeholder (Alabama only) |
| `conversion_filings.json` | `web-app/src/data/conversion_filings.json` | Placeholder (Alabama only) |
| `reinstatement_cure_delinquency.json` | `web-app/src/data/reinstatement_cure_delinquency.json` | Placeholder (Alabama only) |

## 🔍 How to Find Your Full Datasets

Your full datasets might be:
1. **In a separate folder** on your computer (check your documents, downloads, or project folders)
2. **In a different repository** or codebase
3. **In a spreadsheet or database** that needs to be converted to JSON
4. **Provided by a third party** or data vendor

## ✅ Steps to Replace Data

1. **Open the file** in your code editor (e.g., VS Code, Cursor)
   - Example: Open `web-app/src/data/reinstatement_cure_delinquency.json`

2. **Find your full dataset** for that filing type
   - Make sure it has all 50 states, DC, and Puerto Rico

3. **Replace the entire file contents:**
   - Select all (Cmd+A / Ctrl+A)
   - Delete
   - Paste your full dataset
   - Save

4. **Validate JSON syntax:**
   - Use a JSON validator or your editor's built-in validation
   - Make sure there are no syntax errors

5. **Test:**
   - Try using the fee resolution service with a filing request
   - Verify it works for different states

## 📝 Example: Replacing reinstatement_cure_delinquency.json

```bash
# Navigate to the data directory
cd web-app/src/data

# Open the file (or use your editor)
code reinstatement_cure_delinquency.json

# Replace the contents with your full dataset
# Make sure it's valid JSON with all states, DC, and Puerto Rico
```

## 🚨 Important

- **Keep the JSON structure the same** - only replace the data
- **Don't change field names** - the adapters rely on specific field names
- **Validate JSON** before saving - invalid JSON will break the adapters
- **Test after updating** - verify the fee resolution works

## 💡 Need Help?

- Check the adapter file (e.g., `reinstatement_cure_delinquency_adapter.ts`) to see the expected structure
- Look at the placeholder data in each file to understand the format
- See `web-app/src/data/README_DATA_FILES.md` for more detailed information





