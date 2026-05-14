# Guide: Running the Renewal Status Migration

## 🎯 What This Migration Does

This migration adds the `renewal_status` field to the `company_licenses` table. This field tracks renewal status (Approved, Submitted, Not Submitted) and is only used when EASE handles Company License Renewals for the client.

## 📋 Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Log in to your account
3. Select your project
4. In the left sidebar, click on **"SQL Editor"** (or navigate to: Database → SQL Editor)

### Step 2: Open the Migration File

The migration file is located at:
```
web-app/supabase/migrations/041_add_renewal_status_to_company_licenses.sql
```

### Step 3: Copy the SQL

1. Open `web-app/supabase/migrations/041_add_renewal_status_to_company_licenses.sql`
2. Select **ALL** the contents (Ctrl+A / Cmd+A)
3. Copy it (Ctrl+C / Cmd+C)

### Step 4: Paste and Run in Supabase

1. In the Supabase SQL Editor:
   - Click **"New query"** if needed
   - Paste the SQL (Ctrl+V / Cmd+V) into the editor
   
2. Review the SQL (optional but recommended):
   - Check that you see:
     - ALTER TABLE statement to add `renewal_status` column
     - CHECK constraint for valid values
     - COMMENT on the column
   
3. Click **"Run"** button (or press Ctrl+Enter / Cmd+Enter)

### Step 5: Verify Success ✅

You should see:
- ✅ **"Success. No rows returned"** or **"Success"** message
- No error messages

If you see errors, note them and we can troubleshoot.

### Step 6: Verify Column Was Added

Run this verification query in the SQL Editor:

```sql
-- Verify renewal_status column exists
SELECT 
  column_name,
  data_type,
  is_nullable,
  '✅ Column exists' as status
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'company_licenses' 
  AND column_name = 'renewal_status';
```

**Expected Result**: Should show 1 row with:
- `column_name`: `renewal_status`
- `data_type`: `text`
- `is_nullable`: `YES`

### Step 7: Verify Check Constraint

Run this query to verify the constraint:

```sql
-- Verify check constraint exists
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'public.company_licenses'::regclass
  AND conname LIKE '%renewal_status%';
```

**Expected Result**: Should show a constraint that checks for values: 'Approved', 'Submitted', 'Not Submitted'

### Step 8: Regenerate Prisma Client

After the migration, regenerate the Prisma client:

```bash
cd web-app
npx prisma generate
```

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

### Step 9: Restart Your Development Server

```bash
cd web-app
# Stop your server (Ctrl+C if needed)
npm run dev
```

## ✅ Migration Complete!

After completing these steps:

1. ✅ The `renewal_status` column will be available in the `company_licenses` table
2. ✅ The Renewal Status column will appear in the Licensing view when EASE handles renewals
3. ✅ You can set renewal status when adding/editing licenses
4. ✅ The automatic reset on November 1 will work once the cron job is configured

## 🔍 Troubleshooting

### If you see "column already exists" error:
- The column may have already been added
- Run the verification query (Step 6) to confirm
- If it exists, you can skip the migration

### If you see constraint errors:
- The migration uses `IF NOT EXISTS` checks, so it should be safe to run multiple times
- If issues persist, check the exact error message

## Next Steps

After the migration:
1. ✅ Test adding a license with renewal status
2. ✅ Verify the Renewal Status column appears when EASE handles renewals
3. ✅ Configure the cron job for automatic reset (see main implementation summary)





