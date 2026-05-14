# Loan Audit Automation Setup Guide

## Step 1: Run Database Migration

The migration adds configuration fields to the `clients` table and creates the `closed_loans` table.

### Using Supabase SQL Editor (Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button (top right)

3. **Copy Migration SQL**
   - Open the file: `web-app/supabase/migrations/060_add_loan_audit_automation.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

4. **Paste and Run**
   - Paste into the SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### ✅ Expected Result

You should see:
- **"Success. No rows returned"** - This is correct! (Table/column creation doesn't return rows)

### 🔍 Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify configuration columns exist
SELECT 
  column_name,
  data_type,
  '✅ Column exists' as status
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'clients'
  AND column_name IN (
    'loan_audit_selection_method',
    'loan_audit_fixed_count',
    'loan_audit_percentage',
    'loan_audit_auto_create_cycles'
  )
ORDER BY column_name;

-- Verify closed_loans table exists
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'closed_loans';
```

**Expected Result**: Should show all 4 columns and the `closed_loans` table ✅

---

## Step 2: Regenerate Prisma Client

After the migration, regenerate the Prisma client so it includes the new fields:

```bash
cd web-app
npx prisma generate
```

### ✅ Expected Output

You should see:
```
✔ Generated Prisma Client (v6.9.0) to ./node_modules/@prisma/client
```

---

## Step 3: Restart Development Server

If your dev server is running:

1. **Stop the server** (Ctrl+C in the terminal)
2. **Restart it:**
   ```bash
   npm run dev
   ```

This ensures the new Prisma Client is loaded.

---

## Step 4: Configure a Client

1. **Navigate to a Client**
   - Go to any client in the system
   - Click on "Loan Audits" service
   - Go to the "Configuration" tab

2. **Set Up Automation**
   - Select method: **Fixed Count** or **Percentage**
   - Enter the count or percentage
   - Enable "Automatically create quarterly cycles"
   - Click "Save Configuration"

3. **Import Closed Loans** (Optional)
   - Go to "Create Loan Audit" modal
   - Click "Import Closed Loans" tab
   - Paste CSV with closed loans data
   - Click "Import Closed Loans"

---

## Step 5: Create Cycles (If Needed)

Cycles are automatically created at the start of each quarter if auto-create is enabled. For immediate testing or mid-quarter setup:

### Option A: Via Create Loan Audit Modal
- Open "Create Loan Audit" modal
- If no cycles exist, you'll need to create one manually first

### Option B: Create Cycle via API
You can create a cycle programmatically or add a UI button to create cycles on-demand.

---

## Troubleshooting

### Error: "Column does not exist"
- **Solution**: The migration hasn't been run. Follow Step 1 above.

### Error: "Table does not exist"
- **Solution**: Run the migration (Step 1). The `closed_loans` table will be created.

### No cycles available in dropdown
- **Solution**: 
  1. Ensure the client has the loan-audits service enabled
  2. Create a cycle manually or wait for automatic creation
  3. Cycles are created for the current quarter automatically if auto-create is enabled

### Configuration not saving
- **Solution**: 
  1. Verify migration ran successfully (Step 1)
  2. Regenerate Prisma client (Step 2)
  3. Restart dev server (Step 3)
  4. Check browser console for errors

---

## Next Steps

Once setup is complete:
- Configure clients with their selection method
- Import closed loans for each client
- Cycles will auto-create at quarter start (or manually trigger)
- Loans will auto-select based on configuration



