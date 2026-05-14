# Create the client-documents Bucket - Step by Step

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
- **Name**: Type exactly: `client-documents`
  - ⚠️ Must be exactly this: lowercase, with hyphen, no spaces
- **Public bucket**: ❌ **UNCHECK** this (leave it unchecked/private)
- **File size limit**: `50` (or your preferred size in MB)
- **Allowed MIME types**: Leave this **empty** (allows all file types)

### 5. Create
- Click **"Create bucket"** or **"Save"** button

### 6. Verify
After creation, you should see `client-documents` listed in your buckets list.

## That's It!

Once the bucket is created, go back to your app and try uploading a document again. The error should be gone!

## Quick Checklist:
- [ ] Went to Supabase Dashboard
- [ ] Clicked "Storage"
- [ ] Clicked "New bucket"
- [ ] Named it exactly: `client-documents`
- [ ] Made it **private** (unchecked public)
- [ ] Set file size limit (e.g., 50 MB)
- [ ] Clicked "Create bucket"
- [ ] See it in the buckets list
- [ ] Try uploading in the app again

The policies are already set up (you saw them in the verification query), so once the bucket exists, everything will work!





