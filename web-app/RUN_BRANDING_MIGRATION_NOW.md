# Run Branding & DBAs Migration - Step by Step

## What This Migration Creates

This migration creates the complete Branding & DBAs system:

### Tables:
1. **client_branding** - Primary branding information (legal name, primary DBA, website, logo)
2. **client_dbas** - DBAs/Trade Names with logo support
3. **client_branding_assets** - Branding assets (style guides, letterheads, brand folders)

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** in the left sidebar

### Step 2: Open the Migration File

The migration file is located at:
```
web-app/supabase/migrations/022_add_branding_dbas_tables.sql
```

### Step 3: Copy the Entire Migration

1. Open the file `022_add_branding_dbas_tables.sql`
2. Select **ALL** contents (Cmd+A / Ctrl+A)
3. Copy it (Cmd+C / Ctrl+C)

### Step 4: Run in Supabase SQL Editor

1. In Supabase SQL Editor, click **"New Query"** button (top right)
2. Paste the entire migration SQL (Cmd+V / Ctrl+V)
3. Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### Step 5: Verify Success ✅

You should see:
- ✅ **"Success. No rows returned"** - This is correct! (Table creation doesn't return rows)

### Step 6: Verify Tables Were Created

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

**Expected Result**: Should show all 3 tables

### Step 7: Verify logo_url Column Exists

```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'client_dbas' 
  AND column_name = 'logo_url';
```

**Expected Result**: Should return 1 row with `logo_url`

### Step 8: Restart Your Development Server

```bash
cd web-app
# Stop your server (Ctrl+C if running)
npm run dev
```

## You're Done! 🎉

After this, the Branding & DBAs tab will work with:
- ✅ Primary branding management
- ✅ DBA management with logo uploads
- ✅ Branding assets per DBA

## Troubleshooting

**"relation already exists" error:**
- Some tables might already exist
- This is OK - the migration uses `CREATE TABLE IF NOT EXISTS`
- Continue and verify the tables exist

**"column already exists" error:**
- The logo_url column might already exist
- This is OK - skip to Step 7 to verify

**Still seeing "Failed to load branding data":**
- Make sure you restarted the dev server
- Check browser console for errors
- Verify DATABASE_URL is set in .env.local





