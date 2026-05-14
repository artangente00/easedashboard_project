const fs = require('fs');
const path = require('path');

// This is a helper script to set up the amendment_filings.json file
// Copy your complete Amendment Filing JSON data and paste it below, then run this script

const completeAmendmentData = [
  // PASTE YOUR COMPLETE AMENDMENT FILING JSON DATA HERE
  // It should be an array of jurisdiction objects with scenarios, forms, and fees
];

const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');

if (completeAmendmentData.length === 0) {
  console.log('⚠️  No data provided. Please paste your Amendment Filing JSON data into this script.');
  console.log(`   Then run: node scripts/setup-amendment-data.js`);
  process.exit(1);
}

fs.writeFileSync(outputPath, JSON.stringify(completeAmendmentData, null, 2));
console.log(`✅ Created ${outputPath} with ${completeAmendmentData.length} jurisdiction(s)`);
console.log(`   Now you can run: node scripts/convert-amendment-filing.js`);



