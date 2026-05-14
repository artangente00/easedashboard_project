const fs = require('fs');
const path = require('path');

// Paste your complete Amendment Filing JSON data here
const completeData = [
  // PASTE ALL YOUR DATA HERE
  // Make sure it's a valid JSON array
];

const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(completeData, null, 2));
console.log(`✅ Created ${outputPath} with ${completeData.length} jurisdictions`);
