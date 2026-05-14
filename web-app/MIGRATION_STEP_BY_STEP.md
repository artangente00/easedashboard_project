# Step-by-Step Migration Guide

## Prerequisites
- Access to Supabase Dashboard: https://app.supabase.com
- Your project selected
- SQL Editor open

---

## Step 1: Run Migration 057 (Core Tables)

### Instructions:
1. **Open Supabase SQL Editor**
   - Go to: https://app.supabase.com
   - Select your project
   - Click **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button

2. **Copy Migration 057**
   - Open file: `web-app/supabase/migrations/057_add_loan_audit_tables.sql`
   - Select ALL content (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

3. **Paste and Run**
   - Paste into SQL Editor
   - Click **"Run"** button (or press Cmd+Enter / Ctrl+Enter)

4. **Verify Success**
   - Should see: "Success. No rows returned" or similar
   - If you see errors, copy them and we'll fix them

5. **Check Tables Created**
   - Run this verification query:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name LIKE 'loan_audit%'
   ORDER BY table_name;
   ```
   - Should show: `loan_audit_attachments`, `loan_audit_audit_trail`, `loan_audit_checklist_items`, `loan_audit_cycles`, `loan_audit_cycle_responses`, `loan_audit_findings`, `loan_audits`

**✅ Once Step 1 is complete, let me know and we'll proceed to Step 2!**

---

## Step 2: Run Migration 058 (Workflow Enhancement)

### Instructions:
1. **New Query in SQL Editor**
   - Click **"New Query"** button

2. **Copy Migration 058**
   - Open file: `web-app/supabase/migrations/058_enhance_loan_audit_workflow.sql`
   - Select ALL content
   - Copy

3. **Paste and Run**
   - Paste into SQL Editor
   - Click **"Run"**

4. **Verify Success**
   - Should see: "Success. No rows returned"

**✅ Once Step 2 is complete, let me know and we'll proceed to Step 3!**

---

## Step 3: Run Migration 060 (Automation Configuration)

### Instructions:
1. **New Query in SQL Editor**
   - Click **"New Query"** button

2. **Copy Migration 060**
   - Open file: `web-app/supabase/migrations/060_add_loan_audit_automation.sql`
   - Select ALL content
   - Copy

3. **Paste and Run**
   - Paste into SQL Editor
   - Click **"Run"**

4. **Verify Success**
   - Should see: "Success. No rows returned"

5. **Check Configuration Columns**
   - Run this verification query:
   ```sql
   SELECT column_name 
   FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name = 'clients'
   AND column_name LIKE 'loan_audit%';
   ```
   - Should show: `loan_audit_auto_create_cycles`, `loan_audit_fixed_count`, `loan_audit_percentage`, `loan_audit_selection_method`

6. **Check closed_loans Table**
   - Run this verification query:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name = 'closed_loans';
   ```
   - Should show: `closed_loans`

**✅ Once Step 3 is complete, let me know and we'll proceed to Step 4!**

---

## Step 4: Regenerate Prisma Client

### Instructions:
1. **Open Terminal**
   - Navigate to the web-app directory

2. **Run Prisma Generate**
   ```bash
   cd web-app
   npx prisma generate
   ```

3. **Verify Success**
   - Should see: `✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client`

**✅ Once Step 4 is complete, let me know and we'll proceed to Step 5!**

---

## Step 5: Restart Development Server

### Instructions:
1. **Stop Current Server**
   - Press Ctrl+C in the terminal where your dev server is running

2. **Start Server**
   ```bash
   npm run dev
   ```

3. **Test**
   - Navigate to a client's Loan Audits service
   - Try to view a loan audit
   - Should no longer see 500 errors

**✅ All done! Let me know if everything works or if you encounter any issues!**

---

## Troubleshooting

### Error: "relation already exists"
- **Solution**: This is fine! The migration uses `IF NOT EXISTS`, so it's safe to run again.

### Error: "column already exists"
- **Solution**: This is fine! The migration uses `ADD COLUMN IF NOT EXISTS`, so it's safe to run again.

### Error: "type already exists"
- **Solution**: This is fine! The migration checks for existence before creating.

### Still seeing 500 errors after migrations
1. Verify migrations ran successfully (use verification queries above)
2. Make sure you ran `npx prisma generate`
3. Restart dev server
4. Hard refresh browser (Cmd+Shift+R / Ctrl+Shift+R)



