# Run Loan Audit Migrations - URGENT

## ⚠️ FIXED: Table Name Issue Resolved

**All migrations have been updated to use `users` instead of `public_users`.**

The database table is named `users`, but Prisma maps it as `public_users`. The SQL migrations now correctly reference `users`.

## ⚠️ Required: Run These Migrations Now

You're seeing errors because the database tables and columns don't exist yet. Run these migrations **in order**:

---

## Step 1: Run Migration 057 (Loan Audit Tables)

This creates the core loan audit tables.

### Using Supabase SQL Editor:

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button

3. **Copy and Run Migration 057**
   - Open: `web-app/supabase/migrations/057_add_loan_audit_tables.sql`
   - Copy **ALL** contents (Cmd+A / Ctrl+A, then Cmd+C / Ctrl+C)
   - Paste into SQL Editor
   - Click **"Run"** (or Cmd+Enter / Ctrl+Enter)

4. **Verify Success**
   - Should see: "Success. No rows returned"
   - Run this to verify:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name LIKE 'loan_audit%'
   ORDER BY table_name;
   ```
   - Should show: `loan_audit_cycles`, `loan_audits`, `loan_audit_checklist_items`, `loan_audit_findings`, `loan_audit_attachments`, `loan_audit_audit_trail`, `loan_audit_cycle_responses`

---

## Step 2: Run Migration 058 (Workflow Enhancement)

This adds review/approval fields.

1. **Open SQL Editor** → **New Query**
2. **Copy and Run Migration 058**
   - Open: `web-app/supabase/migrations/058_enhance_loan_audit_workflow.sql`
   - Copy **ALL** contents
   - Paste and run

---

## Step 3: Run Migration 060 (Automation Configuration)

This adds configuration fields and closed_loans table.

1. **Open SQL Editor** → **New Query**
2. **Copy and Run Migration 060**
   - Open: `web-app/supabase/migrations/060_add_loan_audit_automation.sql`
   - Copy **ALL** contents
   - Paste and run

3. **Verify Success**
   ```sql
   -- Check configuration columns
   SELECT column_name 
   FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name = 'clients'
   AND column_name LIKE 'loan_audit%';
   
   -- Check closed_loans table
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name = 'closed_loans';
   ```

---

## Step 4: Regenerate Prisma Client

After all migrations:

```bash
cd web-app
npx prisma generate
```

You should see:
```
✔ Generated Prisma Client (v6.9.0) to ./node_modules/@prisma/client
```

---

## Step 5: Restart Development Server

```bash
# Stop server (Ctrl+C)
npm run dev
```

---

## Quick Verification

After migrations, test in browser:
1. Go to a client → Loan Audits service
2. Configuration tab should load without errors
3. Create Loan Audit modal should work
4. No more "column does not exist" errors

---

## Troubleshooting

### Error: "relation already exists"
- **Solution**: This is fine! The migration uses `IF NOT EXISTS`, so it's safe to run again.

### Error: "column already exists"
- **Solution**: This is fine! The migration uses `ADD COLUMN IF NOT EXISTS`, so it's safe to run again.

### Still seeing errors after migrations
1. Verify migrations ran successfully (use verification queries above)
2. Regenerate Prisma client: `npx prisma generate`
3. Restart dev server
4. Hard refresh browser (Cmd+Shift+R / Ctrl+Shift+R)

---

## Migration Order Summary

1. ✅ **057_add_loan_audit_tables.sql** - Core tables
2. ✅ **058_enhance_loan_audit_workflow.sql** - Review/approval fields
3. ✅ **060_add_loan_audit_automation.sql** - Configuration & closed_loans

**All three must be run for the system to work!**

