# Consumer Complaint Program Review - Setup Guide

## Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** in the left sidebar
4. Click **"New Query"** button (top right)
5. Open the file: `web-app/supabase/migrations/033_add_complaint_audit_tables.sql`
6. Copy **ALL** the SQL content (Cmd+A / Ctrl+A, then Cmd+C / Ctrl+C)
7. Paste into the SQL Editor
8. Click **"Run"** (or press Cmd+Enter / Ctrl+Enter)

You should see: **"Success. No rows returned"** (this is normal for table creation).

### Verify Migration Success

Run this in Supabase SQL Editor to verify:

```sql
-- Verify all complaint audit tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'complaint_audits',
    'complaint_audit_items',
    'complaint_audit_findings',
    'complaint_audit_documents',
    'complaint_audit_governance'
  )
ORDER BY table_name;
```

You should see all 5 tables listed.

## Step 2: Regenerate Prisma Client

After the migration, regenerate the Prisma client:

```bash
cd web-app
npx prisma generate
```

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

## Step 3: Run Seed Script (Optional but Recommended)

This creates example data so you can see the UI in action:

```bash
cd web-app
npx tsx scripts/seed-complaint-audit.ts
```

**Prerequisites:**
- Database must be migrated
- At least one active client must exist
- At least one internal user must exist

The seed script will create:
- 1 finalized Complaint Audit
- 8 complaints (mix of sources, severities, UDAAP/Fair Lending flags)
- 4 findings (including critical Fair Lending risk)
- 5 document records
- Complete governance review

## Step 4: Restart Your Development Server

```bash
cd web-app
# Stop your server (Ctrl+C if needed)
npm run dev
```

## Step 5: Test the Module

### Client-Level Access
1. Navigate to any Client Profile
2. Click the **"Consumer Complaints"** tab (or go to Services & Audit Tools → Consumer Complaint Program Review)
3. You should see the list of complaint audits
4. Click **"New Complaint Review"** to start the wizard

### Global Access
1. Click **"Complaint Reviews"** in the left navigation menu
2. View all Complaint Audits across all clients
3. Filter by client, status, risk rating, lead auditor, and date range

## Navigation

- **Client Tab**: "Consumer Complaints" tab in Client Profile
- **Global Menu**: "Complaint Reviews" in left navigation (under Compliance / Additional Services)
- **Service Page**: Accessible via Services & Audit Tools → Consumer Complaint Program Review

## Troubleshooting

**"relation already exists" error:**
- The table might already exist
- Check if it exists: `SELECT * FROM complaint_audits LIMIT 1;`
- If it exists, skip to Step 2 (regenerate Prisma client)

**"type already exists" error:**
- The enum might already exist
- This is OK, the table creation will still work
- Continue with Step 2

**"Prisma client not initialized" error:**
- Make sure you ran `npx prisma generate`
- Make sure you restarted the dev server
- Check that `DATABASE_URL` is set in `.env.local`





