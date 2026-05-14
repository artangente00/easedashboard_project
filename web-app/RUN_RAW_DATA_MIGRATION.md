# Run Raw Data Migration for Company Licenses

## 🎯 What This Does

This migration adds a `raw_data` JSONB column to the `company_licenses` table to store all original NMLS/manual import fields for detailed viewing.

## 📋 Step-by-Step Instructions

### Step 1: Open Supabase Dashboard

1. Go to: **https://app.supabase.com**
2. Select your project

### Step 2: Open SQL Editor

1. Click on **"SQL Editor"** in the left sidebar
2. Click **"New Query"** button (top right)

### Step 3: Copy and Run Migration

**⚠️ IMPORTANT: Copy ONLY the SQL below, NOT the markdown guide!**

Copy this SQL code:

```sql
-- ============================================
-- Add raw_data JSON field to company_licenses table
-- ============================================
-- This field stores the raw NMLS/manual import data for reference

-- Add raw_data column to company_licenses table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'company_licenses' 
    AND column_name = 'raw_data'
  ) THEN
    ALTER TABLE "public"."company_licenses"
    ADD COLUMN "raw_data" JSONB DEFAULT NULL;
    
    -- Add comment to document the field
    COMMENT ON COLUMN "public"."company_licenses"."raw_data" IS 'Stores raw NMLS/manual import data (all original fields) for reference and detailed viewing';
  END IF;
END $$;
```

**Steps:**
1. Select **ONLY the SQL code above** (from `-- ============================================` to `END $$;`)
2. Copy it (Cmd+C / Ctrl+C)
3. Paste into SQL Editor
4. Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

**OR** open the file directly:
- File location: `web-app/supabase/migrations/086_add_raw_data_to_company_licenses.sql`
- Copy ALL contents from that file (it's pure SQL, no markdown)

### Step 4: Verify Success ✅

You should see:
- **"Success. No rows returned"** - This is correct!

### Step 5: Verify Column Was Added

Run this query to verify:

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'company_licenses' 
  AND column_name = 'raw_data';
```

**Expected Result**: Should show `raw_data` with data_type `jsonb`

## ✅ After Migration

1. **Regenerate Prisma Client** (if needed):
   ```bash
   cd web-app
   npx prisma generate
   ```

2. **Restart Development Server**:
   ```bash
   npm run dev
   ```

## 🎉 What's Next

After running this migration:
- ✅ New license imports will store all raw NMLS fields
- ✅ License detail view will show all import fields
- ✅ All NMLS data will be preserved for reference
