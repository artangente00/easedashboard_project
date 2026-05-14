#!/usr/bin/env node

/**
 * Process Amendment Filing Data from Query Format
 * 
 * This script processes the Amendment Filing data chunks from the user's query
 * and combines them into one complete JSON array.
 * 
 * The data was provided in multiple JSON array chunks. This script:
 * 1. Reads a text file containing all the JSON chunks
 * 2. Extracts and parses each JSON array
 * 3. Combines them into one complete array
 * 4. Writes to src/data/amendment_filings.json
 * 
 * Usage:
 *   node scripts/process-amendment-query-data.js <input-file.txt>
 * 
 * Or paste your data directly in the DATA_CHUNKS variable below.
 */

const fs = require('fs');
const path = require('path');

// If data is provided via command line argument
const inputFile = process.argv[2];

let allData = [];

if (inputFile && fs.existsSync(inputFile)) {
  console.log(`📖 Reading data from ${inputFile}...`);
  const fileContent = fs.readFileSync(inputFile, 'utf8');
  
  // Extract all JSON arrays from the file
  // Look for patterns like: [ { ... } ] or [\n  { ... }\n]
  const jsonArrayRegex = /\[\s*\{[\s\S]*?\}\s*\]/g;
  const matches = fileContent.match(jsonArrayRegex);
  
  if (matches) {
    console.log(`   Found ${matches.length} JSON array chunk(s)`);
    
    matches.forEach((match, index) => {
      try {
        const parsed = JSON.parse(match);
        if (Array.isArray(parsed)) {
          allData.push(...parsed);
          console.log(`   ✓ Parsed chunk ${index + 1}: ${parsed.length} jurisdiction(s)`);
        }
      } catch (error) {
        console.warn(`   ⚠️  Could not parse chunk ${index + 1}: ${error.message}`);
      }
    });
  } else {
    // Try parsing the entire file as JSON
    try {
      const parsed = JSON.parse(fileContent);
      if (Array.isArray(parsed)) {
        allData = parsed;
        console.log(`   ✓ Parsed as single JSON array: ${parsed.length} jurisdiction(s)`);
      }
    } catch (error) {
      console.error(`❌ Could not parse file as JSON: ${error.message}`);
      console.log('   Trying to extract JSON arrays from text...');
      
      // Try a more flexible approach - find JSON objects
      const jsonObjectRegex = /\{\s*"jurisdiction"[\s\S]*?\}\s*(?=\{|$)/g;
      const objectMatches = fileContent.match(jsonObjectRegex);
      
      if (objectMatches) {
        console.log(`   Found ${objectMatches.length} jurisdiction object(s)`);
        objectMatches.forEach((match, index) => {
          try {
            const parsed = JSON.parse(match);
            allData.push(parsed);
          } catch (error) {
            console.warn(`   ⚠️  Could not parse object ${index + 1}`);
          }
        });
      }
    }
  }
} else {
  // Try to use inline DATA_CHUNKS if provided
  // Paste your JSON array chunks here
  const DATA_CHUNKS = [
    // PASTE YOUR JSON ARRAY CHUNKS HERE
    // Each chunk should be a complete JSON array: [ { ... }, { ... } ]
  ];
  
  if (DATA_CHUNKS.length > 0) {
    DATA_CHUNKS.forEach((chunk, index) => {
      if (Array.isArray(chunk)) {
        allData.push(...chunk);
        console.log(`✓ Processed chunk ${index + 1}: ${chunk.length} jurisdiction(s)`);
      } else {
        console.warn(`⚠️  Chunk ${index + 1} is not an array`);
      }
    });
  } else {
    console.log('📝 No data provided.');
    console.log('');
    console.log('Usage options:');
    console.log('  1. Save your query data to a text file and run:');
    console.log('     node scripts/process-amendment-query-data.js <your-data-file.txt>');
    console.log('');
    console.log('  2. Paste your JSON array chunks in the DATA_CHUNKS variable in this script');
    console.log('');
    console.log('  3. Save your complete combined JSON array to:');
    console.log('     src/data/amendment_filings.json');
    console.log('     Then run: node scripts/convert-amendment-filing.js');
    process.exit(1);
  }
}

if (allData.length === 0) {
  console.error('❌ No data extracted. Please check your input format.');
  process.exit(1);
}

// Remove duplicates based on jurisdiction
const uniqueData = [];
const seenJurisdictions = new Set();

allData.forEach(item => {
  if (item.jurisdiction && !seenJurisdictions.has(item.jurisdiction)) {
    seenJurisdictions.add(item.jurisdiction);
    uniqueData.push(item);
  }
});

console.log(`\n📊 Summary:`);
console.log(`   Total jurisdictions found: ${allData.length}`);
console.log(`   Unique jurisdictions: ${uniqueData.length}`);

if (allData.length !== uniqueData.length) {
  console.log(`   ⚠️  Removed ${allData.length - uniqueData.length} duplicate(s)`);
}

// Sort by jurisdiction name
uniqueData.sort((a, b) => {
  const aName = a.jurisdiction || '';
  const bName = b.jurisdiction || '';
  return aName.localeCompare(bName);
});

// Write to file
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(uniqueData, null, 2));

console.log(`\n✅ Wrote ${uniqueData.length} jurisdictions to ${outputPath}`);
console.log(`   States: ${uniqueData.map(d => d.jurisdiction).join(', ')}`);
console.log(`\n🚀 Now run: node scripts/convert-amendment-filing.js`);



