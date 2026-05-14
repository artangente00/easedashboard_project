# Profile Pictures Storage Setup

This guide will help you set up Supabase Storage for user profile pictures.

## Step 1: Create the Storage Bucket

1. Go to your Supabase project dashboard: https://app.supabase.com
2. Click **Storage** in the left sidebar
3. Click **New bucket** button
4. Configure the bucket:
   - **Name**: `profile-pictures`
   - **Public bucket**: ✅ **Checked** (make it public so profile pictures are accessible)
   - **File size limit**: `5` MB
   - **Allowed MIME types**: `image/*` (or leave empty for all image types)
5. Click **Create bucket**

## Step 2: Set Up Storage Policies

After creating the bucket, you need to set up Row Level Security (RLS) policies.

### Option A: Using SQL Editor (Recommended)

1. Go to **SQL Editor** in Supabase
2. Open the file: `supabase/storage/profile-pictures-setup.sql`
3. Copy **ALL** the contents
4. Paste into the SQL Editor
5. Click **Run**

### Option B: Using the Dashboard

1. Go to **Storage** → **Policies** tab
2. Select the `profile-pictures` bucket
3. Click **New Policy** for each policy:
   - **Policy 1 (INSERT)**: Allow authenticated users to upload to their own folder
   - **Policy 2 (SELECT)**: Allow public read access
   - **Policy 3 (UPDATE)**: Allow users to update their own pictures
   - **Policy 4 (DELETE)**: Allow users to delete their own pictures

## Step 3: Verify Setup

1. Go back to **Storage** → **buckets**
2. You should see `profile-pictures` listed
3. Click on it to view details
4. Go to **Policies** tab - you should see 4 policies

## Step 4: Test Profile Picture Upload

1. Go to Settings → Account in your application
2. Click "Upload Photo" button
3. Select an image file
4. Click "Save Changes"
5. The profile picture should upload and appear in the sidebar

## Troubleshooting

### Error: "Bucket not found" or "does not exist"
- Make sure you've created the `profile-pictures` bucket in Supabase Storage
- Check that the bucket name is exactly `profile-pictures` (case-sensitive)

### Error: "Storage policy error" or "row-level security"
- Run the SQL setup script in Supabase SQL Editor
- Make sure all 4 policies are created

### Error: "Failed to upload profile picture"
- Check that `SUPABASE_SERVICE_ROLE_KEY` is set in your environment variables
- Verify that `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set
- Check the server logs for more detailed error messages

## Folder Structure

Profile pictures are stored in the following structure:
```
profile-pictures/
  {userId}/
    {timestamp}.{extension}
```

Example:
```
profile-pictures/
  3c355233-0123-4567-89ab-cdef01234567/
    1704067200000.jpg
```
