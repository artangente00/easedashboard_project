# Run Migration 061 - Add loan_officer_id to loan_audits

## ⚠️ Issue

You're seeing this error:
```
The column `loan_audits.loan_officer_id` does not exist in the current database.
```

OR

```
foreign key constraint "loan_audits_loan_officer_id_fkey" cannot be implemented
DETAIL: Key columns "loan_officer_id" and "id" are of incompatible types: text and uuid.
```

This migration adds the missing `loan_officer_id` column to the `loan_audits` table as UUID type (to match `people.id`). It also handles the case where the column might have been created incorrectly as TEXT type and converts it to UUID.

---

## Step 1: Run Migration 061

### Using Supabase SQL Editor:

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button

3. **Copy and Run Migration 061**
   - Open: `web-app/supabase/migrations/061_add_loan_officer_to_loan_audits.sql`
   - Copy **ALL** contents (Cmd+A / Ctrl+A, then Cmd+C / Ctrl+C)
   - Paste into SQL Editor
   - Click **"Run"** (or Cmd+Enter / Ctrl+Enter)

4. **Verify Success**
   - Should see: "Success. No rows returned"
   - Run this to verify the column was added:
   ```sql
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name = 'loan_audits' 
   AND column_name = 'loan_officer_id';
   ```
   - Should return 1 row with `loan_officer_id` and `uuid` type

---

## Step 2: Regenerate Prisma Client (if needed)

The Prisma schema already includes this field, but regenerate to ensure everything is in sync:

```bash
cd web-app
npx prisma generate
```

---

## Step 3: Restart Development Server

If your dev server is running:

1. **Stop the server** (Ctrl+C in the terminal)
2. **Restart it:**
   ```bash
   npm run dev
   ```

---

## ✅ Done!

After running the migration, try creating a loan audit again. The error should be resolved.

