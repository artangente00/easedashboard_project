# Running AuditHound v2 Database Migration

## Option 1: Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New query"

3. **Copy and Run Migration**
   - Open the file: `web-app/supabase/migrations/036_audit_hound_v2_upgrade.sql`
   - Copy the entire contents
   - Paste into the SQL Editor
   - Click "Run" (or press Cmd/Ctrl + Enter)

4. **Verify Success**
   - You should see "Success. No rows returned"
   - Check that the new tables exist:
     ```sql
     SELECT table_name 
     FROM information_schema.tables 
     WHERE table_schema = 'public' 
     AND table_name LIKE 'audit_%'
     ORDER BY table_name;
     ```

## Option 2: Using psql (if you have database connection)

If you have direct database access, you can run:

```bash
psql -h your-db-host -U postgres -d postgres -f supabase/migrations/036_audit_hound_v2_upgrade.sql
```

## What This Migration Does

1. ✅ Updates `audit_cycles` table:
   - Adds `label` column
   - Updates `cycle_type` to include 'ad_hoc'
   - Updates `status` to include 'planned', 'in_progress', 'completed'

2. ✅ Updates `audit_entities` table:
   - Adds `role_or_title` column
   - Adds `primary_urls` column (copies from `urls`)

3. ✅ Creates `audit_runs` table:
   - New table for tracking scanning runs
   - Links to entities, cycles, and clients

4. ✅ Updates `audit_reports` table:
   - Adds `run_id` column
   - Updates `report_type` constraint

5. ✅ Updates `audit_findings` table:
   - Adds `run_id`, `platform`, `content_url`, `type` columns
   - Adds `remediation_evidence` JSONB column

6. ✅ Updates `audit_actions_log` table:
   - Adds `run_id` and `metadata` columns

7. ✅ Creates `audit_entity_risk_score` table:
   - New table for risk scoring per entity/cycle

## After Migration

1. **Restart your development server**:
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart:
   npm run dev
   ```

2. **Verify the dashboard loads**:
   - Navigate to AuditHound for any client
   - Dashboard should load without errors
   - You should see the new v2 interface

## Troubleshooting

If you encounter errors:

1. **Check if tables already exist**:
   ```sql
   SELECT EXISTS (
     SELECT FROM information_schema.tables 
     WHERE table_name = 'audit_runs'
   );
   ```

2. **Check for constraint conflicts**:
   - The migration uses `DROP CONSTRAINT IF EXISTS` to avoid conflicts
   - If you see constraint errors, the migration should handle them

3. **Verify Prisma Client is generated**:
   ```bash
   npx prisma generate
   ```

## Next Steps

After the migration completes successfully:

1. ✅ Prisma schema is already updated
2. ✅ Prisma Client is already generated
3. ✅ Restart your dev server
4. ✅ Test the AuditHound v2 dashboard

The migration is idempotent (safe to run multiple times) - it checks for existing columns/tables before creating them.





