# Guide: Running the Licensing Migration

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Log in to your account
3. Select your project
4. In the left sidebar, click on **"SQL Editor"** (or navigate to: Database → SQL Editor)

### Step 2: Open the Migration File

The migration file is located at:
```
web-app/supabase/migrations/017_add_company_licenses.sql
```

You can:
- **Option A**: Open it in your code editor and copy the entire contents
- **Option B**: Use the file path above to locate it

### Step 3: Copy the SQL

1. Open `web-app/supabase/migrations/017_add_company_licenses.sql`
2. Select **ALL** the contents (Ctrl+A / Cmd+A)
3. Copy it (Ctrl+C / Cmd+C)

### Step 4: Paste and Run in Supabase

1. In the Supabase SQL Editor:
   - Click **"New query"** if needed
   - Paste the SQL (Ctrl+V / Cmd+V) into the editor
   
2. Review the SQL (optional but recommended):
   - Check that you see:
     - CREATE TABLE statements for `company_licenses`, `registered_agents`, and `client_licensing_settings`
     - Foreign key constraints
     - Indexes
     - Triggers
   
3. Click **"Run"** button (or press Ctrl+Enter / Cmd+Enter)

### Step 5: Verify Success

You should see:
- ✅ **"Success. No rows returned"** or **"Success"** message
- No error messages

If you see errors, note them and we can troubleshoot.

### Step 6: Verify Tables Were Created

Run this verification query in the SQL Editor:

```sql
-- Verify all three tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('company_licenses', 'registered_agents', 'client_licensing_settings')
ORDER BY table_name;
```

You should see all three tables listed.

### Step 7: Verify Indexes Were Created

Run this query:

```sql
-- Verify indexes
SELECT 
  tablename,
  indexname,
  '✅ Index exists' as status
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND tablename IN ('company_licenses', 'registered_agents', 'client_licensing_settings')
ORDER BY tablename, indexname;
```

You should see indexes for each table.

### Step 8: Test the Application

Once the migration is successful:

1. **Restart your dev server** (if it's running):
   ```bash
   # Stop with Ctrl+C, then:
   cd web-app
   npm run dev
   ```

2. **Test the Licensing section**:
   - Go to a client profile
   - Click on the "Licensing" tab
   - Try adding a new company license
   - Verify it saves and persists after refresh
   - Check the Activity Feed for license activities

## Troubleshooting

### Error: "relation already exists"
- **Solution**: This is fine! It means the tables already exist. The migration uses `IF NOT EXISTS` so it's safe to run again.

### Error: "function already exists"
- **Solution**: This is fine! The trigger function will be replaced. Safe to continue.

### Error: "permission denied"
- **Solution**: Make sure you're logged in as the project owner or have the right permissions.

### Error: "constraint already exists"
- **Solution**: This is fine! The migration checks for existing constraints before creating them.

## What This Migration Creates

1. **`company_licenses`** table - Stores active company licenses
2. **`registered_agents`** table - Stores registered agent information  
3. **`client_licensing_settings`** table - Stores global licensing settings

All tables include:
- Proper foreign keys to `clients` table
- Indexes for performance
- Auto-update triggers for `updated_at` fields
- Cascade delete (if a client is deleted, their licenses are too)

## Need Help?

If you encounter any errors, copy the full error message and let me know. I can help troubleshoot!





