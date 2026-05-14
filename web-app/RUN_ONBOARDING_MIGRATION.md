# Run Onboarding Migration - Step by Step Guide

## 🎯 What This Migration Does

This migration adds:
- ✅ Client status field (Onboarding, Active, Inactive)
- ✅ Onboarding completion percentage tracking
- ✅ Company license renewal and registered agent flags
- ✅ `client_branches` table
- ✅ `client_teams` table
- ✅ New document categories for required onboarding documents

---

## 📋 Step-by-Step Instructions

### Step 1: Open the Migration File

The migration file is located at:
```
web-app/supabase/migrations/039_add_client_onboarding_and_branches_teams.sql
```

**In your code editor:**
1. Navigate to the file above
2. Open it
3. You'll see SQL code starting with `-- Add Client Onboarding Fields...`

### Step 2: Copy ALL the SQL

1. **Select ALL** the contents:
   - **Mac**: Press `Cmd + A`
   - **Windows/Linux**: Press `Ctrl + A`

2. **Copy** the selected text:
   - **Mac**: Press `Cmd + C`
   - **Windows/Linux**: Press `Ctrl + C`

### Step 3: Go to Supabase Dashboard

1. Open your web browser
2. Go to: **https://app.supabase.com**
3. **Log in** to your account
4. **Select your project** from the project list

### Step 4: Open SQL Editor

1. In the left sidebar, click on **"SQL Editor"**
   - (It's usually near the bottom of the sidebar)
   - Or navigate: **Database** → **SQL Editor**

2. Click the **"New query"** button (top right of the SQL Editor)

### Step 5: Paste and Run the Migration

1. **Paste** the SQL you copied:
   - Click in the SQL editor text area
   - **Mac**: Press `Cmd + V`
   - **Windows/Linux**: Press `Ctrl + V`

2. **Review** the SQL (optional but recommended):
   - You should see comments like `-- Add onboarding fields to clients table`
   - You should see `CREATE TABLE` statements for `client_branches` and `client_teams`
   - You should see `ALTER TYPE` statements for document categories

3. **Run** the migration:
   - Click the **"Run"** button (green button, usually bottom right)
   - **OR** press `Cmd + Enter` (Mac) or `Ctrl + Enter` (Windows/Linux)

### Step 6: Verify Success ✅

**Expected Result:**
- You should see: **"Success. No rows returned"** 
- This is **correct** - table creation doesn't return rows!

**If you see errors:**
- Note the error message
- Common issues:
  - If enum already exists: That's okay, the migration checks for this
  - If column already exists: That's okay, the migration checks for this
  - If you see foreign key errors: Make sure the `people` and `client_dbas` tables exist

### Step 7: Verify Tables Were Created

Run this verification query in the SQL Editor (paste and run):

```sql
-- Verify new tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('client_branches', 'client_teams')
ORDER BY table_name;
```

**Expected Result**: Should show both `client_branches` and `client_teams` ✅

### Step 8: Verify Columns Were Added

Run this query to check the new columns on the `clients` table:

```sql
-- Verify new columns on clients table
SELECT 
  column_name,
  data_type,
  '✅ Column exists' as status
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'clients'
  AND column_name IN (
    'status',
    'onboarding_completion_percent',
    'handles_company_license_renewals',
    'handles_registered_agent'
  )
ORDER BY column_name;
```

**Expected Result**: Should show all 4 columns ✅

### Step 9: Verify Enum Values Were Added

Run this query to check document category enum values:

```sql
-- Verify new document category enum values
SELECT 
  enumlabel as category_name,
  '✅ Enum value exists' as status
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ClientDocumentCategory')
  AND enumlabel IN (
    'OPERATING_AGREEMENT_OR_BYLAWS',
    'EIN_LETTER_CP575',
    'POLICIES_AND_PROCEDURES',
    'COMPENSATION_PLAN',
    'EMPLOYMENT_AGREEMENT_SAMPLE',
    'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE',
    'PAST_EXAM_REPORT'
  )
ORDER BY enumlabel;
```

**Expected Result**: Should show all 7 new document categories ✅

---

## 🎉 Next Steps After Migration

Once the migration is successful:

1. **Regenerate Prisma Client:**
   ```bash
   cd web-app
   npx prisma generate
   ```

2. **Restart your development server:**
   ```bash
   npm run dev
   ```

3. **Test the onboarding wizard:**
   - Click "Add New Client" button
   - The onboarding wizard should open
   - Try creating a new client

---

## ❌ Troubleshooting

### Error: "type client_status already exists"
**Solution**: This is okay! The migration checks for this. You can ignore this error or the migration should handle it automatically.

### Error: "column already exists"
**Solution**: This means the column was already added. The migration should handle this, but if you see this error, the column exists and you can proceed.

### Error: "relation 'people' does not exist"
**Solution**: Make sure you've run all previous migrations. The `people` table should exist from earlier migrations.

### Error: "relation 'client_dbas' does not exist"
**Solution**: Make sure you've run the branding/DBAs migration (022_add_branding_dbas_tables.sql) first.

### Migration runs but verification queries show nothing
**Solution**: 
- Check that you're looking at the correct schema (`public`)
- Try refreshing the Supabase dashboard
- Check the SQL Editor history to see if the migration actually ran

---

## 📞 Need Help?

If you encounter any errors:
1. Copy the **exact error message** from Supabase
2. Note which step you were on
3. Share the error and I can help troubleshoot!

---

**Ready?** Start with Step 1 above! 🚀





