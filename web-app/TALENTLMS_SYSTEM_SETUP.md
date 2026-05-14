# TalentLMS System-Level Configuration - Setup Guide

## Overview

This guide walks you through setting up the new system-level TalentLMS integration. The system now uses environment variables for TalentLMS credentials, and each client can be assigned a specific branch for data filtering.

---

## Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to: **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button (top right)

3. **Copy and Run Migration 064**
   - Open the file: `web-app/supabase/migrations/064_add_client_talentlms_branch.sql`
   - Copy **ALL** contents (Cmd+A / Ctrl+A, then Cmd+C / Ctrl+C)
   - Paste into SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** (or press Cmd+Enter / Ctrl+Enter)

### ✅ Expected Result

You should see: **"Success. No rows returned"** (this is normal for table alterations).

### 🔍 Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify talentlms_branch_id column exists
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'clients'
  AND column_name = 'talentlms_branch_id';
```

**Expected Result**: Should show:
- `column_name`: `talentlms_branch_id`
- `data_type`: `text`
- `is_nullable`: `YES`

Also verify the index exists:

```sql
-- Verify index exists
SELECT 
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'clients' 
  AND indexname = 'idx_clients_talentlms_branch';
```

---

## Step 2: Set Environment Variables

### For Local Development (.env.local)

1. **Open or create `.env.local` file** in the `web-app` directory

2. **Add TalentLMS credentials**:
   ```env
   TALENTLMS_DOMAIN=yourcompany.talentlms.com
   TALENTLMS_API_KEY=your_api_key_here
   ```

   **Important Notes**:
   - Replace `yourcompany.talentlms.com` with your actual TalentLMS domain (without `https://`)
   - Replace `your_api_key_here` with your actual TalentLMS API key
   - You can find your API key in TalentLMS: **Account & Settings → Integrations → API**

3. **Save the file**

### For Production/Deployment

Set these environment variables in your deployment platform:

**Vercel**:
1. Go to your project settings
2. Navigate to **Environment Variables**
3. Add:
   - `TALENTLMS_DOMAIN` = `yourcompany.talentlms.com`
   - `TALENTLMS_API_KEY` = `your_api_key_here`

**Other Platforms**:
- Set `TALENTLMS_DOMAIN` and `TALENTLMS_API_KEY` in your platform's environment variable settings

---

## Step 3: Regenerate Prisma Client

The Prisma client has already been regenerated, but if you need to do it again:

```bash
cd web-app
npx prisma generate
```

### ✅ Expected Output

```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

---

## Step 4: Restart Development Server

If your development server is running, restart it to pick up the new environment variables:

```bash
# Stop your server (Ctrl+C if needed)
cd web-app
npm run dev
```

---

## Step 5: Assign Branches to Clients (Admin Only)

### For Each Client:

1. **Navigate to Client Settings**
   - Go to: `/clients/[client-id]`
   - Click on the **"Settings"** tab (located in the second row of tabs, after "Credentials & Access")

2. **Find TalentLMS Branch Assignment Section**
   - Scroll down to the **"TalentLMS Branch Assignment"** section
   - This section is only visible to admin users

3. **Load Available Branches**
   - Click the **"Load Branches"** button
   - This will fetch all branches from your TalentLMS account

4. **Select a Branch**
   - Choose the appropriate branch from the dropdown
   - Or leave it as "No branch (sync all data)" if you want to sync all data

5. **Save Changes**
   - Click **"Save Changes"** at the bottom of the form
   - The branch assignment will be saved to the client record

### 🔍 Verify Branch Assignment

You can verify the branch was saved by checking the database:

```sql
SELECT 
  id,
  name,
  talentlms_branch_id
