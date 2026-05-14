const fs = require('fs');
const path = require('path');

// Read query data file
const queryFile = process.argv[2];
if (!queryFile || !fs.existsSync(queryFile)) {
  console.error('Usage: node process-query-data.js <query-data-file.txt>');
  process.exit(1);
}

const content = fs.readFileSync(queryFile, 'utf8');
const allData = [];

// Extract JSON arrays - handle multiple formats
// Pattern 1: Complete arrays [ {...}, {...} ]
const arrayPattern = /\[\s*(?:\{[^}]*"jurisdiction"[^}]*\}(?:\s*,\s*\{[^}]*"jurisdiction"[^}]*\})*)\s*\]/gs;

let match;
while ((match = arrayPattern.exec(content)) !== null) {
  try {
    const parsed = JSON.parse(match[0]);
    if (Array.isArray(parsed)) {
      allData.push(...parsed);
      console.log(`  ✓ Extracted chunk: ${parsed.length} items`);
    }
  } catch (e) {
    // Try to fix common JSON issues
    try {
      // Remove trailing commas
      let fixed = match[0].replace(/,\s*\}/g, '}').replace(/,\s*\]/g, ']');
      const parsed = JSON.parse(fixed);
      if (Array.isArray(parsed)) {
        allData.push(...parsed);
        console.log(`  ✓ Extracted chunk (fixed): ${parsed.length} items`);
      }
    } catch (e2) {
      console.warn(`  ⚠️  Could not parse chunk: ${e2.message.substring(0, 50)}`);
    }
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
