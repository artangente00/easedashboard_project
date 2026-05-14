# Queue to Category Migration - Step-by-Step Guide

## ✅ What's Been Completed

All code changes have been implemented:
- ✅ Prisma schema updated (`enum TicketQueue` → `enum TicketCategory`)
- ✅ TypeScript types updated (`TicketQueue` → `TicketCategory`)
- ✅ All UI components updated (labels show "Category" instead of "Queue")
- ✅ API routes support both `queue` and `category` (backward compatible)
- ✅ Service order integration added to ticket creation modal
- ✅ All services, repositories, and workflows updated

## 📋 Next Steps - Manual Actions Required

### Step 1: Run Database Migration

You need to execute the SQL migration in your Supabase database:

#### Option A: Via Supabase Dashboard (Recommended)
1. Go to your Supabase project: https://supabase.com/dashboard
2. Select your project
3. Navigate to **SQL Editor** in the left sidebar
4. Click **"New Query"**
5. Copy the entire contents of this file:
   ```
   web-app/supabase/migrations/080_rename_queue_to_category.sql
   ```
6. Paste it into the SQL Editor
7. Click **"Run"** button (or press Cmd/Ctrl + Enter)
8. Wait for confirmation that the migration completed successfully

#### Option B: Via Supabase CLI (if you have it configured)
```bash
cd web-app
supabase migration up
```

### Step 2: Generate Prisma Client

After the migration completes, regenerate Prisma Client:

```bash
cd web-app
npx prisma generate
```

This command will:
- Read the updated Prisma schema
- Generate TypeScript types for the new `TicketCategory` enum
- Update all Prisma client methods to use `category` instead of `queue`

**Expected output:**
```
✔ Generated Prisma Client (6.x.x) to ./node_modules/.prisma/client in XXXms
```

### Step 3: Verify Everything Works

#### Test 1: Check the Application
1. Start your development server (if not running):
   ```bash
   npm run dev
   ```
2. Navigate to the ticket creation modal
3. Verify you see:
   - "Category" label (instead of "Queue")
   - Service order selection section
   - Category dropdown

#### Test 2: Create a Test Ticket
1. Go to Client Profile → Support
2. Click "Create Support Request"
3. Select a client
4. Choose a service order (optional)
5. Select a category
6. Fill in subject/description
7. Click "Create Ticket"
8. Verify the ticket is created successfully

#### Test 3: View Existing Tickets
1. Check the Support Dashboard
2. Verify tickets display "Category" column correctly
3. Verify existing tickets still show their categories

## 🔍 Verification Checklist

After completing the steps above, verify:

- [ ] Migration SQL executed successfully in Supabase
- [ ] `npx prisma generate` completed without errors
- [ ] Application starts without TypeScript errors
- [ ] Ticket creation modal shows "Category" instead of "Queue"
- [ ] Service order selection appears in ticket modal
- [ ] Existing tickets still display correctly
- [ ] New tickets can be created successfully
- [ ] Category filtering works in support dashboard

## 🐛 Troubleshooting

### Error: "Enum type 'TicketQueue' does not exist"
- **Cause**: Migration hasn't been run yet
- **Solution**: Complete Step 1 (Run Database Migration)

### Error: "Property 'queue' does not exist on type 'Ticket'"
- **Cause**: Prisma Client not regenerated
- **Solution**: Run `npx prisma generate` (Step 2)

### Error: "Column 'queue' does not exist"
- **Cause**: Migration partially completed or failed
- **Solution**: 
  1. Check Supabase logs for migration errors
  2. Verify all migration steps completed successfully
  3. Re-run migration if needed

### Application won't start / TypeScript errors
- **Cause**: Prisma Client out of sync with schema
- **Solution**: 
  ```bash
  cd web-app
  rm -rf node_modules/.prisma
  npx prisma generate
  npm run dev
  ```

## 📝 Migration Details

### What Changes in the Database:
- Enum `TicketQueue` → `TicketCategory` (same values: LICENSING, COMPLIANCE, HELPDESK, BILLING, OTHER)
- Column `tickets.queue` → `tickets.category`
- Column `ticket_sla.queue` → `ticket_sla.category`
- Column `ticket_assignment_rules.queue` → `ticket_assignment_rules.category`
- Index `idx_tickets_queue` → `idx_tickets_category`

### What Stays the Same:
- All existing ticket data (values remain the same, just column names change)
- API accepts both `queue` and `category` parameters (backward compatible)
- `assign_to_queue` field name in `ticket_assignment_rules` (internal field, kept for now)

## ✅ Success Criteria

You'll know everything is working when:
1. ✅ Migration completes without errors
2. ✅ Prisma generates successfully
3. ✅ Application starts and runs
4. ✅ "Category" appears everywhere instead of "Queue"
5. ✅ Service orders can be linked to tickets
6. ✅ Existing and new tickets work correctly

## 🚀 Ready to Deploy

Once all steps are complete and verified:
- The changes are backward compatible
- No data loss will occur
- Existing tickets continue to work
- New tickets use the updated schema

**Next:** Deploy to production following your standard deployment process!



