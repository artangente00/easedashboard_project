# Vendor Management Tool - Setup Guide

This guide walks you through setting up the Vendor Management Tool step by step.

## 📋 Prerequisites

- Supabase project set up and running
- Database connection configured (`DATABASE_URL` in `.env.local`)
- Development server can be started

---

## Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to **https://app.supabase.com**
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New Query"** button (top right)

3. **Copy Migration SQL**
   - Open the file: `web-app/supabase/migrations/034_add_vendor_management_tables.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy it (Cmd+C / Ctrl+C)

4. **Paste and Run**
   - Paste into the Supabase SQL Editor
   - Click **"Run"** (or press Cmd+Enter / Ctrl+Enter)

5. **Verify Success**
   - You should see: **"Success. No rows returned"** (this is normal for table creation)

### Verify Tables Were Created

Run this verification query in the SQL Editor:

```sql
-- Verify all vendor management tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'Vendor',
    'VendorContract',
    'VendorDueDiligence',
    'VendorMonitoring',
    'VendorOffboarding'
  )
ORDER BY table_name;
```

You should see all 5 tables listed.

---

## Step 2: Create Storage Bucket

The Vendor Management Tool needs a storage bucket for document uploads.

1. **Go to Storage**
   - In Supabase Dashboard, click **"Storage"** in the left sidebar
   - Click **"Buckets"** tab

2. **Create New Bucket**
   - Click **"New bucket"** button
   - **Name**: `vendor-documents`
   - **Public bucket**: ❌ **Unchecked** (keep it private)
   - Click **"Create bucket"**

3. **Set Up Storage Policies (Optional but Recommended)**

   For production, you'll want to set up Row Level Security policies. For now, the bucket will work with service role key access.

---

## Step 3: Regenerate Prisma Client

After the migration, regenerate the Prisma client so it includes the new Vendor models:

```bash
cd web-app
npx prisma generate
```

**Expected Output:**
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

---

## Step 4: Restart Your Development Server

If your dev server is running, restart it to pick up the new Prisma client:

```bash
cd web-app
# Stop your server (Ctrl+C if needed)
npm run dev
```

---

## Step 5: Test the Vendor Management Tool

### Access the Tool

1. **Navigate to a Client**
   - Go to your application
   - Select any client from the clients list

2. **Open Services & Audit Tools**
   - Click on the **"Services & Audit Tools"** tab (or navigate to the services section)

3. **Select Vendor Management Tool**
   - Look for **"Vendor Management Tool"** in the services list
   - Click on it to open

### Test Basic Functionality

1. **Add Your First Vendor**
   - Click **"Add Vendor"** button
   - Fill in the form:
     - **Vendor Name**: "ABC Credit Services" (or any test name)
     - **Category**: Select from dropdown (e.g., "Credit Reporting")
     - **Risk Tier**: Select "Critical" (to see full due diligence requirements)
     - **Description**: "Test vendor for setup verification"
   - Click **"Create Vendor"**

2. **Verify Vendor Appears**
   - You should see the vendor in the table
   - Click on the vendor row to open the profile

3. **Test Due Diligence Tab**
   - Click on **"Due Diligence"** tab
   - You should see auto-generated requirements based on the risk tier:
     - **Critical**: SOC 2, InfoSec Questionnaire, Cyber Insurance, BCP/DR Plan, etc.
     - **High**: SOC 2, InfoSec Questionnaire, Cyber Insurance, Financial Statements
     - **Moderate**: InfoSec Questionnaire, Financial Statements, W-9
     - **Low**: W-9, Basic Profile

4. **Test Contract Management**
   - Click on **"Contracts"** tab
   - Click **"Add Contract"**
   - Fill in:
     - **Effective Date**: Today's date
     - **Expiration Date**: 90 days from now
     - **Auto-renew**: Unchecked
   - Click **"Create Contract"**

5. **Test Export**
   - Go back to the vendor list
   - Click **"Export CSV"** button
   - A CSV file should download with vendor data

---

## Step 6: Verify Everything Works

### Checklist

- ✅ Database tables created (5 tables)
- ✅ Storage bucket created (`vendor-documents`)
- ✅ Prisma client regenerated
- ✅ Dev server restarted
- ✅ Can add a vendor
- ✅ Can view vendor profile
- ✅ Due diligence requirements auto-generated
- ✅ Can add contracts
- ✅ Can export CSV

---

## Troubleshooting

### "Table does not exist" Error

**Solution:**
- Make sure you ran the migration SQL in Step 1
- Verify tables exist using the verification query
- Check that you're connected to the correct database

### "Prisma model not found" Error

**Solution:**
- Run `npx prisma generate` again
- Make sure you're in the `web-app` directory
- Restart your dev server

### "Storage bucket not found" Error

**Solution:**
- Verify the `vendor-documents` bucket exists in Supabase Storage
- Check bucket name matches exactly (case-sensitive)
- Make sure `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`

### "Failed to upload file" Error

**Solution:**
- Verify storage bucket exists
- Check `SUPABASE_SERVICE_ROLE_KEY` is set correctly
- Check Supabase Storage settings allow uploads

### Vendor Not Appearing After Creation

**Solution:**
- Check browser console (F12) for errors
- Check server terminal for API errors
- Verify the vendor was created in database:
  ```sql
  SELECT * FROM "Vendor" ORDER BY "createdAt" DESC LIMIT 5;
  ```

### Due Diligence Requirements Not Showing

**Solution:**
- Make sure you selected a risk tier when creating the vendor
- Check that the vendor was created successfully
- Refresh the page and check the Due Diligence tab again

---

## Next Steps After Setup

Once everything is working:

1. **Add Real Vendors**
   - Start adding your actual vendors
   - Assign appropriate risk tiers
   - Upload due diligence documents

2. **Set Up Contracts**
   - Add contract information
   - Set expiration dates
   - Configure auto-renew settings

3. **Monitor Renewals**
   - Use the renewal reminders API endpoint
   - Set up alerts for contracts expiring soon

4. **Track Monitoring**
   - Add monitoring items for vendor issues
   - Track SLA performance
   - Document complaints

5. **Use Offboarding**
   - When vendors are deactivated, use the offboarding checklist
   - Track data destruction and access removal

---

## API Endpoints Reference

### Vendor Management
- `GET /api/clients/[id]/vendors` - List vendors (with filters)
- `POST /api/clients/[id]/vendors` - Create vendor
- `GET /api/clients/[id]/vendors/[vendorId]` - Get vendor details
- `PUT /api/clients/[id]/vendors/[vendorId]` - Update vendor
- `DELETE /api/clients/[id]/vendors/[vendorId]` - Delete vendor

### Contracts
- `GET /api/clients/[id]/vendors/[vendorId]/contracts` - List contracts
- `POST /api/clients/[id]/vendors/[vendorId]/contracts` - Create contract

### Due Diligence
- `GET /api/clients/[id]/vendors/[vendorId]/due-diligence` - List due diligence items
- `PUT /api/clients/[id]/vendors/[vendorId]/due-diligence/[ddId]` - Update due diligence item

### Monitoring
- `GET /api/clients/[id]/vendors/[vendorId]/monitoring` - List monitoring items
- `POST /api/clients/[id]/vendors/[vendorId]/monitoring` - Create monitoring item

### Offboarding
- `GET /api/clients/[id]/vendors/[vendorId]/offboarding` - Get offboarding info
- `POST /api/clients/[id]/vendors/[vendorId]/offboarding` - Update offboarding

### Utilities
- `GET /api/clients/[id]/vendors/export?format=csv` - Export vendors as CSV
- `GET /api/clients/[id]/vendors/renewal-reminders?days=30` - Get contracts expiring soon
- `POST /api/clients/[id]/vendors/[vendorId]/documents/upload` - Upload document

---

## Support

If you encounter any issues not covered here:

1. Check the browser console (F12) for client-side errors
2. Check the server terminal for API errors
3. Verify all environment variables are set correctly
4. Ensure database connection is working

---

**You're all set! 🎉**

The Vendor Management Tool is now ready to use. Start adding vendors and managing your vendor relationships!





