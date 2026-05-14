# Quick Fix: Create Storage Bucket for LO Comp Audits

## The Error
You're seeing: **"Upload failed: Bucket not found"**

This means the Supabase storage bucket hasn't been created yet.

## Quick Fix (2 minutes)

### Step 1: Go to Supabase Storage
1. Go to **https://app.supabase.com**
2. Select your project
3. Click **"Storage"** in the left sidebar

### Step 2: Create the Bucket
1. Click **"New bucket"** button (top right)
2. **Bucket name**: `lo-comp-audit-documents` (must match exactly)
3. **Public bucket**: Leave **UNCHECKED** (make it private)
4. Click **"Create bucket"**

### Step 3: Set Up Permissions (Optional but Recommended)

Go to **SQL Editor** and run:

```sql
-- Allow authenticated users to upload files
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'lo-comp-audit-documents');

-- Allow authenticated users to read files
CREATE POLICY "Allow authenticated reads"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'lo-comp-audit-documents');

-- Allow authenticated users to delete files
CREATE POLICY "Allow authenticated deletes"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'lo-comp-audit-documents');
```

### Step 4: Test Again
1. Go back to your audit wizard
2. Try uploading a document again
3. It should work now! ✅

---

**That's it!** The bucket is now ready and file uploads will work.





