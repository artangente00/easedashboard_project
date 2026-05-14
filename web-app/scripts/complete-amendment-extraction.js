#!/usr/bin/env node

/**
 * Complete Amendment Filing Data Extraction
 * 
 * This script processes ALL Amendment Filing data chunks from the user's query
 * and creates the complete dataset file.
 */

const fs = require('fs');
const path = require('path');

console.log('📝 Complete Amendment Filing Data Extraction');
console.log('   Processing all data chunks from your query...\n');

// The user's query contained data in multiple JSON array chunks
// Format: [ {...} ] [ {...} ] etc.
// We need to extract ALL chunks and combine them

const inputFile = process.argv[2] || path.join(__dirname, 'amendment-query-data.txt');

if (!fs.existsSync(inputFile)) {
  console.error(`❌ File not found: ${inputFile}`);
  console.log('\nUsage: node complete-amendment-extraction.js [input-file.txt]');
  console.log('\nThe input file should contain all JSON array chunks from your query.');
  process.exit(1);
}

const content = fs.readFileSync(inputFile, 'utf8');
console.log(`📖 Read ${content.length.toLocaleString()} characters from ${inputFile}`);

const allData = [];
let chunkCount = 0;

// Strategy 1: Try parsing as complete JSON array
try {
  const parsed = JSON.parse(content);
  if (Array.isArray(parsed)) {
    allData.push(...parsed);
    console.log(`   ✓ Parsed as complete JSON array: ${parsed.length} items`);
    chunkCount = 1;
  }
} catch (e) {
  // Strategy 2: Extract multiple JSON array chunks
  console.log('   Extracting JSON array chunks...');
  
  // Pattern to match JSON arrays
  const arrayPattern = /\[\s*(?:\{[\s\S]*?\}(?:\s*,\s*\{[\s\S]*?\})*)\s*\]/g;
  
  let match;
  while ((match = arrayPattern.exec(content)) !== null) {
    chunkCount++;
    try {
      // Clean the match
      let jsonStr = match[0].trim();
      // Fix common issues
      jsonStr = jsonStr.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
      
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed)) {
        allData.push(...parsed);
        console.log(`   ✓ Chunk ${chunkCount}: ${parsed.length} items`);
      }
    } catch (e2) {
      console.warn(`   ⚠️  Chunk ${chunkCount}: Parse error`);
    }
  }
}

if (allData.length === 0) {
  console.error('\n❌ No data extracted. Please check the file format.');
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

// Write output
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));

console.log(`\n✅ Saved ${unique.length} jurisdictions to: ${outputPath}`);
console.log(`   States: ${unique.map(d => d.jurisdiction).slice(0, 15).join(', ')}${unique.length > 15 ? '...' : ''}`);

if (unique.length < 52) {
  console.log(`\n⚠️  Note: Expected ~52 jurisdictions (50 states + DC + Puerto Rico)`);
  console.log(`   Your original query contained more data.`);
  console.log(`   Please ensure all JSON chunks from your query are in the input file.`);
}

console.log(`\n🚀 Next: Run conversion`);
console.log(`   node scripts/convert-amendment-filing.js`);
