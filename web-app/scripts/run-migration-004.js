#!/usr/bin/env node

/**
 * Run Migration 004: Add LOS Fields to Clients Table
 * 
 * This script runs the migration to add los, access_provided_to_los, and nmls_access_provided
 * fields to the clients table.
 * 
 * Usage:
 *   node scripts/run-migration-004.js
 * 
 * Requires DATABASE_URL environment variable to be set.
 */

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('❌ Error: DATABASE_URL environment variable is not set.');
    console.log('\nPlease set DATABASE_URL in your .env.local file or export it:');
    console.log('  export DATABASE_URL="postgresql://..."');
    console.log('\nOr run with:');
    console.log('  DATABASE_URL="your-connection-string" node scripts/run-migration-004.js');
    process.exit(1);
  }

  // Read the migration file
  const migrationPath = path.join(__dirname, '../supabase/migrations/004_add_los_fields.sql');
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');

  console.log('🔄 Running migration 004: Add LOS Fields to Clients Table...\n');

  const client = new Client({
    connectionString: databaseUrl,
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Execute the migration
    await client.query(migrationSql);
    console.log('✅ Migration executed successfully!');
    console.log('\nAdded columns:');
    console.log('  - los');
    console.log('  - access_provided_to_los');
    console.log('  - nmls_access_provided');

    // Verify the columns were added
    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'clients' 
      AND column_name IN ('los', 'access_provided_to_los', 'nmls_access_provided')
      ORDER BY column_name;
    `);

    if (result.rows.length > 0) {
      console.log('\n✅ Verified columns exist:');
      result.rows.forEach(row => {
        console.log(`   - ${row.column_name} (${row.data_type})`);
      });
    }

    console.log('\n✨ Migration complete!');
  } catch (error) {
    console.error('❌ Error running migration:', error.message);
    if (error.message.includes('already exists')) {
      console.log('\nℹ️  Some columns may already exist. This is safe to ignore.');
    } else {
      process.exit(1);
    }
  } finally {
    await client.end();
  }
}

runMigration();





