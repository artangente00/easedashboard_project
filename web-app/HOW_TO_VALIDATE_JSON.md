# How to Validate JSON Syntax

## Method 1: In Cursor/VS Code (Easiest)

### Automatic Validation
Cursor automatically validates JSON files and will show errors:

1. **Open a JSON file** (e.g., `reinstatement_cure_delinquency.json`)
2. **Look for red squiggly lines** - these indicate JSON syntax errors
3. **Hover over the error** - you'll see a description of the problem
4. **Check the Problems panel:**
   - Press `Cmd+Shift+M` (Mac) or `Ctrl+Shift+M` (Windows/Linux)
   - Or click the "Problems" icon in the bottom status bar
   - This shows all JSON errors in the file

### Manual Validation Command
1. Open Command Palette: `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows/Linux)
2. Type: `Format Document` or `Validate JSON`
3. If there are errors, they'll be highlighted

## Method 2: Using Terminal/Command Line

### Using Python (if installed)
```bash
cd web-app/src/data
python3 -m json.tool your_file.json
```
- If valid: outputs formatted JSON
- If invalid: shows error message with line number

### Using Node.js (if installed)
```bash
cd web-app/src/data
node -e "JSON.parse(require('fs').readFileSync('your_file.json', 'utf8')); console.log('✓ Valid JSON')"
```

### Using jq (if installed)
```bash
cd web-app/src/data
jq . your_file.json > /dev/null && echo "✓ Valid" || echo "✗ Invalid"
```

## Method 3: Online JSON Validators

1. Copy your JSON content
2. Paste into:
   - https://jsonlint.com/
   - https://jsonformatter.org/
   - https://jsonformatter.curiousconcept.com/
3. Click "Validate" - it will show errors with line numbers

## Method 4: Quick Check Script

I've created a validation script you can run:

```bash
cd web-app/src/data
# This will check all JSON files
python3 -m json.tool reinstatement_cure_delinquency.json
```

## Common JSON Errors

1. **Missing commas** between array/object items
2. **Trailing commas** (comma after last item)
3. **Unclosed brackets/braces** `[` `{` without matching `]` `}`
4. **Multiple top-level values** (should be one array or object)
5. **Invalid characters** in strings (unescaped quotes, newlines without `\n`)

## Fixing Your Current Files

Your JSON files have **multiple separate arrays** that need to be merged into one.

For example, `reinstatement_cure_delinquency.json` has:
- Array 1: lines 1-413
- Array 2: lines 414-562
- Array 3: lines 563-758
- etc.

**Fix:** Remove the closing `]` and opening `[` between arrays, and keep only one outer array.

Example:
```json
// WRONG (multiple arrays):
[
  { "jurisdiction": "Alabama", ... }
]
[
  { "jurisdiction": "Alaska", ... }
]

// CORRECT (single array):
[
  { "jurisdiction": "Alabama", ... },
  { "jurisdiction": "Alaska", ... }
]
```





