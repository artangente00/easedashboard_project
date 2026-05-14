# HR & Team Management Setup Guide

## Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button (top right)

3. **Copy Migration SQL**
   - Open the file: `web-app/supabase/migrations/065_add_hr_team_management_tables.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

4. **Paste and Run**
   - Paste into the SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### ✅ Expected Result

You should see:
- **"Success. No rows returned"** - This is correct! (Table creation doesn't return rows)

### 🔍 Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify all HR tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'employees',
    'compensation_history',
    'time_entries',
    'pto_requests',
    'pto_balances',
    'benefits_enrollments',
    'hr_documents',
    'employee_checklists',
    'checklist_items'
  )
ORDER BY table_name;
```

**Expected Result**: Should show all 9 tables ✅

---

## Step 2: Create Storage Bucket for HR Documents

1. **Go to Supabase Dashboard**
   - Navigate to: **Storage** in the left sidebar

2. **Create New Bucket**
   - Click **"New bucket"** button
   - Name: `hr-documents`
   - **Public bucket**: Leave **unchecked** (private)
   - Click **"Create bucket"**

---

## Step 3: Regenerate Prisma Client

After the migration, regenerate the Prisma client so it includes the new models:

```bash
cd web-app
npx prisma generate
```

### ✅ Expected Output

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

---

## Step 4: Restart Your Development Server

```bash
cd web-app
# Stop your server (Ctrl+C if needed)
npm run dev
```

---

## Step 5: Test the HR Module

1. **Navigate to HR & Team Management**
   - Click on **"HR & Team Management"** in the sidebar
   - You should see the dashboard with metrics

2. **Add an Employee**
   - Click on **"Employees"** tab
   - Click **"Add Employee"** button
   - Fill in the form and submit

3. **Test Features**
   - View employee list
   - View employee details
   - Submit time entries
   - Request PTO
   - Upload documents

---

## Troubleshooting

### "Failed to load dashboard metrics" Error

**Cause**: Database tables don't exist yet

**Fix**: 
1. Make sure you ran the migration (Step 1)
2. Verify tables exist using the verification query
3. Regenerate Prisma client: `npx prisma generate`
4. Restart your dev server

### "Prisma client not initialized" Error

**Fix**: 
1. Run `npx prisma generate`
2. Restart your dev server
3. Check that `DATABASE_URL` is set in `.env.local`

### "Storage bucket not found" Error

**Fix**: 
1. Create the `hr-documents` bucket in Supabase Storage (Step 2)
2. Make sure it's set to private (not public)

### "Table already exists" Error

**Fix**: 
- This is OK if you're re-running the migration
- The migration uses `CREATE TABLE IF NOT EXISTS`, so it's safe to run multiple times
- Continue with Step 2 (regenerate Prisma client)

---

## Next Steps

Once the setup is complete, you can:

1. **Add Employees**: Start adding your team members
2. **Set Up Compensation**: Add compensation history for each employee
3. **Configure PTO**: Set up PTO balances and accrual rules
4. **Upload Documents**: Add company policies and employment agreements
5. **Create Checklists**: Set up onboarding/offboarding templates

---

## Support

If you encounter any issues:
1. Check the browser console for errors
2. Check the server logs for API errors
3. Verify all tables exist using the verification query
4. Make sure Prisma client is regenerated


