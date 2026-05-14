# Run State Filings Migration - REQUIRED

## ⚠️ Required: Run This Migration Now

You're seeing errors because the database tables don't exist yet. Run this migration to create the state filing tables.

---

## Step 1: Run Migration 076 (State Filings Tables)

This creates all the state filing tables needed for the service.

### Using Supabase SQL Editor:

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button

3. **Copy and Run Migration 076**
   - Open: `web-app/supabase/migrations/076_add_state_filings_tables.sql`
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
   AND table_name LIKE 'state_filing%'
   ORDER BY table_name;
   ```
   - Should show: `state_filing_activities`, `state_filing_attachments`, `state_filing_periods`, `state_filings`

---

## Step 2: Regenerate Prisma Client (Already Done)

The Prisma client has already been regenerated. If you need to do it again:

```bash
cd web-app
npx prisma generate
```

---

## Step 3: Restart Development Server

1. Stop your Next.js dev server (Ctrl+C)
2. Start it again:
   ```bash
   npm run dev
   ```

---

## ✅ Verification

After running the migration, the State Filings service should work correctly. You should be able to:
- View the State Filings service page
- See filings auto-generated based on client licenses
- Navigate between years
- View filing history



