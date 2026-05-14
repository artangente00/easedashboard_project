# Guide: Running the Leads Migration

## Summary

This migration creates the complete leads management system in your SQL database.

## What Gets Created

### Tables:
1. **Lead** - Main leads table with all lead information
2. **LeadNote** - Notes attached to leads (internal/external)
3. **LeadActivity** - Activity log tracking all lead interactions
4. **LeadAttachment** - File attachments for leads

### Enums:
- LeadStatus (LEAD_RECEIVED, CONTACTED, IN_PROGRESS, etc.)
- LeadPriority (LOW, MEDIUM, HIGH, HOT)
- RelationshipType (PROSPECT, REFERRAL_PARTNER, etc.)
- LeadSource (REFERRAL, WEBSITE_INQUIRY, etc.)
- AnnualLoanVolumeRange (UNDER_50M, FIFTY_TO_100M, etc.)
- ActivityType (NOTE, CALL, EMAIL, etc.)

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** (or Database → SQL Editor)

### Step 2: Open the Migration File

The migration file is at:
```
web-app/supabase/migrations/019_add_leads_tables.sql
```

### Step 3: Copy and Run

1. Open the migration file
2. Select **ALL** contents (Cmd+A / Ctrl+A)
3. Copy it (Cmd+C / Ctrl+C)
4. Paste into Supabase SQL Editor
5. Click **"Run"** (or Cmd+Enter / Ctrl+Enter)

### Step 4: Verify Success

You should see:
- ✅ **"Success. No rows returned"** or **"Success"**

### Step 5: Verify Tables Were Created

Run this verification query:

```sql
-- Verify all lead tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('Lead', 'LeadNote', 'LeadActivity', 'LeadAttachment')
ORDER BY table_name;
```

You should see all 4 tables listed.

### Step 6: Verify Enums

```sql
-- Check enums were created
SELECT typname 
FROM pg_type 
WHERE typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  AND typtype = 'e'
  AND typname IN ('LeadStatus', 'LeadPriority', 'RelationshipType', 'LeadSource', 'AnnualLoanVolumeRange', 'ActivityType')
ORDER BY typname;
```

### Step 7: Test the Application

1. **Restart your dev server** (if running):
   ```bash
   cd web-app
   # Stop with Ctrl+C if needed, then:
   npm run dev
   ```

2. **Test the Leads section**:
   - Go to `/leads` page
   - Try adding a new lead
   - Verify it saves and appears in the list
   - Check dashboard metrics update

## Current Status

✅ **Prisma Schema** - Already defined  
✅ **API Endpoints** - Already created (`/api/leads`)  
✅ **Frontend Components** - Already built  
✅ **SQL Migration** - **NOW READY** (`019_add_leads_tables.sql`)

## After Migration

Once the migration runs successfully:
- Leads will be fully backed up to SQL
- All lead operations (create, update, delete) will persist
- Activity tracking will work
- Notes and attachments will be stored in database

## Troubleshooting

### Error: "type already exists"
- **Solution**: This is fine! The enums might already exist. The migration uses `IF NOT EXISTS` checks.

### Error: "relation already exists"
- **Solution**: Tables might already exist. The migration uses `IF NOT EXISTS`, so it's safe to run again.

### Error: "permission denied"
- **Solution**: Make sure you're logged in as the project owner or have proper permissions.

## Need Help?

If you encounter any errors, copy the full error message and let me know!





