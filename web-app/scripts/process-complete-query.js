const fs = require('fs');
const path = require('path');

// Complete Amendment Filing data from user's query
// All JSON array chunks combined
const QUERY_DATA = `PASTE YOUR COMPLETE QUERY DATA HERE`;

console.log('📝 Extracting Amendment Filing data...');

// Extract all JSON arrays
const allData = [];
const jsonArrayRegex = /\[\s*(?:\{[\s\S]*?"jurisdiction"[\s\S]*?\}(?:\s*,\s*\{[\s\S]*?"jurisdiction"[\s\S]*?\})*)\s*\]/g;

let match;
let chunkCount = 0;

while ((match = jsonArrayRegex.exec(QUERY_DATA)) !== null) {
  chunkCount++;
  try {
    let jsonStr = match[0].trim();
    jsonStr = jsonStr.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed)) {
      allData.push(...parsed);
      console.log(`   ✓ Chunk ${chunkCount}: ${parsed.length} items`);
    }
  } catch (e) {
    console.warn(`   ⚠️  Chunk ${chunkCount}: ${e.message.substring(0, 50)}`);
  }
}

// Remove duplicates
const unique = [];
const seen = new Set();
allData.forEach(item => {
  if (item && item.jurisdiction && !seen.has(item.jurisdiction)) {
    seen.add(item.jurisdiction);
    unique.push(item);
  }
});

unique.sort((a, b) => (a.jurisdiction || '').localeCompare(b.jurisdiction || ''));

// Write output
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));

console.log(`\n✅ Extracted ${unique.length} unique jurisdictions`);
console.log(`   Saved to: ${outputPath}`);
console.log(`   States: ${unique.map(d => d.jurisdiction).join(', ')}`);
console.log(`\n🚀 Next: node scripts/convert-amendment-filing.js`);
