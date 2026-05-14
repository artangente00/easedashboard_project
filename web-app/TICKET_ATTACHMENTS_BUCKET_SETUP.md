# Ticket Attachments Storage Bucket Setup

The error "Bucket not found" means the `ticket-attachments` storage bucket doesn't exist yet in Supabase. Follow these steps to set it up:

## Quick Setup (5 minutes)

### Step 1: Create the Storage Bucket

1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Click **Storage** in the left sidebar
4. Click **"New bucket"** button (top right)
5. Configure the bucket:
   - **Name**: `ticket-attachments` (exact name, lowercase with hyphen)
   - **Public bucket**: ❌ **UNCHECKED** (make it private)
   - **File size limit**: `50` MB (or your preference)
   - **Allowed MIME types**: Leave empty (allows all file types), or use:
     - `image/*`
     - `application/pdf`
     - `application/msword`
     - `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
     - `application/vnd.ms-excel`
     - `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
     - `text/plain`
     - `text/csv`
     - `application/zip`
6. Click **"Create bucket"**

### Step 2: Set Up Storage Policies

Since we're using the admin client with service role key, we need simpler policies that allow service role operations:

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **"New query"**
3. Copy and paste the following SQL:

```sql
-- ============================================
-- Ticket Attachments Storage Policies
-- ============================================
-- Note: Since we use service role key, these policies are for
-- additional security but the admin client can bypass them

-- Policy: Allow service role to upload ticket attachments
DROP POLICY IF EXISTS "Service role can upload ticket attachments" ON storage.objects;
CREATE POLICY "Service role can upload ticket attachments"
ON storage.objects FOR INSERT
TO service_role
WITH CHECK (
  bucket_id = 'ticket-attachments'
);

-- Policy: Allow service role to read ticket attachments
DROP POLICY IF EXISTS "Service role can read ticket attachments" ON storage.objects;
CREATE POLICY "Service role can read ticket attachments"
ON storage.objects FOR SELECT
TO service_role
USING (
  bucket_id = 'ticket-attachments'
);

-- Policy: Allow service role to delete ticket attachments
DROP POLICY IF EXISTS "Service role can delete ticket attachments" ON storage.objects;
CREATE POLICY "Service role can delete ticket attachments"
ON storage.objects FOR DELETE
TO service_role
USING (
  bucket_id = 'ticket-attachments'
);
```

4. Click **"Run"** (or press Cmd/Ctrl + Enter)

### Step 3: Verify Setup

1. Go back to **Storage** → **buckets**
2. You should see `ticket-attachments` listed
3. Click on it
4. Verify it's configured as private

## File Organization

Files are automatically organized by:
- Client ID
- Ticket ID
- Message ID (if attached to a message)
- Timestamp + filename

Example path:
```
ticket-attachments/
  {client-id}/
    tickets/
      {ticket-id}/
        1704067200000-document.pdf
      {ticket-id}/
        {message-id}/
          1704153600000-screenshot.png
```

## Testing

After setup, try uploading an attachment again through the ticket detail page. The error should be resolved!

## Troubleshooting

**"Bucket not found" error persists:**
- Double-check the bucket name is exactly `ticket-attachments` (lowercase, with hyphen)
- Make sure you created the bucket in the correct Supabase project
- Verify your `SUPABASE_SERVICE_ROLE_KEY` environment variable is set correctly

**"Permission denied" error:**
- Verify the service role key is set in your `.env.local` file:
  ```
  SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
  ```
- Check that the policies were created successfully in SQL Editor

**Files upload but can't be accessed:**
- Check that signed URL generation is working (policies should allow service role to read)
- Verify the `createSignedUrl` function is called with correct path



