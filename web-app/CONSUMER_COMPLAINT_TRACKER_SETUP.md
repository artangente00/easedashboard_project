# Consumer Complaint Tracker Setup Guide

Follow these steps to set up the Consumer Complaint Tracker module:

## Step 1: Run the Database Migration

### 1.1 Open Supabase SQL Editor
1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Click **SQL Editor** in the left sidebar
4. Click **"New query"** button

### 1.2 Run the Migration
1. Open the file: `web-app/supabase/migrations/030_add_consumer_complaint_tracker.sql`
2. Copy **all** the SQL content (the entire file)
3. Paste it into the Supabase SQL Editor
4. Click **"Run"** (or press Cmd/Ctrl + Enter)

### 1.3 Verify Migration Success
You should see a success message. The migration creates:
- `consumer_complaints` table
- `consumer_complaint_documents` table
- `consumer_complaint_logs` table
- All necessary indexes and foreign keys

**✅ Checkpoint:** If you see any errors, let me know and we'll troubleshoot!

---

## Step 2: Create Storage Bucket

### 2.1 Navigate to Storage
1. In your Supabase Dashboard, click **Storage** in the left sidebar
2. You should see a list of existing buckets

### 2.2 Create New Bucket
1. Click **"New bucket"** button (usually top right)
2. Fill in the form:
   - **Name**: `consumer-complaint-documents` (exact name, lowercase with hyphens)
   - **Public bucket**: ❌ **UNCHECK** this (make it private)
   - **File size limit**: `50` MB (or your preference)
   - **Allowed MIME types**: Leave **empty** (allows all file types)
3. Click **"Create bucket"**

### 2.3 Set Up Storage Policies
1. Go back to **SQL Editor** in Supabase
2. Click **"New query"**
3. Open the file: `web-app/supabase/storage/consumer-complaint-documents-setup.sql`
4. Copy **all** the SQL content
5. Paste into the SQL Editor
6. Click **"Run"**

### 2.4 Verify Bucket and Policies
1. Go back to **Storage** → **buckets**
2. You should see `consumer-complaint-documents` listed
3. Click on it
4. Go to the **"Policies"** tab
5. You should see 4 policies:
   - Allow authenticated uploads to consumer-complaint-documents
   - Allow authenticated reads from consumer-complaint-documents
   - Allow authenticated deletes from consumer-complaint-documents
   - Allow authenticated updates to consumer-complaint-documents

**✅ Checkpoint:** Bucket created and policies set up!

---

## Step 3: Test the Module

### 3.1 Navigate to the Service
1. Start your development server (if not already running):
   ```bash
   cd web-app
   npm run dev
   ```
2. Open your app in the browser
3. Log in to your account
4. Navigate to a client (any client will work)
5. Click on the **"Services & Audit Tools"** tab
6. Find **"Consumer Complaint Tracker"** in the list
7. Click on it to open the service

### 3.2 Create a Test Complaint
1. Click the **"+ New Complaint"** button
2. Fill in the required fields:
   - **Borrower Name**: Test Borrower
   - **Date Received**: Today's date (required)
3. Fill in some optional fields:
   - **Channel Received**: Email
   - **Source Type**: Consumer
   - **Loan Number**: TEST-001
   - **Product Type**: Purchase
   - **Status**: Open
4. Click **"Create Complaint"**

### 3.3 Verify Complaint Created
1. You should see the complaint appear in the list
2. Click on the complaint row to open the detail view
3. Verify all fields are saved correctly

### 3.4 Test Document Upload
1. In the complaint detail view, scroll to the **"Documents"** section
2. Select a **Document Type** (e.g., "Complaint Letter")
3. Click **"Upload Document"**
4. Select a test file (PDF, image, etc.)
5. Verify the document appears in the documents table

### 3.5 Test Activity Log
1. Make a change to the complaint (e.g., change status)
2. Click **"Save Changes"**
3. Scroll to the **"Activity Log"** section
4. Verify a new log entry appears showing the change

**✅ Checkpoint:** Everything working? Great! The module is ready to use!

---

## Troubleshooting

### Migration Errors
- **Error: "relation already exists"**: The tables might already exist. This is okay - the migration uses `IF NOT EXISTS` so it's safe to run again.
- **Error: "permission denied"**: Make sure you're using the SQL Editor with proper permissions.

### Storage Bucket Errors
- **"Bucket not found"**: Double-check the bucket name is exactly `consumer-complaint-documents` (lowercase, with hyphens)
- **"Permission denied"**: Make sure you ran the storage policies SQL

### App Errors
- **"User ID not found"**: Make sure you're logged in and the user exists in the database
- **"Client not found"**: Make sure you're accessing a valid client
- **Document upload fails**: Check that the storage bucket exists and policies are set up

---

## Next Steps

Once everything is working:
1. ✅ Start using the module for real complaints
2. ✅ Train your team on how to use it
3. ✅ Customize issue categories/subcategories as needed
4. ✅ Set up any additional filters or views you need

The module is fully functional and ready for production use!





