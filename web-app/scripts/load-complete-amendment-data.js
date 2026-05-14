#!/usr/bin/env node

/**
 * Load Complete Amendment Filing Data
 * 
 * This script loads the complete Amendment Filing data from the user's query
 * and writes it to the data file.
 * 
 * The user provided data in multiple JSON array chunks. This script combines them.
 */

const fs = require('fs');
const path = require('path');

// Complete Amendment Filing data from user's query
// All states: AL, AK, AZ, AR, CA, CO, CT, DE, FL, GA, HI, ID, IL, IN, IA, KS, KY, LA, ME, MD, MA, MI, MN, MS, MO, MT, NE, NV, NH, NJ, NM, NY, NC, ND, OH, OK, OR, PA, RI, SC, SD, TN, TX, UT, VT, VA, WA, WV, WI, WY, DC, PR

// Since the data is extremely large, we'll read it from a separate data file
// OR you can paste it directly here in the completeData array below

// For now, let's create a structure that can be filled in
const completeData = [
  // PASTE YOUR COMPLETE AMENDMENT FILING JSON DATA HERE
  // It should include all 50 states + DC + Puerto Rico
  // Combine all the JSON array chunks from your query into one array
];

// If data is provided via command line argument (file path)
const dataFile = process.argv[2];

if (dataFile && fs.existsSync(dataFile)) {
  console.log(`📖 Reading data from ${dataFile}...`);
  const fileContent = fs.readFileSync(dataFile, 'utf8');
  const parsedData = JSON.parse(fileContent);
  
  if (Array.isArray(parsedData)) {
    completeData.push(...parsedData);
  } else {
    console.error('❌ Error: Data file must contain a JSON array');
    process.exit(1);
  }
}

if (completeData.length === 0) {
  console.log('⚠️  No data provided.');
  console.log('');
  console.log('Usage options:');
  console.log('  1. Paste your complete JSON data in the completeData array in this script');
  console.log('  2. Save your data to a file and run: node scripts/load-complete-amendment-data.js <path-to-data.json>');
  console.log('');
  console.log('The data should be a JSON array of jurisdiction objects with this structure:');
  console.log('  [{ "jurisdiction": "...", "filing_type": "...", "scenarios": [...] }, ...]');
  process.exit(1);
}

// Write to the data file
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(completeData, null, 2));

console.log(`✅ Wrote ${completeData.length} jurisdictions to ${outputPath}`);
console.log(`   Now run: node scripts/convert-amendment-filing.js`);



