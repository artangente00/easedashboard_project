# Guide: Running the Client Compliance Alerts Migration

## Summary

This migration creates the complete Client Compliance Alerts system in your SQL database.

## What Gets Created

### Tables:
1. **AlertTemplate** - Reusable email templates for alerts
2. **Alert** - Sent or scheduled compliance alerts
3. **AlertRecipient** - Recipients for each alert with delivery tracking

### Enums (3 total):
- AlertType (STATE_BASED, LICENSE_TYPE_BASED, GENERAL)
- AlertStatus (DRAFT, SCHEDULED, SENDING, SENT, FAILED, CANCELLED)
- DeliveryStatus (PENDING, SENT, FAILED, BOUNCED, OPENED, CLICKED)

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** (or Database → SQL Editor)

### Step 2: Open the Migration File

The migration file is at:
```
web-app/supabase/migrations/021_add_compliance_alerts_tables.sql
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
-- Verify all alert tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('AlertTemplate', 'Alert', 'AlertRecipient')
ORDER BY table_name;
```

You should see all 3 tables listed.

### Step 6: Test the Application

1. **Restart your dev server** (if running):
   ```bash
   cd web-app
   # Stop with Ctrl+C if needed, then:
   npm run dev
   ```

2. **Test the Alerts section**:
   - Go to `/client-compliance-alerts` page
   - Check the "Alert History" tab
   - Try creating a new alert
   - Verify everything persists after refresh

## Current Status

✅ **Prisma Schema** - Already defined  
✅ **API Endpoints** - Already created (`/api/client-compliance-alerts`)  
✅ **Frontend Components** - Already built  
✅ **SQL Migration** - **NOW READY** (`021_add_compliance_alerts_tables.sql`)

## Important Notes

- Alerts use **cuid()** for IDs (TEXT in SQL), not UUID
- Column names use **camelCase** (quoted) to match Prisma schema
- All relationships are properly set up with CASCADE deletes
- Triggers automatically update `updatedAt` fields
- JSONB is used for `filters` field to store flexible filter configurations

## Troubleshooting

### Error: "type already exists"
- **Solution**: This is fine! The enums might already exist. The migration uses safe creation.

### Error: "relation already exists"
- **Solution**: Tables might already exist. The migration uses `IF NOT EXISTS`, so it's safe to run again.

### Error: "permission denied"
- **Solution**: Make sure you're logged in as the project owner or have proper permissions.

## After Migration

Once the migration runs successfully:
- Alerts will be fully backed up to SQL
- All alert operations (create, send, schedule) will persist
- Alert history will be stored in database
- Templates will be stored in database

## Need Help?

If you encounter any errors, copy the full error message and let me know!





