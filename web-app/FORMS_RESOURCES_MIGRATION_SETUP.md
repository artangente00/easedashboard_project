# Forms & Resources Library Migration Setup

You need to run **TWO** database migrations to enable the Forms & Resources Library with internal document support.

## Step 1: Run Migration 066 - Add `is_internal` Field

This migration adds the `is_internal` column that controls document visibility.

### Using Supabase Dashboard (Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button

3. **Copy and Run Migration 066**
   - Open the file: `web-app/supabase/migrations/066_add_forms_resource_is_internal.sql`
   - Copy **ALL** contents (Cmd+A, then Cmd+C)
   - Paste into SQL Editor (Cmd+V)
   - Click **"Run"** (or press Cmd+Enter / Ctrl+Enter)

### ✅ Expected Result

You should see: **"Success. No rows returned"** - This is correct!

### 🔍 Verify Migration 066 Success

Run this in Supabase SQL Editor:

```sql
-- Check if is_internal column exists
SELECT column_name, data_type, column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'forms_resource_documents'
  AND column_name = 'is_internal';
```

**Expected Result**: Should return 1 row showing the `is_internal` column ✅

---

## Step 2: Run Migration 067 - Add `internal_document_tags` Field

This migration adds the `internal_document_tags` column for tagging internal documents.

### Using Supabase Dashboard

1. **In the same SQL Editor** (or create a new query)

2. **Copy and Run Migration 067**
   - Open the file: `web-app/supabase/migrations/067_add_forms_resource_internal_document_tags.sql`
   - Copy **ALL** contents
   - Paste into SQL Editor
   - Click **"Run"**

### ✅ Expected Result

You should see: **"Success. No rows returned"** - This is correct!

### 🔍 Verify Migration 067 Success

Run this in Supabase SQL Editor:

```sql
-- Check if internal_document_tags column exists
SELECT column_name, data_type
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'forms_resource_documents'
  AND column_name = 'internal_document_tags';
```

**Expected Result**: Should return 1 row showing the `internal_document_tags` column ✅

---

## Step 3: Regenerate Prisma Client

After both migrations, regenerate the Prisma client:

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

## Step 4: Restart Development Server

**Important**: You must restart your dev server after regenerating Prisma:

```bash
# Stop server (Ctrl+C in terminal)
# Then restart:
npm run dev
```

---

## Step 5: Verify Everything Works

1. **Refresh your browser** (hard refresh: Cmd+Shift+R / Ctrl+Shift+R)
2. **Navigate to Forms & Resources Library**
3. **Try uploading a document** - it should work now!
4. **Check that "Internal Only" checkbox appears** in the upload modal

---

## Troubleshooting

### Error: "column already exists"
- **Solution**: This is fine! The migrations use `IF NOT EXISTS`, so it's safe to run again.
- Just continue to Step 3 (regenerate Prisma client)

### Error: "relation does not exist"
- **Solution**: Make sure the `forms_resource_documents` table exists first.
- Check: `SELECT * FROM forms_resource_documents LIMIT 1;`
- If the table doesn't exist, you may need to run earlier migrations first

### Still seeing "column does not exist" errors after migrations
1. **Verify migrations ran successfully** (use verification queries above)
2. **Regenerate Prisma client**: `npx prisma generate`
3. **Restart dev server** (stop and start again)
4. **Hard refresh browser** (Cmd+Shift+R / Ctrl+Shift+R)
5. **Check server console** for any Prisma errors

### Prisma client not updating
- Make sure you're in the `web-app` directory when running `npx prisma generate`
- Check that `prisma/schema.prisma` includes both fields:
  - `is_internal Boolean @default(false)`
  - `internal_document_tags Json?`

---

## Migration Order Summary

**Both migrations must be run in order:**

1. ✅ **066_add_forms_resource_is_internal.sql** - Adds `is_internal` column
2. ✅ **067_add_forms_resource_internal_document_tags.sql** - Adds `internal_document_tags` column

**After both migrations:**
3. ✅ Run `npx prisma generate`
4. ✅ Restart dev server

---

## Quick Checklist

- [ ] Migration 066 run successfully
- [ ] Migration 067 run successfully
- [ ] Prisma client regenerated (`npx prisma generate`)
- [ ] Dev server restarted
- [ ] Browser refreshed
- [ ] Forms & Resources Library loads without errors
- [ ] Upload modal shows "Internal Only" checkbox

Once all checkboxes are complete, the Forms & Resources Library should be fully operational! 🎉


