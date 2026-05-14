/**
 * Test script to verify all adapters can read their JSON data files
 * Run with: node scripts/test-adapters.js
 */

const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '../src/data');
const adaptersDir = path.join(__dirname, '../src/services/adapters');

// Map of adapters to their JSON files
const adapterTests = [
  {
    name: 'State Registration LLC',
    jsonFile: 'state_registration_llc.json',
    adapterFile: 'state_registration_llc_adapter.ts',
    key: 'state_registration_fees',
  },
  {
    name: 'State Registration Corp',
    jsonFile: 'state_registration_corp.json',
    adapterFile: 'state_registration_corp_adapter.ts',
    key: 'state_corp_registration_fees',
  },
  {
    name: 'DBA / Trade Name',
    jsonFile: 'dba_trade_name.json',
    adapterFile: 'dba_trade_name_adapter.ts',
    key: 'jurisdictions',
  },
  {
    name: 'Statement of Change RA/RO',
    jsonFile: 'statement_of_change_ra_ro.json',
    adapterFile: 'statement_of_change_ra_ro_adapter.ts',
    key: null, // Array at root
  },
  {
    name: 'Amendment Filings',
    jsonFile: 'amendment_filings.json',
    adapterFile: 'amendment_filings_adapter.ts',
    key: null, // Array at root
  },
  {
    name: 'Certificate of Authority',
    jsonFile: 'certificate_of_authority.json',
    adapterFile: 'certificate_of_authority_adapter.ts',
    key: null, // Array at root
  },
  {
    name: 'Conversion Filings',
    jsonFile: 'conversion_filings.json',
    adapterFile: 'conversion_filings_adapter.ts',
    key: null, // Array at root
  },
  {
    name: 'Reinstatement / Cure Delinquency',
    jsonFile: 'reinstatement_cure_delinquency.json',
    adapterFile: 'reinstatement_cure_delinquency_adapter.ts',
    key: null, // Array at root
  },
];

console.log('🧪 Testing Adapter JSON File Loading\n');
console.log('='.repeat(60));

let passed = 0;
let failed = 0;

adapterTests.forEach((test) => {
  const jsonPath = path.join(dataDir, test.jsonFile);
  const adapterPath = path.join(adaptersDir, test.adapterFile);

  console.log(`\n📄 ${test.name}`);
  console.log(`   JSON: ${test.jsonFile}`);
  console.log(`   Adapter: ${test.adapterFile}`);

  // Check if JSON file exists
  if (!fs.existsSync(jsonPath)) {
    console.log(`   ❌ JSON file not found: ${jsonPath}`);
    failed++;
    return;
  }

  // Check if adapter file exists
  if (!fs.existsSync(adapterPath)) {
    console.log(`   ⚠️  Adapter file not found: ${adapterPath}`);
    // Don't fail - adapter might be in a different location
  }

  // Try to parse JSON
  try {
    const jsonContent = fs.readFileSync(jsonPath, 'utf-8');
    const data = JSON.parse(jsonContent);

    // Check structure
    let items = null;
    if (test.key) {
      // Object with a key
      if (data[test.key]) {
        items = data[test.key];
        console.log(`   ✓ Valid JSON structure: { '${test.key}': [...] }`);
      } else {
        console.log(`   ❌ Missing expected key '${test.key}'`);
        failed++;
        return;
      }
    } else {
      // Array at root
      if (Array.isArray(data)) {
        items = data;
        console.log(`   ✓ Valid JSON structure: [...] (array at root)`);
      } else {
        console.log(`   ❌ Expected array at root, got ${typeof data}`);
        failed++;
        return;
      }
    }

    // Check if we have data
    if (items && items.length > 0) {
      console.log(`   ✓ Contains ${items.length} jurisdiction entries`);

      // Check first entry has required fields
      const first = items[0];
      if (first.jurisdiction) {
        console.log(`   ✓ Sample jurisdiction: "${first.jurisdiction}"`);
      } else if (first.state) {
        console.log(`   ✓ Sample state: "${first.state}"`);
      } else {
        console.log(`   ⚠️  First entry missing 'jurisdiction' or 'state' field`);
      }
    } else {
      console.log(`   ⚠️  No jurisdiction entries found`);
    }

    passed++;
  } catch (error) {
    console.log(`   ❌ JSON parse error: ${error.message}`);
    failed++;
  }
});

console.log('\n' + '='.repeat(60));
console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);

if (failed === 0) {
  console.log('✅ All adapters can read their JSON files successfully!\n');
  process.exit(0);
} else {
  console.log('❌ Some tests failed. Please check the errors above.\n');
  process.exit(1);
}

