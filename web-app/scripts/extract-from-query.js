const fs = require('fs');
const path = require('path');

// Read the query data file
const queryFile = process.argv[2] || 'scripts/amendment-query-data.txt';
if (!fs.existsSync(queryFile)) {
  console.error('File not found:', queryFile);
  process.exit(1);
}

const content = fs.readFileSync(queryFile, 'utf8');
const allData = [];

// Extract all JSON arrays
const jsonArrayRegex = /\[\s*\{[\s\S]*?\}\s*\]/g;
let match;
while ((match = jsonArrayRegex.exec(content)) !== null) {
  try {
    const parsed = JSON.parse(match[0]);
    if (Array.isArray(parsed)) {
      allData.push(...parsed);
    }
  } catch (e) {
    // Skip invalid
  }
}

// Remove duplicates
const unique = [];
const seen = new Set();
allData.forEach(item => {
  if (item.jurisdiction && !seen.has(item.jurisdiction)) {
    seen.add(item.jurisdiction);
    unique.push(item);
  }
});

unique.sort((a, b) => (a.jurisdiction || '').localeCompare(b.jurisdiction || ''));

// Write output
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));

console.log(`✅ Extracted ${unique.length} jurisdictions`);
console.log(`   Saved to: ${outputPath}`);
