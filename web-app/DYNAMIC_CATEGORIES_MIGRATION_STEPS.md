# Dynamic Service-Based Ticket Categories - Migration Steps

## 🎯 Overview

This migration converts ticket categories from fixed enum values to dynamic service-based categories. Each service (BSA Risk Assessment, MLO Training, etc.) becomes a selectable ticket category.

---

## ⚠️ IMPORTANT: Before You Start

1. **Backup your database** (recommended)
2. **Ensure you have admin access** to Supabase
3. **Have your development server stopped** (or be ready to restart it)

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
   - Open the file: `web-app/supabase/migrations/082_convert_ticket_category_to_service_based.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

5. **Paste and Run**
   - Paste into the SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### ✅ Expected Result

You should see:
- **"Success. No rows returned"** - This is correct! (Table alterations don't return rows)

**Note**: If you see any warnings about the enum type still being used, that's okay - the migration handles it.

---

## 🔍 Step 2: Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify table structure changes
SELECT 
  table_name,
  column_name,
  data_type,
  '✅ Column updated' as status
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name IN ('tickets', 'ticket_sla', 'ticket_assignment_rules')
  AND column_name = 'category'
ORDER BY table_name;
```

**Expected Result**: All three tables should show `category` with `data_type = 'text'`

```sql
-- Verify SLA settings table was renamed and updated
SELECT 
  table_name,
  column_name,
  data_type,
  '✅ Table renamed' as status
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'ticket_sla_service_settings'
  AND column_name = 'service_id'
ORDER BY table_name;
```

**Expected Result**: Should show `ticket_sla_service_settings` with `service_id` column (TEXT type)

```sql
-- Verify services were initialized
SELECT 
  COUNT(*) as total_services,
  COUNT(CASE WHEN service_id = 'BILLING' THEN 1 END) as billing_count
FROM ticket_sla_service_settings;
```

**Expected Result**: Should show ~31 services (30 services + 1 BILLING)

---

## 📋 Step 3: Regenerate Prisma Client

After the migration, regenerate the Prisma client so it recognizes the schema changes:

```bash
cd web-app
npx prisma generate
```

### ✅ Expected Output

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

**Note**: You may see warnings about the `TicketCategory` enum - that's expected since we're moving away from enums.

---

## 📋 Step 4: Restart Development Server

1. **Stop your development server** (if running)
   - Press `Ctrl+C` in the terminal where it's running

2. **Start the server again**
   ```bash
   cd web-app
   npm run dev
   ```

3. **Wait for it to start**
   - You should see: `✓ Ready on http://localhost:3000`

---

## 🧪 Step 5: Test the Changes

### Test 1: Create a New Ticket with Service Order

1. **Navigate to Support Center**
   - Go to: `/support-center` (or wherever your support center is)

2. **Click "Create New Ticket"** (or similar button)

3. **Select a Client**
   - Choose any client that has service orders

4. **Select Ticket Type**
   - Choose **"Service Order"** (not Billing)

5. **Select a Service Order**
   - Pick any service order from the list
   - The category should be automatically set based on the service

6. **Fill in ticket details** and submit

7. **Verify**
   - The ticket should be created successfully
   - The category should show the service name (e.g., "BSA Risk Assessment") not the service ID

### Test 2: Create a Billing Ticket

1. **Click "Create New Ticket"** again

2. **Select Ticket Type**
   - Choose **"Billing"** (standalone category)

3. **Fill in ticket details**
   - Notice: No service order selection is required

4. **Submit the ticket**

5. **Verify**
   - Ticket should be created with category "Billing"
   - No service order should be attached

### Test 3: View SLA Settings

1. **Navigate to Settings**
   - Go to: `/settings` (or wherever your settings page is)

2. **Click on "SLA Settings" tab**
   - (Only visible to Super Admins and Admins)

3. **Verify**
   - You should see all services listed (30+ services)
   - Each should show "First Response Target" and "Resolution Target" fields
   - All should default to 48 hours (2880 minutes)
   - BILLING should also be listed

