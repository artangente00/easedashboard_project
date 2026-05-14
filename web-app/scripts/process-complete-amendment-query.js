const fs = require('fs');
const path = require('path');

console.log('📝 Processing complete Amendment Filing data...');

// The complete data from the user's query
// All JSON array chunks need to be combined
// Since the data is extremely large, we'll process it from a file

const queryFile = process.argv[2];
if (!queryFile || !fs.existsSync(queryFile)) {
  console.error('Usage: node process-complete-amendment-query.js <query-file.txt>');
  process.exit(1);
}

const queryText = fs.readFileSync(queryFile, 'utf8');
console.log(`   Read ${queryText.length.toLocaleString()} characters`);

// Extract all JSON arrays
const allData = [];
const jsonArrayRegex = /\[\s*(?:\{[\s\S]*?"jurisdiction"[\s\S]*?\}(?:\s*,\s*\{[\s\S]*?"jurisdiction"[\s\S]*?\})*)\s*\]/g;

let match;
let chunkCount = 0;

while ((match = jsonArrayRegex.exec(queryText)) !== null) {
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

console.log(`\n✅ Extracted ${unique.length} unique jurisdictions`);

// Write output
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));

console.log(`   Saved to: ${outputPath}`);
console.log(`   States: ${unique.map(d => d.jurisdiction).slice(0, 10).join(', ')}...`);
console.log(`\n🚀 Running conversion...`);

// Run conversion
const { execSync } = require('child_process');
try {
  execSync('node scripts/convert-amendment-filing.js', {
    encoding: 'utf8',
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit'
  });
  console.log('\n✅ Complete!');
} catch (error) {
  console.error('❌ Conversion error');
  process.exit(1);
}


