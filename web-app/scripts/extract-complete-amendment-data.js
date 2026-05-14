#!/usr/bin/env node

/**
 * Extract Complete Amendment Filing Data
 * 
 * This script extracts ALL JSON array chunks from the user's query
 * and combines them into one complete JSON array.
 */

const fs = require('fs');
const path = require('path');

// The complete query data - all JSON array chunks combined
// This will be processed to extract all jurisdictions

console.log('📝 Extracting complete Amendment Filing data...');
console.log('   Processing all JSON array chunks from your query...\n');

// Read from stdin or use the data directly
let queryText = '';

if (!process.stdin.isTTY) {
  // Read from stdin
  queryText = fs.readFileSync(0, 'utf8');
  console.log(`   Read ${queryText.length.toLocaleString()} characters from stdin`);
} else {
  console.log('   Please pipe your query data to this script, or');
  console.log('   paste the data in the QUERY_DATA variable below.\n');
  console.log('   Usage: cat your-query-file.txt | node extract-complete-amendment-data.js');
  process.exit(1);
}

// Extract all JSON arrays from the query text
const allData = [];
const jsonArrayRegex = /\[\s*(?:\{[\s\S]*?"jurisdiction"[\s\S]*?\}(?:\s*,\s*\{[\s\S]*?"jurisdiction"[\s\S]*?\})*)\s*\]/g;

let match;
let chunkCount = 0;

while ((match = jsonArrayRegex.exec(queryText)) !== null) {
  chunkCount++;
  try {
    // Clean the JSON string
    let jsonStr = match[0].trim();
    // Fix common JSON issues
    jsonStr = jsonStr.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
    
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed) && parsed.length > 0) {
      allData.push(...parsed);
      console.log(`   ✓ Chunk ${chunkCount}: ${parsed.length} jurisdiction(s)`);
    }
  } catch (e) {
    console.warn(`   ⚠️  Chunk ${chunkCount}: Parse error - ${e.message.substring(0, 50)}`);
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
console.log(`   Total items found: ${allData.length}`);
console.log(`   Unique jurisdictions: ${unique.length}`);
if (allData.length !== unique.length) {
  console.log(`   Removed ${allData.length - unique.length} duplicate(s)`);
}

// Write to output file
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));

console.log(`\n✅ Saved ${unique.length} jurisdictions to: ${outputPath}`);
console.log(`   States: ${unique.map(d => d.jurisdiction).slice(0, 10).join(', ')}${unique.length > 10 ? '...' : ''}`);

if (unique.length < 52) {
  console.log(`\n⚠️  Note: Expected ~52 jurisdictions (50 states + DC + Puerto Rico)`);
  console.log(`   Your query may contain more data.`);
}

console.log(`\n🚀 Ready to convert! Run: node scripts/convert-amendment-filing.js`);



