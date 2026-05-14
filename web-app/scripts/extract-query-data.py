#!/usr/bin/env python3
import json
import re
import sys

# Read the complete query data
# The user provided data in multiple JSON array chunks
# We need to extract all of them and combine

query_text = sys.stdin.read() if not sys.stdin.isatty() else ""

if not query_text:
    print("Please pipe your query data to this script")
    print("Usage: cat your-query.txt | python3 extract-query-data.py")
    sys.exit(1)

print(f"📝 Processing {len(query_text)} characters...")

# Extract all JSON arrays
all_data = []
json_array_pattern = r'\[\s*(?:\{[^}]*"jurisdiction"[^}]*\}(?:\s*,\s*\{[^}]*"jurisdiction"[^}]*\})*)\s*\]'

matches = re.finditer(json_array_pattern, query_text, re.DOTALL)
chunk_count = 0

for match in matches:
    chunk_count += 1
    try:
        json_str = match.group(0).strip()
        # Fix common JSON issues
        json_str = json_str.replace(', }', '}').replace(', ]', ']')
        parsed = json.loads(json_str)
        if isinstance(parsed, list):
            all_data.extend(parsed)
            print(f"   ✓ Chunk {chunk_count}: {len(parsed)} items")
    except Exception as e:
        print(f"   ⚠️  Chunk {chunk_count}: {str(e)[:50]}")

# Remove duplicates
unique_data = []
seen = set()
for item in all_data:
    if item and isinstance(item, dict) and 'jurisdiction' in item:
        jurisdiction = item['jurisdiction']
        if jurisdiction not in seen:
            seen.add(jurisdiction)
            unique_data.append(item)

unique_data.sort(key=lambda x: x.get('jurisdiction', ''))

print(f"\n✅ Extracted {len(unique_data)} unique jurisdictions")
print(f"   States: {', '.join([d['jurisdiction'] for d in unique_data[:15]])}{'...' if len(unique_data) > 15 else ''}")

# Write output
with open('src/data/amendment_filings.json', 'w') as f:
    json.dump(unique_data, f, indent=2)

print(f"\n✅ Saved to: src/data/amendment_filings.json")
print(f"\n🚀 Next: node scripts/convert-amendment-filing.js")
