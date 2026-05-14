# Client Documents Storage Setup

The error "Bucket not found" means the `client-documents` storage bucket doesn't exist yet in Supabase. Follow these steps to set it up:

## Quick Setup (5 minutes)

### Step 1: Create the Storage Bucket

1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Click **Storage** in the left sidebar
4. Click **"New bucket"** button (top right)
5. Configure the bucket:
   - **Name**: `client-documents` (exact name, no spaces)
   - **Public bucket**: ❌ **UNCHECKED** (make it private)
   - **File size limit**: `50` MB (or your preference)
   - **Allowed MIME types**: Leave empty (allows all file types)
6. Click **"Create bucket"**

### Step 2: Set Up Storage Policies

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **"New query"**
3. Open the file: `web-app/supabase/storage/client-documents-setup.sql`
4. Copy **all** the SQL content
5. Paste into the SQL Editor
6. Click **"Run"** (or press Cmd/Ctrl + Enter)

You should see 4 policies created successfully.

### Step 3: Verify Setup

1. Go back to **Storage** → **buckets**
2. You should see `client-documents` listed
3. Click on it
4. Go to the **"Policies"** tab
5. You should see 4 policies:
   - Allow authenticated uploads to client-documents
   - Allow authenticated reads from client-documents
   - Allow authenticated deletes from client-documents
   - Allow authenticated updates to client-documents

## File Organization

Files are automatically organized by:
- Client ID
- Category (COMPANY_FORMATION, LICENSING, etc.)
- Timestamp + filename

Example path:
```
client-documents/
  {client-uuid}/
    COMPANY_FORMATION/
      1704067200000-articles-of-organization.pdf
    LICENSING/
      1704153600000-state-license.pdf
```

## Testing

After setup, try uploading a document again through the app. The error should be resolved!

## Troubleshooting

**"Bucket not found" error persists:**
- Double-check the bucket name is exactly `client-documents` (lowercase, with hyphen)
- Make sure you created the bucket in the correct Supabase project

**"Permission denied" error:**
- Make sure you ran the SQL policies (Step 2)
- Check that all 4 policies are listed in Storage → Policies tab

**Files not uploading:**
- Check the file size isn't exceeding the limit you set
- Check browser console for additional error messages





