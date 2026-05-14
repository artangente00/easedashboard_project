#!/usr/bin/env node
/**
 * Diagnostic script to identify the root cause of 500 errors
 * Run with: node scripts/diagnose-500-errors.js
 */

const { PrismaClient } = require('@prisma/client')
require('dotenv').config({ path: '.env.local' })

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
})

async function diagnose() {
  console.log('🔍 Diagnosing 500 Errors...\n')
  
  // 1. Check environment variables
  console.log('1. Checking Environment Variables:')
  console.log('   DATABASE_URL:', process.env.DATABASE_URL ? '✅ Set' : '❌ Missing')
  console.log('   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:', process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? '✅ Set' : '❌ Missing')
  console.log('   CLERK_SECRET_KEY:', process.env.CLERK_SECRET_KEY ? '✅ Set' : '❌ Missing')
  console.log('')
  
  // 2. Check DATABASE_URL format
  if (process.env.DATABASE_URL) {
    const dbUrl = process.env.DATABASE_URL
    console.log('2. Checking DATABASE_URL Format:')
    if (dbUrl.includes('pooler.supabase.com')) {
      console.log('   ✅ Using connection pooling (correct for serverless)')
      if (dbUrl.includes(':6543') && dbUrl.includes('?pgbouncer=true')) {
        console.log('   ✅ Port 6543 with pgbouncer (Session mode - recommended)')
      } else if (dbUrl.includes(':5432') && dbUrl.includes('?pgbouncer=true')) {
        console.log('   ⚠️  Port 5432 with pgbouncer (Transaction mode - may work)')
      } else {
        console.log('   ⚠️  Missing pgbouncer parameter or wrong port')
        console.log('   💡 Should include: ?pgbouncer=true')
      }
    } else if (dbUrl.includes('db.supabase.co')) {
      console.log('   ❌ Using direct connection (will fail in serverless environments)')
      console.log('   💡 FIX: Switch to connection pooling')
      console.log('   💡 Get pooling URL from: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database')
      console.log('   💡 Use format: postgresql://postgres.ypkvixtdgvaxjwvjljkg:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true')
    } else {
      console.log('   ⚠️  Unknown connection format')
      console.log('   💡 Expected: pooler.supabase.com or db.supabase.co')
    }
    console.log('')
  }
  
  // 3. Test database connection
  console.log('3. Testing Database Connection:')
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('   ✅ Database connection successful')
    
    // Test a simple query
    const clientCount = await prisma.clients.count()
    console.log(`   ✅ Can query database (found ${clientCount} clients)`)
    
    // Test client_services table
    try {
      const serviceCount = await prisma.client_services.count()
      console.log(`   ✅ client_services table accessible (${serviceCount} records)`)
    } catch (error) {
      console.log('   ❌ Error accessing client_services table:', error.message)
    }
    
  } catch (error) {
    console.log('   ❌ Database connection failed')
    console.log('   Error:', error.message)
    console.log('   Code:', error.code)
    if (error.code === 'P1001') {
      console.log('   💡 This is a connection error. Check your DATABASE_URL')
    } else if (error.code === 'P1000') {
      console.log('   💡 Authentication failed. Check your database password')
    }
  }
  console.log('')
  
  // 4. Test Prisma schema
  console.log('4. Checking Prisma Schema:')
  try {
    // Try to find a client
    const testClient = await prisma.clients.findFirst({
      select: { id: true, name: true },
    })
    if (testClient) {
      console.log(`   ✅ Can query clients table (test client: ${testClient.name})`)
      
      // Test client_services relationship
      try {
        const services = await prisma.client_services.findMany({
          where: { client_id: testClient.id },
          take: 1,
        })
        console.log(`   ✅ Can query client_services (found ${services.length} services for test client)`)
      } catch (error) {
        console.log('   ❌ Error querying client_services:', error.message)
      }
    } else {
      console.log('   ⚠️  No clients found in database')
    }
  } catch (error) {
    console.log('   ❌ Error querying clients table:', error.message)
  }
  console.log('')
  
  // 5. Check for common issues
  console.log('5. Common Issues Check:')
  const issues = []
  
  if (!process.env.DATABASE_URL) {
    issues.push('DATABASE_URL environment variable is not set')
  }
  
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('pooler.supabase.com')) {
    issues.push('DATABASE_URL should use connection pooling (pooler.supabase.com)')
  }
  
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    issues.push('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is not set')
  }
  
  if (!process.env.CLERK_SECRET_KEY) {
    issues.push('CLERK_SECRET_KEY is not set')
  }
  
  if (issues.length === 0) {
    console.log('   ✅ No obvious configuration issues found')
  } else {
    console.log('   ⚠️  Found potential issues:')
    issues.forEach(issue => console.log(`      - ${issue}`))
  }
  
  console.log('')
  console.log('📋 Next Steps:')
  console.log('   1. If database connection failed, check your DATABASE_URL')
  console.log('   2. Run the health check endpoint: curl http://localhost:3001/api/health')
  console.log('   3. Check server logs when the 500 error occurs')
  console.log('   4. Verify all environment variables are set in your .env.local file')
}

diagnose()
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

