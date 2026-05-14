#!/usr/bin/env node

/**
 * Extract and Combine Amendment Filing Data Chunks
 * 
 * This script extracts JSON arrays from a text file (like your query)
 * and combines them into one complete JSON array.
 * 
 * Usage:
 *   node scripts/extract-amendment-data.js <input-file.txt>
 * 
 * The input file can contain:
 * - Multiple JSON array chunks: [ {...} ] [ {...} ]
 * - Text with embedded JSON arrays
 * - A single complete JSON array
 */

const fs = require('fs');
const path = require('path');

if (process.argv.length < 3) {
  console.log('📝 Usage: node scripts/extract-amendment-data.js <input-file.txt>');
  console.log('');
  console.log('The input file should contain your Amendment Filing JSON data');
  console.log('(can be multiple JSON array chunks or a single array)');
  process.exit(1);
}

const inputFile = process.argv[2];

if (!fs.existsSync(inputFile)) {
  console.error(`❌ File not found: ${inputFile}`);
  process.exit(1);
}

console.log(`📖 Reading ${inputFile}...`);
const content = fs.readFileSync(inputFile, 'utf8');

// Strategy 1: Try to find and parse multiple JSON array chunks
let allJurisdictions = [];
let chunkCount = 0;

// Pattern to match JSON arrays that start with [ and contain jurisdiction objects
const jsonArrayPattern = /\[\s*(?:\{[^}]*"jurisdiction"[^}]*\}(?:\s*,\s*\{[^}]*"jurisdiction"[^}]*\})*)\s*\]/gs;

let match;
while ((match = jsonArrayPattern.exec(content)) !== null) {
  try {
    const parsed = JSON.parse(match[0]);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].jurisdiction) {
      allJurisdictions.push(...parsed);
      chunkCount++;
      console.log(`   ✓ Found chunk ${chunkCount}: ${parsed.length} jurisdiction(s)`);
    }
  } catch (error) {
    // Skip invalid JSON
  }
}

// Strategy 2: If no chunks found, try parsing the entire file as JSON
if (allJurisdictions.length === 0) {
  try {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed)) {
      allJurisdictions = parsed;
      console.log(`   ✓ Parsed as single JSON array: ${parsed.length} jurisdiction(s)`);
    }
  } catch (error) {
    console.error(`❌ Could not parse file. Error: ${error.message}`);
    console.log('');
    console.log('Please ensure your file contains valid JSON arrays.');
    process.exit(1);
  }
}

if (allJurisdictions.length === 0) {
  console.error('❌ No jurisdiction data found in file');
  process.exit(1);
}

// Remove duplicates
const uniqueJurisdictions = [];
const seen = new Set();

allJurisdictions.forEach(j => {
  if (j.jurisdiction && !seen.has(j.jurisdiction)) {
    seen.add(j.jurisdiction);
    uniqueJurisdictions.push(j);
  }
});

// Sort by jurisdiction name
uniqueJurisdictions.sort((a, b) => {
  return (a.jurisdiction || '').localeCompare(b.jurisdiction || '');
});

console.log(`\n📊 Extracted ${uniqueJurisdictions.length} unique jurisdiction(s)`);
if (allJurisdictions.length !== uniqueJurisdictions.length) {
  console.log(`   (removed ${allJurisdictions.length - uniqueJurisdictions.length} duplicate(s))`);
}

// Write to output file
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(uniqueJurisdictions, null, 2));

console.log(`\n✅ Wrote to: ${outputPath}`);
console.log(`   Jurisdictions: ${uniqueJurisdictions.map(j => j.jurisdiction).join(', ')}`);
console.log(`\n🚀 Next step: node scripts/convert-amendment-filing.js`);



