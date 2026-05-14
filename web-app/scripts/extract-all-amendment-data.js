const fs = require('fs');
const path = require('path');

console.log('📝 Extracting ALL Amendment Filing data from your query...');

// Read query data from file or stdin
let queryText = '';
if (process.argv[2] && fs.existsSync(process.argv[2])) {
  queryText = fs.readFileSync(process.argv[2], 'utf8');
  console.log(`   Read ${queryText.length.toLocaleString()} characters from ${process.argv[2]}`);
} else if (!process.stdin.isTTY) {
  queryText = fs.readFileSync(0, 'utf8');
  console.log(`   Read ${queryText.length.toLocaleString()} characters from stdin`);
} else {
  console.error('Usage: node extract-all-amendment-data.js <query-file.txt>');
  console.error('   OR: cat query-file.txt | node extract-all-amendment-data.js');
  process.exit(1);
}

// Remove "Amendment Filing" header
queryText = queryText.replace(/^Amendment Filing\s*/m, '');

// Extract all JSON arrays
const allData = [];
// More flexible pattern to handle multiline arrays
const jsonArrayRegex = /\[\s*(?:\{[\s\S]*?"jurisdiction"[\s\S]*?\}(?:\s*,\s*\{[\s\S]*?"jurisdiction"[\s\S]*?\})*)\s*\]/g;

let match;
let chunkCount = 0;

while ((match = jsonArrayRegex.exec(queryText)) !== null) {
  chunkCount++;
  try {
    let jsonStr = match[0].trim();
    // Fix JSON issues
    jsonStr = jsonStr.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
    // Remove trailing commas more aggressively
    jsonStr = jsonStr.replace(/,(\s*[}\]])/g, '$1');
    
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed) && parsed.length > 0) {
      allData.push(...parsed);
      console.log(`   ✓ Chunk ${chunkCount}: ${parsed.length} jurisdiction(s)`);
    }
  } catch (e) {
    console.warn(`   ⚠️  Chunk ${chunkCount}: ${e.message.substring(0, 60)}`);
  }
}

if (allData.length === 0) {
  console.error('\n❌ No data extracted. Please check the input format.');
  process.exit(1);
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

console.log(`\n📊 Summary:`);
console.log(`   Total items: ${allData.length}`);
console.log(`   Unique jurisdictions: ${unique.length}`);

// Write output
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));

console.log(`\n✅ Saved ${unique.length} jurisdictions to: ${outputPath}`);
console.log(`   States: ${unique.map(d => d.jurisdiction).slice(0, 10).join(', ')}...`);

// Run conversion
console.log(`\n🚀 Running conversion...`);
const { execSync } = require('child_process');
try {
  execSync('node scripts/convert-amendment-filing.js', {
    encoding: 'utf8',
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit'
  });
  console.log('\n✅ Complete!');
} catch (error) {
  console.error('\n❌ Conversion error');
  process.exit(1);
}


