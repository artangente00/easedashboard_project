# Storage Setup - Step by Step Guide

Follow these steps to set up Supabase Storage for file attachments.

## Step 1: Create the Storage Bucket

1. Go to your Supabase project: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg
2. Click **Storage** in the left sidebar
3. Click **New bucket** button (top right)
4. Configure the bucket:
   - **Name**: `bsa-audit-attachments`
   - **Public bucket**: ❌ **Unchecked** (make it **Private**)
   - **File size limit**: `10` MB (or your preference)
   - **Allowed MIME types**: Leave empty (allows all types)
5. Click **Create bucket**

## Step 2: Run Storage Policies SQL

After creating the bucket:

1. Go to **SQL Editor** in Supabase
2. Click **New Query**
3. Open the file: `web-app/supabase/storage/storage_policies.sql`
4. Copy **ALL** the contents
5. Paste into the SQL Editor
6. Click **Run**

This will create policies so:
- Users can upload/view/delete files for audits they have access to
- Files are organized by audit ID and risk factor ID

## Step 3: Verify Setup

1. Go back to **Storage** → **buckets**
2. You should see `bsa-audit-attachments` listed
3. Click on it to view details
4. Go to **Policies** tab - you should see 4 policies

## Step 4: Test File Upload (Optional)

You can test by uploading a file through your app or directly in Supabase Storage.

## What's Ready

✅ Storage utility functions created (`lib/storage.ts`)
✅ Storage policies SQL ready (`supabase/storage/storage_policies.sql`)
✅ Integration points identified in BSA Risk Assessment component

## After Setup

Your BSA Risk Assessment component can now:
- Upload file attachments for risk factors
- View/download attachments
- Delete attachments
- Organize files by audit and risk factor

Let me know when you've created the bucket and I'll help you run the policies!












