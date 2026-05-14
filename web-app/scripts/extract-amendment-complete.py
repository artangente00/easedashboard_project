#!/usr/bin/env python3
import json
import re
import sys

def extract_amendment_data(query_text):
    """Extract all JSON arrays from the query text and combine them."""
    all_data = []
    
    # Pattern to match JSON arrays containing jurisdiction objects
    # This handles arrays that may span multiple lines
    pattern = r'\[\s*(?:\{[^}]*"jurisdiction"[^}]*\}(?:\s*,\s*\{[^}]*"jurisdiction"[^}]*\})*)\s*\]'
    
    matches = re.finditer(pattern, query_text, re.DOTALL)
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
    
    return unique_data

if __name__ == '__main__':
    # Read from stdin or file
    if len(sys.argv) > 1:
        with open(sys.argv[1], 'r') as f:
            query_text = f.read()
    else:
        query_text = sys.stdin.read()
    
    print(f"📝 Processing {len(query_text)} characters...")
    
    unique_data = extract_amendment_data(query_text)
    
    print(f"\n✅ Extracted {len(unique_data)} unique jurisdictions")
    print(f"   States: {', '.join([d['jurisdiction'] for d in unique_data[:15]])}{'...' if len(unique_data) > 15 else ''}")
    
    # Write output
    with open('src/data/amendment_filings.json', 'w') as f:
        json.dump(unique_data, f, indent=2)
    
    print(f"\n✅ Saved to: src/data/amendment_filings.json")
    print(f"\n🚀 Ready to convert! Run: node scripts/convert-amendment-filing.js")
