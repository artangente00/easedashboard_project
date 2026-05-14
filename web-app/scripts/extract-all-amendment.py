#!/usr/bin/env python3
import json
import re
import sys

def extract_all_amendment_data(text):
    """Extract all JSON arrays from text."""
    all_data = []
    
    # Remove header
    text = re.sub(r'^Amendment Filing\s*', '', text, flags=re.MULTILINE | re.IGNORECASE)
    
    # Find all JSON arrays by tracking bracket depth
    bracket_depth = 0
    start_pos = -1
    arrays = []
    
    i = 0
    while i < len(text):
        if text[i] == '[':
            if bracket_depth == 0:
                start_pos = i
            bracket_depth += 1
        elif text[i] == ']':
            bracket_depth -= 1
            if bracket_depth == 0 and start_pos != -1:
                arrays.append((start_pos, i + 1))
                start_pos = -1
        i += 1
    
    print(f"   Found {len(arrays)} JSON array chunk(s)")
    
    for idx, (start, end) in enumerate(arrays, 1):
        json_str = text[start:end].strip()
        try:
            parsed = json.loads(json_str)
            if isinstance(parsed, list):
                all_data.extend(parsed)
                print(f"   ✓ Chunk {idx}: {len(parsed)} items")
        except json.JSONDecodeError:
            try:
                fixed = re.sub(r',(\s*[}\]])', r'\1', json_str)
                parsed = json.loads(fixed)
                if isinstance(parsed, list):
                    all_data.extend(parsed)
                    print(f"   ✓ Chunk {idx} (fixed): {len(parsed)} items")
            except:
                print(f"   ⚠️  Chunk {idx}: Could not parse")
    
    # Remove duplicates
    unique = []
    seen = set()
    for item in all_data:
        if item and isinstance(item, dict) and 'jurisdiction' in item:
            j = item['jurisdiction']
            if j not in seen:
                seen.add(j)
                unique.append(item)
    
    unique.sort(key=lambda x: x.get('jurisdiction', ''))
    return unique

if __name__ == '__main__':
    if len(sys.argv) > 1:
        with open(sys.argv[1], 'r', encoding='utf-8') as f:
            text = f.read()
    else:
        text = sys.stdin.read()
    
    print(f"📝 Processing {len(text)} characters...")
    unique_data = extract_all_amendment_data(text)
    
    if len(unique_data) == 0:
        print("\n❌ No data extracted")
        sys.exit(1)
    
    print(f"\n✅ Extracted {len(unique_data)} unique jurisdictions")
    print(f"   States: {', '.join([d['jurisdiction'] for d in unique_data[:15]])}{'...' if len(unique_data) > 15 else ''}")
    
    with open('src/data/amendment_filings.json', 'w', encoding='utf-8') as f:
        json.dump(unique_data, f, indent=2, ensure_ascii=False)
    
    print(f"\n✅ Saved to: src/data/amendment_filings.json")
    
    if len(unique_data) < 52:
        print(f"\n⚠️  Note: Expected ~52 jurisdictions (50 states + DC + Puerto Rico)")
        print(f"   Current: {len(unique_data)} jurisdictions")
        print(f"   Please ensure all JSON chunks from your query are included")
    
    print(f"\n🚀 Running conversion...")
    import subprocess
    try:
        subprocess.run(['node', 'scripts/convert-amendment-filing.js'], check=True, cwd='.')
        print("\n✅ Complete! All Amendment Filing data has been processed and converted.")
    except subprocess.CalledProcessError:
        print("\n❌ Conversion error")
        sys.exit(1)
