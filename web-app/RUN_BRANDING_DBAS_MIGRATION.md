# Guide: Running the Branding & DBAs Migration

## Summary

This migration creates the complete Branding & DBAs system in your SQL database.

## What Gets Created

### Tables:
1. **client_branding** - Primary branding information for each client (legal name, primary DBA, website, logo)
2. **client_dbas** - DBAs (Doing Business As) / Trade Names for each client
3. **client_branding_assets** - Branding assets (style guides, letterheads, brand folders) for each DBA

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** (or Database → SQL Editor)

### Step 2: Open the Migration File

The migration file is at:
```
web-app/supabase/migrations/022_add_branding_dbas_tables.sql
```

### Step 3: Copy and Run

1. Open the migration file
2. Select **ALL** contents (Cmd+A / Ctrl+A)
3. Copy it (Cmd+C / Ctrl+C)
4. Paste into Supabase SQL Editor
5. Click **"Run"** (or Cmd+Enter / Ctrl+Enter)

### Step 4: Verify Success

You should see:
- ✅ **"Success. No rows returned"** or **"Success"**

### Step 5: Verify Tables Were Created

Run this verification query:

```sql
-- Verify all branding tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('client_branding', 'client_dbas', 'client_branding_assets')
ORDER BY table_name;
```

You should see all 3 tables listed.

### Step 6: Regenerate Prisma Client (Already Done!)

The Prisma client has already been regenerated. If you need to regenerate it again:

```bash
cd web-app
npx prisma generate
```

### Step 7: Restart Your Development Server

```bash
cd web-app
# Stop your server (Ctrl+C if needed)
npm run dev
```

### Step 8: Test the Application

1. Navigate to any client in your application
2. Go to the **"Branding & DBAs"** tab
3. You should now see:
   - Primary Branding section (can edit legal name, primary DBA, website, logo)
   - DBAs / Trade Names table (can add, edit, delete DBAs)
   - Branding Assets (can be edited per DBA)

## Features Available After Migration

✅ **Primary Branding Management**
- Edit legal name
- Set primary DBA
- Set primary website
- Upload primary logo URL

✅ **DBA Management**
- Add multiple DBAs per client
- Set NMLS ID for each DBA
- Track state/jurisdiction registrations
- Mark one DBA as primary
- Set active/inactive status
- Add notes per DBA

✅ **Branding Assets**
- Style Guide URL per DBA
- Letterhead URL per DBA
- Brand Folder URL per DBA
- Notes per DBA

## Troubleshooting

**"relation already exists" error:**
- The table might already exist
- Check if it exists: `SELECT * FROM client_branding LIMIT 1;`
- If it exists, skip to Step 6 (regenerate Prisma client)

**"Failed to load branding data" error:**
- Make sure you ran the migration SQL
- Make sure you regenerated Prisma client: `npx prisma generate`
- Make sure you restarted the dev server
- Check that `DATABASE_URL` is set in `.env.local`

**"Prisma client not initialized" error:**
- Run: `npx prisma generate`
- Restart your dev server
- Check that `DATABASE_URL` is set correctly

## Current Status

✅ **Prisma Schema** - Already defined  
✅ **API Endpoints** - Already created (`/api/clients/[id]/branding`, `/api/clients/[id]/dbas`)  
✅ **Frontend Component** - Already created (`BrandingDBAsView.tsx`)  
✅ **Prisma Client** - Already regenerated  
⏳ **Database Migration** - **YOU NEED TO RUN THIS** (Step 3 above)