4. **Test Editing**
   - Change a service's SLA target
   - Click "Save"
   - Verify it saves successfully

### Test 4: View Existing Tickets

1. **Go to Support Center**
   - View the ticket list

2. **Verify**
   - Existing tickets should show service names (not IDs)
   - Categories should display correctly
   - Filtering by category should still work

### Test 5: Assignment Queue

1. **Go to Assignment Queue tab**
   - (If you have tickets with status `PENDING_ASSIGNMENT`)

2. **Assign a Client** to a ticket

3. **Assign a Service Order** to the ticket

4. **Verify**
   - The ticket should move from `PENDING_ASSIGNMENT` to `NEW`
   - The category should be set to the service ID
   - The ticket should display the service name correctly

---

## 🔧 Step 6: Verify Data Migration

Check that existing tickets were migrated correctly:

```sql
-- Check category distribution
SELECT 
  category,
  COUNT(*) as ticket_count
FROM tickets
GROUP BY category
ORDER BY ticket_count DESC;
```

**Expected**: You should see service IDs (like `'bsa-risk'`, `'mlo-training'`) and possibly `'BILLING'` or old enum values that need manual review.

```sql
-- Check for any tickets with old enum values (if any)
SELECT 
  id,
  subject,
  category,
  '⚠️ Needs review' as status
FROM tickets
WHERE category IN ('LICENSING', 'COMPLIANCE', 'HELPDESK', 'BILLING', 'OTHER')
LIMIT 10;
```

**Note**: The migration should have converted most of these, but check if any need manual attention.

---

## 🐛 Troubleshooting

### Issue: "relation ticket_sla_category_settings does not exist"

**Solution**: The migration should have renamed it. Check if `ticket_sla_service_settings` exists:
```sql
SELECT * FROM ticket_sla_service_settings LIMIT 1;
```

If it doesn't exist, the migration may have failed. Re-run the migration.

### Issue: "column category is of type TicketCategory but expression is of type text"

**Solution**: The migration should have converted the column type. Check:
```sql
SELECT data_type 
FROM information_schema.columns 
WHERE table_name = 'tickets' AND column_name = 'category';
```

If it still shows `USER-DEFINED`, the migration didn't complete. Re-run it.

### Issue: SLA Settings page shows empty

**Solution**: 
1. Check if services were initialized:
   ```sql
   SELECT COUNT(*) FROM ticket_sla_service_settings;
   ```
2. If count is 0, manually run Step 3 of the migration (the INSERT statements)

### Issue: Tickets show service IDs instead of names

**Solution**: 
1. Verify `getServiceName()` is being used in components
2. Check browser console for errors
3. Ensure `allServicesList` is properly imported

### Issue: Can't create tickets - "Invalid category" error

**Solution**:
1. Verify the service ID exists in `allServicesList`
2. Check that `isValidServiceId()` is working correctly
3. For BILLING tickets, ensure you selected "Billing" ticket type

---

## ✅ Success Checklist

- [ ] Migration ran successfully (no errors)
- [ ] All tables have `category` as TEXT type
- [ ] `ticket_sla_service_settings` table exists with `service_id` column
- [ ] ~31 services initialized in SLA settings
- [ ] Prisma client regenerated
- [ ] Development server restarted
- [ ] Can create tickets with service orders
- [ ] Can create Billing tickets (no service order)
- [ ] SLA Settings page shows all services
- [ ] Existing tickets display service names correctly
- [ ] Assignment queue works correctly

---

## 📝 Next Steps (Optional)

1. **Review and update assignment rules** if you have any custom rules based on categories
2. **Update any custom reports** that group by category
3. **Train team members** on the new ticket creation flow
4. **Monitor ticket creation** for the first few days to catch any issues

---

## 🎉 You're Done!

The dynamic service-based ticket categories system is now fully operational. Each service can be a ticket category, and BILLING is available as a standalone option.



