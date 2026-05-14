# Client Onboarding Setup Guide

## Step 1: Run Database Migration

Run the migration file to add the new tables and fields:

```bash
# Option 1: Via Supabase Dashboard
# Go to: https://app.supabase.com/project/[your-project]/sql
# Copy and paste the contents of: supabase/migrations/039_add_client_onboarding_and_branches_teams.sql
# Execute the SQL

# Option 2: Via Supabase CLI (if you have it set up)
supabase migration up
```

**Important:** Make sure the migration runs successfully. Check for any errors related to:
- Enum type creation
- Column additions
- Table creation
- Foreign key constraints

## Step 2: Generate Prisma Client

After the migration, regenerate your Prisma client to include the new models:

```bash
cd web-app
npx prisma generate
```

This will update your Prisma client with:
- New `ClientStatus` enum
- Updated `clients` model with onboarding fields
- New `client_branches` and `client_teams` models

## Step 3: Verify API Endpoints

The following API endpoints should already exist. Verify they're working:

- ✅ `GET /api/clients/[id]/documents` - For document uploads
- ✅ `GET /api/clients/[id]/licenses` - For licensing data
- ✅ `GET /api/clients/[id]/branding` - For branding data
- ✅ `GET /api/clients/[id]/people` - For people data
- ✅ `GET /api/clients/[id]/contacts` - For contacts data

**New endpoints created:**
- ✅ `POST /api/clients/onboarding` - Create new client
- ✅ `GET /api/clients/[id]/onboarding` - Get onboarding data
- ✅ `PUT /api/clients/[id]/onboarding` - Update step data
- ✅ `POST /api/clients/[id]/onboarding/complete` - Complete onboarding

## Step 4: Test the Onboarding Flow

1. **Start your development server:**
   ```bash
   npm run dev
   ```

2. **Test creating a new client:**
   - Click "Add New Client" button in the sidebar
   - The onboarding wizard should open
   - Go through each step and verify:
     - Data saves correctly
     - Progress bar updates
     - You can navigate back/forward
     - "Save & Exit" works

3. **Test resuming onboarding:**
   - Create a client but don't complete it
   - Close the wizard
   - Go to the client profile page
   - Click "Continue Onboarding"
   - Verify data is pre-populated

4. **Test completion:**
   - Complete all required fields
   - Go to Review step
   - Click "Complete Onboarding & Activate Client"
   - Verify client status changes to "Active"

## Step 5: Fix Any Issues

Common issues and fixes:

### Issue: Migration fails on enum type
**Fix:** The enum might already exist. Modify the migration to check first:
```sql
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'client_status') THEN
    CREATE TYPE client_status AS ENUM ('Onboarding', 'Active', 'Inactive');
  END IF;
END $$;
```

### Issue: Prisma schema errors
**Fix:** Run `npx prisma format` to format the schema, then `npx prisma generate`

### Issue: API returns 404
**Fix:** Check that the route files are in the correct location:
- `web-app/app/api/clients/onboarding/route.ts`
- `web-app/app/api/clients/[id]/onboarding/route.ts`
- `web-app/app/api/clients/[id]/onboarding/complete/route.ts`

### Issue: Documents not uploading
**Fix:** Verify the documents API endpoint supports POST and file uploads. Check:
- `web-app/app/api/clients/[id]/documents/route.ts` should have a POST handler
- Supabase storage bucket `client-documents` exists

### Issue: People/Contacts not loading
**Fix:** Verify the API endpoints return data in the expected format. The onboarding wizard expects:
- `people` array with `fullName`, `email`, `phone`, `role`
- `contacts` array with `name`, `email`, `phone`, `roles` (array)

## Step 6: Update Existing Clients (Optional)

If you have existing clients, you may want to set their status:

```sql
-- Set all existing active clients to 'Active' status
UPDATE clients 
SET status = 'Active' 
WHERE is_active = true AND status IS NULL;

-- Set all inactive clients to 'Inactive' status
UPDATE clients 
SET status = 'Inactive' 
WHERE is_active = false AND status IS NULL;
```

## Step 7: Customize (Optional)

### Adjust Required Documents
Edit `web-app/components/onboarding/steps/OnboardingStepDocuments.tsx`:
- Modify the `REQUIRED_DOCUMENTS` array
- Update the document type enum in the migration if needed

### Adjust Completion Criteria
Edit `web-app/app/api/clients/[id]/onboarding/route.ts`:
- Modify the `calculateOnboardingCompletion` function
- Change step weights or requirements

### Customize Step Order
Edit `web-app/components/onboarding/NewClientOnboardingWizard.tsx`:
- Reorder the `STEPS` array
- Adjust step validation logic

## Step 8: Production Deployment

Before deploying to production:

1. **Run migration in production database**
2. **Test thoroughly in staging first**
3. **Backup database before migration**
4. **Monitor for errors after deployment**
5. **Update any existing clients' status fields**

## Troubleshooting

### Check Browser Console
- Look for API errors
- Check network requests
- Verify data is being sent correctly

### Check Server Logs
- Look for Prisma errors
- Check for missing fields
- Verify database connections

### Verify Database State
```sql
-- Check if status column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'clients' AND column_name = 'status';

-- Check if branches table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'client_branches';

-- Check if teams table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'client_teams';
```

## Support

If you encounter issues:
1. Check the browser console for errors
2. Check server logs for API errors
3. Verify database migration ran successfully
4. Ensure Prisma client is regenerated
5. Test API endpoints directly (e.g., with Postman or curl)





