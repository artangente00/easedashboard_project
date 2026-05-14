# Create Profile Pictures Bucket - Quick Steps

The error shows the bucket doesn't exist yet. Follow these exact steps:

## Step-by-Step Instructions:

### 1. Go to Supabase Dashboard
- Open: https://app.supabase.com
- Make sure you're in the correct project

### 2. Navigate to Storage
- Click **"Storage"** in the left sidebar (look for the folder/box icon)

### 3. Create New Bucket
- Click the **"New bucket"** button (usually top right or prominent green/blue button)

### 4. Configure the Bucket
Fill in the form:
- **Name**: Type exactly: `profile-pictures`
  - ⚠️ Must be exactly this: lowercase, with hyphen, no spaces
- **Public bucket**: ✅ **CHECK** this (make it public so profile pictures are accessible)
- **File size limit**: `5` (or your preferred size in MB)
- **Allowed MIME types**: Leave this **empty** (allows all image types)
  - OR enter: `image/*` to restrict to images only

### 5. Create
- Click **"Create bucket"** or **"Save"** button

### 6. Set Up Storage Policies
After creating the bucket:

1. Click on the `profile-pictures` bucket you just created
2. Go to the **"Policies"** tab
3. Click **"New Policy"**
4. Select **"For full customization"**
5. Run the SQL from `supabase/storage/profile-pictures-setup.sql` in the SQL Editor

OR use the SQL Editor directly:
1. Go to **SQL Editor** in Supabase
2. Open the file: `supabase/storage/profile-pictures-setup.sql`
3. Copy **ALL** the SQL content
4. Paste into SQL Editor
5. Click **"Run"**

### 7. Verify
After creation, you should see `profile-pictures` listed in your buckets list.

## That's It!

Once the bucket is created and policies are set up, go back to your app and try uploading a profile picture again. The error should be gone!

## Quick Checklist:
- [ ] Went to Supabase Dashboard
- [ ] Clicked "Storage"
- [ ] Clicked "New bucket"
- [ ] Named it exactly: `profile-pictures`
- [ ] Made it **public** (checked)
- [ ] Set file size limit (e.g., 5 MB)
- [ ] Clicked "Create bucket"
- [ ] See it in the buckets list
- [ ] Ran the SQL policies from `profile-pictures-setup.sql`
- [ ] Try uploading in the app again
