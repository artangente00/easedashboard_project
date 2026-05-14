#!/usr/bin/env node

/**
 * Test Connection Pooling URLs
 * 
 * This script helps you find the correct connection pooling URL
 * by testing common regions.
 */

const password = 'Timkayla53333'
const projectRef = 'ypkvixtdgvaxjwvjljkg'

const commonRegions = [
  'us-east-1',      // US East (N. Virginia) - Most common
  'us-west-1',      // US West (N. California)
  'us-west-2',      // US West (Oregon)
  'eu-west-1',      // Europe (Ireland)
  'eu-central-1',   // Europe (Frankfurt)
  'ap-southeast-1',  // Asia Pacific (Singapore)
  'ap-northeast-1', // Asia Pacific (Tokyo)
]

console.log('🔍 Connection Pooling URL Helper\n')
console.log('Your current direct connection URL:')
console.log(`  postgresql://postgres:${password}@db.${projectRef}.supabase.co:5432/postgres\n`)

console.log('📋 Try these connection pooling URLs (one should work):\n')

commonRegions.forEach((region, index) => {
  const poolingUrl = `postgresql://postgres.${projectRef}:${password}@aws-0-${region}.pooler.supabase.com:6543/postgres?pgbouncer=true`
  console.log(`${index + 1}. ${region}:`)
  console.log(`   ${poolingUrl}\n`)
})

console.log('📝 Instructions:')
console.log('1. Go to: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database')
console.log('2. Click "Connection pooling" tab')
console.log('3. Copy the "Session mode" URL')
console.log('4. Replace [YOUR-PASSWORD] with: Timkayla53333')
console.log('5. Or try one of the URLs above (most likely #1 - us-east-1)\n')

console.log('🧪 To test a URL:')
console.log('1. Update DATABASE_URL in .env.local with one of the URLs above')
console.log('2. Run: node scripts/test-supabase-connection.js')
console.log('3. If it shows "✅ Using Connection Pooling", you\'re good!')

