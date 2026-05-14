# AuditHound Setup Guide

## 🎯 What This Does

This sets up the complete AuditHound Compliance Archive & Evidence Center with:
- Database tables for cycles, entities, findings, reports, and audit logs
- API routes for all CRUD operations
- Full UI with Dashboard, Reports, Findings Archive, and Remediation Tracker

---

## 📋 Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - (Or go to: Database → SQL Editor)

3. **Create New Query**
   - Click **"New Query"** button (top right)

4. **Copy Migration SQL**
   - Open the file: `web-app/supabase/migrations/035_add_audit_hound_tables.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

5. **Paste and Run**
   - Paste into the SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### ✅ Expected Result

You should see:
- **"Success. No rows returned"** - This is correct! (Table creation doesn't return rows)

### 🔍 Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify all AuditHound tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'audit_cycles',
    'audit_entities',
    'audit_findings',
    'audit_reports',
    'audit_actions_log',
    'audit_compliance_score'
  )
ORDER BY table_name;
```

**Expected Result**: Should show all 6 tables ✅

---

## 📋 Step 2: Regenerate Prisma Client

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

**Note**: If you see any warnings about missing types, that's okay - the client will still be generated correctly.

---

## 📋 Step 3: Restart Development Server

Restart your Next.js development server to pick up the new Prisma client:

```bash
# Stop your server if it's running (Ctrl+C)
# Then restart:
cd web-app
npm run dev
```

### ✅ Verify Server Starts Successfully

You should see:
- No Prisma-related errors
- Server running on `http://localhost:3000` (or your configured port)

---

## 🧪 Step 4: Test AuditHound (Optional but Recommended)

### 4.1 Navigate to AuditHound

1. Go to any client in your application
2. Navigate to **Services & Audit Tools** tab
3. Click on the **Audit Hound** tile (should show the logo)

### 4.2 Test the Dashboard

1. You should see the **Dashboard** tab by default
2. Check that summary cards load (may show zeros if no data yet)
3. Verify tabs are working:
   - Dashboard
   - Reports & PDFs
   - Findings Archive
   - Remediation Tracker

### 4.3 Test Creating a Cycle (Optional)

1. Go to the **Dashboard** tab
2. The UI is ready - you can create cycles, entities, and findings through the API
3. Check browser console for any errors

---

## 🔧 Troubleshooting

### "relation already exists" error
- The tables might already exist
- Check if they exist: `SELECT * FROM audit_cycles LIMIT 1;`
- If they exist, skip to Step 2 (regenerate Prisma client)

### "Prisma client not initialized" error
- Make sure you ran `npx prisma generate`
- Make sure you restarted the dev server
- Check that `DATABASE_URL` is set in `.env.local`

### Tables not showing in Supabase
- Verify you ran the migration in the correct project
- Check the SQL Editor history to confirm it ran
- Re-run the verification query

### API routes returning 500 errors
- Check that Prisma client was regenerated
- Verify database connection in `.env.local`
- Check server console for specific error messages

---

## ✅ Success Checklist

- [ ] Migration ran successfully (no errors)
- [ ] All 6 tables exist (verified with SQL query)
- [ ] Prisma client regenerated successfully
- [ ] Development server restarted
- [ ] AuditHound service page loads without errors
- [ ] All 4 tabs are visible and clickable
- [ ] Dashboard shows (even if with zero data)

---

## 🎉 Next Steps

Once setup is complete, you can:

1. **Create Audit Cycles** - Set up monitoring cycles (monthly/quarterly)
2. **Add Entities** - Register entities to monitor (company, branches, DBAs, etc.)
3. **Upload Reports** - Add audit report PDFs
4. **Create Findings** - Add compliance findings with evidence
5. **Track Remediation** - Update finding status and upload remediation evidence

All functionality is ready to use! 🚀





