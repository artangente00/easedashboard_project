# Company License Documents Storage Setup

The error "Bucket not found" means the `company-license-documents` storage bucket doesn't exist yet in Supabase. Follow these steps to set it up:

## Quick Setup (5 minutes)

### Step 1: Create the Storage Bucket

1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Click **Storage** in the left sidebar
4. Click **"New bucket"** button (top right)
5. Configure the bucket:
   - **Name**: `company-license-documents` (exact name, lowercase with hyphens)
   - **Public bucket**: ❌ **UNCHECKED** (make it private)
   - **File size limit**: `10` MB (or your preference)
   - **Allowed MIME types**: Leave empty (allows all file types)
6. Click **"Create bucket"**

### Step 2: Set Up Storage Policies

After creating the bucket, you need to set up Row Level Security (RLS) policies so users can upload and access documents.

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **"New query"**
3. Copy and paste the following SQL:

```sql
-- Create storage policies for company-license-documents bucket
-- These policies allow authenticated users to upload, read, update, and delete documents

-- Drop existing policies if they exist (for idempotency)
DROP POLICY IF EXISTS "Allow authenticated uploads to company-license-documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated reads from company-license-documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to company-license-documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes from company-license-documents" ON storage.objects;

-- Policy: Allow authenticated users to upload files
CREATE POLICY "Allow authenticated uploads to company-license-documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'company-license-documents'
);

-- Policy: Allow authenticated users to read files
CREATE POLICY "Allow authenticated reads from company-license-documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'company-license-documents'
);

-- Policy: Allow authenticated users to update files
CREATE POLICY "Allow authenticated updates to company-license-documents"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'company-license-documents'
);

-- Policy: Allow authenticated users to delete files
CREATE POLICY "Allow authenticated deletes from company-license-documents"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'company-license-documents'
);
```

4. Click **"Run"** (or press Cmd/Ctrl + Enter)

You should see: **"Success. No rows returned"** (this is normal).

### Step 3: Verify Setup

Run this verification query in SQL Editor:

```sql
-- Verify bucket exists
SELECT 
  name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'company-license-documents')
    THEN '✅ Bucket exists'
    ELSE '❌ Bucket missing'
  END as status
FROM storage.buckets
WHERE name = 'company-license-documents';

-- Verify policies exist
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 4 THEN '✅ All 4 policies exist'
    ELSE '⚠️ Only ' || COUNT(*) || ' policies found (expected 4)'
  END as status
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%company-license-documents%';
```

You should see:
- ✅ Bucket exists
- ✅ All 4 policies exist

## File Organization

Files are automatically organized by:
- Order ID
- Timestamp + filename

Example path:
```
company-license-documents/
  6420c570-e692-4396-9c3c-fef4f68090f3/
    1704067200000-articles-of-organization.pdf
    1704153600000-state-license.pdf
```

## Testing

After setup, try uploading a document again through the app. The error should be resolved!

## Troubleshooting

**"Bucket not found" error persists:**
- Double-check the bucket name is exactly `company-license-documents` (lowercase, with hyphens)
- Make sure you're in the correct Supabase project
- Refresh the Storage page and verify the bucket appears in the list

**"Permission denied" error:**
- Make sure you ran the storage policies SQL
- Verify the policies exist by running the verification query above
- Check that your user is authenticated

**File upload fails:**
- Check the file size is under the bucket's limit (default 10MB)
- Verify the file type is allowed (or leave MIME types empty to allow all)
- Check the browser console and server logs for detailed error messages

