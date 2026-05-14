# Fix Project Creation Error - Add Task Nesting Columns

## Problem
You're seeing this error when creating a project:
```
The column `ProjectTask.parentTaskId` does not exist in the current database.
```

This is because the database is missing the `parentTaskId`, `order`, and `phase` columns that were added to support task nesting.

## Solution: Run Database Migration

### Step 1: Run Migration in Supabase SQL Editor

1. **Go to Supabase Dashboard**
   - Navigate to: https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button (top right)

3. **Copy Migration SQL**
   - Open the file: `web-app/supabase/migrations/055_add_task_nesting.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

4. **Paste and Run**
   - Paste into the SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### ✅ Expected Result

You should see:
- **"Success. No rows returned"** - This is correct! (Table alteration doesn't return rows)

### 🔍 Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify parentTaskId column exists
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'ProjectTask'
  AND column_name IN ('parentTaskId', 'order', 'phase')
ORDER BY column_name;
```

**Expected Result**: Should show all 3 columns:
- `parentTaskId` (TEXT, nullable)
- `order` (INTEGER, not null)
- `phase` (TEXT, nullable)

---

## Step 2: Regenerate Prisma Client

After the migration, regenerate the Prisma client:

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

## Step 3: Restart Development Server

1. **Stop your server** (Ctrl+C in the terminal)
2. **Restart it:**
   ```bash
   cd web-app
   npm run dev
   ```

---

## Step 4: Test Project Creation

1. Try creating a new project again
2. The error should be gone! ✅

---

## Troubleshooting

**"Column already exists" errors:**
- The migration uses `ADD COLUMN IF NOT EXISTS`, so this is safe to ignore
- Continue to Step 2 (regenerate Prisma client)

**Still seeing the error after migration:**
- Make sure you regenerated Prisma client (`npx prisma generate`)
- Make sure you restarted the dev server
- Verify the column exists using the verification query above

**Other errors:**
- Check the Supabase SQL Editor for any error messages
- The migration should complete successfully if the table structure is correct




