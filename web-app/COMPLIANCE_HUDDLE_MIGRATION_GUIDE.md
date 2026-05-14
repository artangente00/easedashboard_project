# Compliance Huddle Migration Guide

This guide will help you set up the Compliance Huddle feature by running the necessary database migrations and storage bucket setup.

## Step 1: Run Database Migrations

### Option A: Using Supabase SQL Editor (Recommended)

1. Go to your Supabase project dashboard: https://app.supabase.com
2. Click **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy and paste the contents of `supabase/migrations/084_add_compliance_huddle_tables.sql`
5. Click **Run** (or press Cmd/Ctrl + Enter)
6. Wait for it to complete successfully
7. Repeat steps 4-6 for `supabase/migrations/085_add_fireflies_unmatched_meetings.sql`

### Option B: Using Supabase CLI (if you have it set up)

```bash
cd web-app
supabase db push
```

## Step 2: Create Storage Bucket for Attachments

If you plan to upload file attachments (PDFs, documents, etc.) to meetings, you need to create a storage bucket:

1. Go to your Supabase project dashboard
2. Click **Storage** in the left sidebar
3. Click **New bucket** button
4. Configure the bucket:
   - **Name**: `compliance-huddle-attachments`
   - **Public bucket**: ❌ **Unchecked** (make it private for security)
   - **File size limit**: `10` MB (or your preference)
   - **Allowed MIME types**: Leave empty for all types, or specify:
     - `application/pdf` (for PDFs)
     - `image/*` (for images)
     - `application/msword` (for .doc files)
     - `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (for .docx files)
5. Click **Create bucket**

## Step 3: Set Up Storage Policies

After creating the bucket, set up Row Level Security (RLS) policies:

1. Go to **SQL Editor** in Supabase
2. Copy and paste the contents of `supabase/storage/compliance-huddle-attachments-setup.sql`
3. Click **Run**

This will create policies that allow users to:
- View attachments for clients they're assigned to
- Upload attachments for clients they're assigned to
- Update and delete their own uploads

## Step 4: Verify Setup

1. **Verify Tables Created:**
   - Go to **Table Editor** in Supabase
   - You should see these new tables:
     - `compliance_huddle_meetings`
     - `compliance_huddle_agenda_topics`
     - `compliance_huddle_action_items`
     - `compliance_huddle_linked_items`
     - `compliance_huddle_attachments`
     - `fireflies_unmatched_meetings`

2. **Verify Storage Bucket:**
   - Go to **Storage** → **buckets**
   - You should see `compliance-huddle-attachments` listed

3. **Test the API:**
   - Try accessing the Compliance Huddle tab in the app
   - The 500 error should be resolved
   - You should be able to see/create meetings

## Troubleshooting

### Error: "relation does not exist"
- Make sure you ran both migration files (084 and 085)
- Check that migrations completed successfully
- Refresh the SQL Editor and try again

### Error: "bucket not found"
- Make sure you created the `compliance-huddle-attachments` bucket in Storage
- Check that the bucket name matches exactly (case-sensitive)

### Error: "permission denied"
- Make sure you ran the storage policies SQL file
- Check that RLS is enabled on the storage.objects table
- Verify your user has the correct client team assignments

### Still getting 500 errors?
- Check your server terminal logs for the exact error message
- Verify your `DATABASE_URL` environment variable is set correctly
- Try regenerating Prisma client: `npx prisma generate`

## Notes

- **Meeting Notes**: The actual meeting notes/transcript are stored as TEXT in the database (no bucket needed)
- **File Attachments**: Only use the bucket if you want to upload actual files (PDFs, documents, images, etc.)
- **Fireflies Integration**: The Fireflies integration stores meeting data directly in the database tables, not in storage

