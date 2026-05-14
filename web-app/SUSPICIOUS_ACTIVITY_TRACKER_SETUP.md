# Suspicious Activity Tracker - Setup Guide

This guide walks you through setting up the Suspicious Activity Tracker service order module.

## ✅ What's Already Done

1. ✅ Prisma schema updated with new models
2. ✅ API routes created
3. ✅ Frontend components built
4. ✅ Service routing configured

## 📋 Setup Steps

### Step 1: Run Database Migration

You have two options:

#### Option A: Using Prisma Migrate (Recommended)

Make sure your `DATABASE_URL` is set in `.env.local`, then run:

```bash
cd web-app
npx prisma migrate dev --name add_suspicious_activity_tracker
npx prisma generate
```

#### Option B: Using SQL Migration File

If you prefer to run the SQL directly in Supabase:

1. Go to your Supabase Dashboard → SQL Editor
2. Open the file: `web-app/supabase/migrations/027_add_suspicious_activity_tracker.sql`
3. Copy the entire contents and paste into the SQL Editor
4. Click "Run" to execute

### Step 2: Create Supabase Storage Bucket

1. **Navigate to Storage**:
   - Go to Supabase Dashboard → Storage

2. **Create New Bucket**:
   - Click "New bucket"
   - Name: `suspicious-activity-documents`
   - **Important**: Uncheck "Public bucket" (this should be private)
   - File size limit: 50 MB (or your preference)
   - Allowed MIME types: Leave empty (allows all types)
   - Click "Create bucket"

3. **Set Up Storage Policies**:
   - Go to Supabase Dashboard → SQL Editor
   - Open the file: `web-app/supabase/storage/suspicious-activity-documents-setup.sql`
   - Copy the SQL policies and paste into SQL Editor
   - Click "Run" to execute

   This will allow authenticated users to:
   - Upload documents
   - Read documents (via signed URLs)
   - Delete documents
   - Update document metadata

### Step 3: Verify Authentication

The authentication system is already configured. The components will:
- Automatically fetch the current user's UUID from the database
- Pass it to API routes when creating/updating reports
- Use it for activity logs and document uploads

**Note**: Make sure users in your system have corresponding entries in the `public.users` table with valid UUIDs.

### Step 4: Test the Implementation

1. **Start your development server** (if not already running):
   ```bash
   cd web-app
   npm run dev
   ```

2. **Navigate to a Client**:
   - Go to any client in your application
   - Click on the "Services & Audit Tools" tab

3. **Select the Service**:
   - Find "Suspicious Activity Tracker" in the service list
   - Click on it (or ensure it's selected if it's already enabled)

4. **Test Creating a Report**:
   - Click "+ New Suspicious Activity"
   - Fill in the form:
     - Date of Suspicious Activity (required)
     - Narrative Summary (required)
     - Other fields as needed
   - Click "Save"
   - Verify the report appears in the list

5. **Test Filters**:
   - Try filtering by Status, SAR Filed, State, or Date Range
   - Verify results filter correctly

6. **Test Detail View**:
   - Click on a report row or "View" button
   - Verify all fields display correctly
   - Test editing and saving

7. **Test Document Upload**:
   - In the detail view, click "Upload Document"
   - Select a file and upload
   - Verify it appears in the documents table
   - Test viewing/downloading the document

8. **Test Activity Log**:
   - Verify activity log entries appear when:
     - Report is created
     - Report is updated
     - SAR is filed
     - Document is uploaded

9. **Test SAR Deadline Logic**:
   - Create a report with a date 25 days ago
   - Verify it shows "5 days left" (yellow warning)
   - Create a report with a date 31 days ago (not filed)
   - Verify it shows "Overdue by 1 day" (red)
   - Create a report and file the SAR
   - Verify it shows "SAR FILED" status

## 🔧 Troubleshooting

### Migration Fails

- **Issue**: `DATABASE_URL` environment variable not found
- **Solution**: Make sure `.env.local` exists in the `web-app` directory with your Supabase connection string

- **Issue**: Table already exists
- **Solution**: The migration uses `CREATE TABLE IF NOT EXISTS`, so this shouldn't be an issue. If you see errors, check the SQL migration file for syntax issues.

### Documents Not Uploading

- **Issue**: "Bucket not found" error
- **Solution**: 
  1. Verify the bucket name is exactly `suspicious-activity-documents`
  2. Check that storage policies are set up correctly
  3. Verify `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`

- **Issue**: "Access denied" error
- **Solution**: Make sure you've run the storage policies SQL script

### User ID Not Found

- **Issue**: Reports created with placeholder user IDs
- **Solution**: 
  1. Verify users exist in the `public.users` table
  2. Check that usernames/emails in AuthContext match database records
  3. The component will automatically look up user UUIDs, but if users don't exist in the database, it will use a placeholder

### Status Not Updating Correctly

- **Issue**: Status doesn't change to OVERDUE automatically
- **Solution**: Status calculation happens server-side when reports are created/updated. If a report is already overdue, you may need to save it again to trigger the recalculation.

## 📝 Features Overview

### List View
- ✅ Filter by Status, SAR Filed, State, Date Range
- ✅ Color-coded deadline countdown
- ✅ Clickable rows to open detail view
- ✅ Status chips for quick visual identification

### Detail View
- ✅ Full form for creating/editing reports
- ✅ Automatic 30-day SAR deadline calculation
- ✅ Warning when SAR filed after deadline
- ✅ Document upload and management
- ✅ Activity log tracking
- ✅ Multi-select activity types

### Business Logic
- ✅ SAR deadline = Date of Suspicious Activity + 30 days
- ✅ Automatic status updates (OPEN → SAR_REQUIRED → SAR_FILED/OVERDUE)
- ✅ Required field validation
- ✅ Activity logging for all changes

## 🎉 You're All Set!

Once you've completed these steps, the Suspicious Activity Tracker should be fully functional. If you encounter any issues, refer to the troubleshooting section above or check the browser console and server logs for error messages.





