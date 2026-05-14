#!/usr/bin/env node

/**
 * Import Amendment Filing Data
 * 
 * Usage:
 *   1. Save your complete Amendment Filing JSON data to a file (e.g., amendment-data.json)
 *   2. Run: node scripts/import-amendment-data.js < path/to/amendment-data.json
 *   
 *   OR
 *   
 *   1. Paste your JSON data below in the DATA variable
 *   2. Run: node scripts/import-amendment-data.js
 */

const fs = require('fs');
const path = require('path');

// If data is provided via stdin, use that; otherwise use DATA variable below
let amendmentData = [];

// Try to read from stdin first (for piping)
if (!process.stdin.isTTY) {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    input += chunk;
  });
  process.stdin.on('end', () => {
    try {
      amendmentData = JSON.parse(input);
      saveData();
    } catch (error) {
      console.error('❌ Error parsing JSON from stdin:', error.message);
      process.exit(1);
    }
  });
} else {
  // Use inline DATA variable
  const DATA = [
    // PASTE YOUR COMPLETE AMENDMENT FILING JSON DATA HERE
    // It should be an array starting with [
  ];
  
  if (DATA.length > 0) {
    amendmentData = DATA;
    saveData();
  } else {
    console.log('📝 No data found. Please either:');
    console.log('   1. Paste your JSON data in the DATA variable in this script, OR');
    console.log('   2. Pipe your JSON file: node scripts/import-amendment-data.js < your-data.json');
    process.exit(1);
  }
}

function saveData() {
  const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
  
  // Validate data structure
  if (!Array.isArray(amendmentData)) {
    console.error('❌ Error: Data must be an array of jurisdiction objects');
    process.exit(1);
  }
  
  fs.writeFileSync(outputPath, JSON.stringify(amendmentData, null, 2));
  console.log(`✅ Saved ${amendmentData.length} jurisdiction(s) to ${outputPath}`);
  console.log(`   Now run: node scripts/convert-amendment-filing.js`);
}



