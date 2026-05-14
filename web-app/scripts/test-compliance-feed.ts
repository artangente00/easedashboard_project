/**
 * Test script for Compliance News Feed
 * Run with: npx tsx scripts/test-compliance-feed.ts
 */

import { scrapeRSSFeed } from '../lib/compliance-feed/rss-scraper';
import { scrapeWithApify } from '../lib/compliance-feed/apify-client';

async function testRSSScraping() {
  console.log('Testing RSS scraping...\n');
  
  try {
    const testUrl = 'https://www.consumerfinance.gov/about-us/newsroom/feed/';
    console.log(`Testing RSS feed: ${testUrl}`);
    
    const items = await scrapeRSSFeed(testUrl);
    
    console.log(`✅ Success! Found ${items.length} items`);
    if (items.length > 0) {
      console.log('\nFirst item:');
      console.log(`  Title: ${items[0].title}`);
      console.log(`  Link: ${items[0].link}`);
      console.log(`  Date: ${items[0].postedDate || 'N/A'}`);
      console.log(`  Hash: ${items[0].contentHash.substring(0, 16)}...`);
    }
    return true;
  } catch (error: any) {
    console.error('❌ RSS scraping failed:', error.message);
    return false;
  }
}

async function testApifyConnection() {
  console.log('\nTesting Apify connection...\n');
  
  try {
    const APIFY_TOKEN = process.env.APIFY_TOKEN;
    const APIFY_ACTOR_ID = process.env.APIFY_ACTOR_ID;
    
    if (!APIFY_TOKEN) {
      console.error('❌ APIFY_TOKEN not found in environment');
      return false;
    }
    
    if (!APIFY_ACTOR_ID) {
      console.error('❌ APIFY_ACTOR_ID not found in environment');
      return false;
    }
    
    console.log(`✅ APIFY_TOKEN: ${APIFY_TOKEN.substring(0, 20)}...`);
    console.log(`✅ APIFY_ACTOR_ID: ${APIFY_ACTOR_ID}`);
    
    // Test a simple Apify call (just check if we can connect)
    // We won't actually run the actor here to avoid costs
    console.log('✅ Apify configuration looks good');
    console.log('   (Skipping actual Actor call to avoid costs)');
    
    return true;
  } catch (error: any) {
    console.error('❌ Apify connection test failed:', error.message);
    return false;
  }
}

async function testEnvironmentVariables() {
  console.log('Testing environment variables...\n');
  
  const required = ['APIFY_TOKEN', 'APIFY_ACTOR_ID', 'CRON_SECRET'];
  const missing: string[] = [];
  
  for (const key of required) {
    if (process.env[key]) {
      const value = process.env[key]!;
      const display = key === 'CRON_SECRET' 
        ? value.substring(0, 16) + '...' 
        : key === 'APIFY_TOKEN'
        ? value.substring(0, 20) + '...'
        : value;
      console.log(`✅ ${key}: ${display}`);
    } else {
      console.log(`❌ ${key}: NOT SET`);
      missing.push(key);
    }
  }
  
  if (missing.length > 0) {
    console.log(`\n⚠️  Missing environment variables: ${missing.join(', ')}`);
    console.log('   Make sure they are set in .env.local');
    return false;
  }
  
  return true;
}

async function main() {
  console.log('='.repeat(60));
  console.log('Compliance News Feed - Setup Test');
  console.log('='.repeat(60));
  console.log();
  
  // Load environment variables
  require('dotenv').config({ path: '.env.local' });
  
  const results = {
    env: await testEnvironmentVariables(),
    rss: false,
    apify: false,
  };
  
  if (results.env) {
    results.rss = await testRSSScraping();
    results.apify = await testApifyConnection();
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('Test Results Summary');
  console.log('='.repeat(60));
  console.log(`Environment Variables: ${results.env ? '✅' : '❌'}`);
  console.log(`RSS Scraping: ${results.rss ? '✅' : '❌'}`);
  console.log(`Apify Configuration: ${results.apify ? '✅' : '❌'}`);
  console.log();
  
  if (results.env && results.rss && results.apify) {
    console.log('🎉 All tests passed! Your setup is ready.');
    console.log('\nNext steps:');
    console.log('1. Restart your dev server: npm run dev');
    console.log('2. Test the cron endpoint');
    console.log('3. Check the frontend at /compliance-news-feed');
  } else {
    console.log('⚠️  Some tests failed. Please fix the issues above.');
  }
}

main().catch(console.error);