FROM clients
WHERE talentlms_branch_id IS NOT NULL;
```

---

## Step 6: Test the Integration

### Test 1: View Training Data (Client View)

1. **Navigate to a Client's LMS Training Service**
   - Go to: `/clients/[client-id]/services/lms-training`
   - The page should automatically load training data

2. **Verify Data Loading**
   - You should see:
     - Training records table
     - Metrics (Total Users, Total Courses, Completion Rate, etc.)
     - Last sync timestamp

3. **Test Manual Sync**
   - Click **"Sync Now"** button
   - Wait for sync to complete
   - Verify data updates

### Test 2: Branch Filtering

1. **Assign a Branch to a Test Client**
   - Follow Step 5 above to assign a branch

2. **Verify Branch Filtering**
   - Navigate to the client's LMS Training page
   - Click **"Sync Now"**
   - Verify that only users/courses from the assigned branch appear

3. **Compare with Another Client**
   - Assign a different branch to another client
   - Verify each client only sees their branch's data

### Test 3: Admin Branch Selection

1. **As an Admin User**
   - Go to Client Settings
   - Verify you can see the TalentLMS Branch Assignment section
   - Test loading branches
   - Test saving branch assignment

### Test 4: Background Sync (Optional)

If you have a cron job set up:

1. **Trigger Background Sync**
   - Call: `GET /api/cron/sync-talentlms`
   - Or wait for scheduled sync

2. **Verify Sync Logs**
   - Check `lms_training_sync_log` table:
   ```sql
   SELECT 
     client_id,
     sync_status,
     users_synced,
     courses_synced,
     started_at,
     completed_at
   FROM lms_training_sync_log
   ORDER BY started_at DESC
   LIMIT 10;
   ```

---

## Step 7: Troubleshooting

### Issue: "TalentLMS not configured at system level"

**Solution**: 
- Check that `TALENTLMS_DOMAIN` and `TALENTLMS_API_KEY` are set in your environment variables
- Restart your development server after adding environment variables
- For production, ensure environment variables are set in your deployment platform

### Issue: "No branches found in TalentLMS"

**Possible Causes**:
- Your TalentLMS account doesn't have branches configured
- API key doesn't have permission to read branches
- Domain is incorrect

**Solution**:
- Verify your API key has the correct permissions
- Check that branches exist in your TalentLMS account
- You can still use the system without branches (it will sync all data)

### Issue: Client sees wrong data

**Solution**:
- Verify the client's `talentlms_branch_id` is set correctly in the database
- Check that the branch ID matches a branch in TalentLMS
- Try clicking "Sync Now" to refresh data

### Issue: Admin can't see branch assignment section

**Solution**:
- Verify the user has `admin` or `super_admin` role, or `is_ease_team` is true
- Check user role in the database:
  ```sql
  SELECT id, email, role, is_ease_team
  FROM users
  WHERE email = 'your-email@example.com';
  ```

---

## Migration from Old System (If Applicable)

If you had clients with TalentLMS credentials stored in `client_credentials` table:

### Option 1: Manual Migration

1. **Get existing branch IDs**:
   ```sql
   SELECT 
     client_id,
     talentlms_branch_id
   FROM client_credentials
   WHERE service = 'TalentLMS'
     AND talentlms_branch_id IS NOT NULL;
   ```

2. **Update clients table**:
   ```sql
   UPDATE clients
   SET talentlms_branch_id = cc.talentlms_branch_id
   FROM client_credentials cc
   WHERE clients.id = cc.client_id
     AND cc.service = 'TalentLMS'
     AND cc.talentlms_branch_id IS NOT NULL;
   ```

3. **Verify migration**:
   ```sql
   SELECT 
     c.id,
     c.name,
     c.talentlms_branch_id
   FROM clients c
   WHERE c.talentlms_branch_id IS NOT NULL;
   ```

### Option 2: Clean Up Old Credentials (Optional)

After migration, you can optionally remove old TalentLMS credentials:

```sql
-- WARNING: Only run this after verifying migration worked!
-- DELETE FROM client_credentials
-- WHERE service = 'TalentLMS';
```

**Note**: Keep the old credentials until you've verified the new system works correctly.

---

## Summary Checklist

- [ ] Migration 064 run successfully
- [ ] Environment variables set (`TALENTLMS_DOMAIN`, `TALENTLMS_API_KEY`)
- [ ] Prisma client regenerated
- [ ] Development server restarted
- [ ] Tested viewing training data for a client
- [ ] Assigned branches to clients (admin)
- [ ] Verified branch filtering works
- [ ] Tested manual sync
- [ ] (Optional) Tested background sync

---

## Next Steps After Setup

1. **Assign branches to all clients** that need TalentLMS integration
2. **Set up background sync cron job** (if not already configured)
3. **Train admin users** on how to assign branches
4. **Monitor sync logs** to ensure data is syncing correctly

---

## Support

If you encounter any issues:
1. Check the troubleshooting section above
2. Review the browser console for errors
3. Check server logs for API errors
4. Verify environment variables are set correctly

