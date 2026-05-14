/**
 * Simple test script to verify the MCR Command Center API endpoint
 * Run with: node test-mcr-api.js
 * 
 * Make sure your dev server is running first!
 */

const API_URL = 'http://localhost:3000/api/mcr/command-center';

async function testMCRAPI() {
  console.log('🧪 Testing MCR Command Center API...\n');

  try {
    // Test 1: Basic request (current period)
    console.log('Test 1: Fetching current period data...');
    const response1 = await fetch(API_URL);
    
    if (!response1.ok) {
      const errorText = await response1.text();
      console.error('❌ API Error:', response1.status, errorText);
      return;
    }

    const data1 = await response1.json();
    console.log('✅ API Response received');
    console.log(`   - Total Clients: ${data1.metrics.totalClients}`);
    console.log(`   - Clients with Late Filings: ${data1.metrics.clientsWithLateFilings}`);
    console.log(`   - Clients Incomplete: ${data1.metrics.clientsIncomplete}`);
    console.log(`   - Overall Completion Rate: ${data1.metrics.overallCompletionRate}%`);
    console.log(`   - Current Period: ${data1.currentPeriod.year} ${data1.currentPeriod.quarter}`);
    console.log(`   - Clients returned: ${data1.clients.length}\n`);

    // Test 2: Specific period
    const currentYear = new Date().getFullYear();
    const testQuarter = 'Q4';
    console.log(`Test 2: Fetching data for ${currentYear} ${testQuarter}...`);
    const response2 = await fetch(`${API_URL}?year=${currentYear}&quarter=${testQuarter}`);
    
    if (response2.ok) {
      const data2 = await response2.json();
      console.log('✅ Period-specific request successful');
      console.log(`   - Period: ${data2.currentPeriod.year} ${data2.currentPeriod.quarter}`);
      console.log(`   - Clients: ${data2.clients.length}\n`);
    } else {
      console.log('⚠️  Period-specific request failed (this is okay if no data exists)\n');
    }

    // Test 3: Check client data structure
    if (data1.clients.length > 0) {
      console.log('Test 3: Checking client data structure...');
      const firstClient = data1.clients[0];
      console.log('✅ Sample client data:');
      console.log(`   - Client ID: ${firstClient.clientId}`);
      console.log(`   - Client Name: ${firstClient.clientName}`);
      console.log(`   - Overall Status: ${firstClient.overallStatus}`);
      console.log(`   - Total States: ${firstClient.summary.totalStates}`);
      console.log(`   - Accepted: ${firstClient.summary.accepted}`);
      console.log(`   - Completion: ${firstClient.summary.completionPercent}%`);
      console.log(`   - Filings: ${firstClient.filings.length}`);
      console.log(`   - States Needing Attention: ${firstClient.statesNeedingAttention.join(', ') || 'None'}\n`);
    } else {
      console.log('⚠️  No clients found. Make sure you have clients with MCR_STATE_FILING service.\n');
    }

    console.log('✅ All tests completed!');
    console.log('\n📝 Next steps:');
    console.log('   1. If no clients found, add MCR_STATE_FILING service to a client');
    console.log('   2. Visit http://localhost:3000/mortgage-call-report in your browser');
    console.log('   3. Check the browser console for any errors');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Make sure:');
    console.log('   - Your dev server is running (npm run dev)');
    console.log('   - The server is accessible at http://localhost:3000');
    console.log('   - You have network access to localhost');
  }
}

// Run the tests
testMCRAPI();




