# Compliance Huddle Storage Setup - Step by Step

## Step 1: Create the Storage Bucket via Dashboard

1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Click **Storage** in the left sidebar
4. Click **"New bucket"** button (top right)
5. Configure the bucket:
   - **Name**: `compliance-huddle-attachments` (exact name, lowercase with hyphens)
   - **Public bucket**: ❌ **UNCHECKED** (make it private)
   - **File size limit**: `10` MB (or your preference)
   - **Allowed MIME types**: You can leave empty, or add:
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

## Step 2: Create Storage Policies

After creating the bucket, you have two options:

### Option A: Using SQL Editor (Try this first)

1. Go to **SQL Editor** in your Supabase dashboard
2. Copy and paste the SQL from `storage-policies-only.sql` (see below)
3. Click **Run**

If you get a permissions error, use Option B instead.

### Option B: Using Dashboard UI

If SQL doesn't work due to permissions, create policies manually:

1. Go to **Storage** → click on `compliance-huddle-attachments` bucket
2. Go to the **"Policies"** tab
3. Click **"New Policy"** for each policy below

#### Policy 1: View Attachments
- **Policy name**: `Users can view compliance huddle attachments`
- **Allowed operation**: `SELECT`
- **Target roles**: `authenticated`
- **Policy definition**:
  ```sql
  (bucket_id = 'compliance-huddle-attachments' AND (
    (storage.foldername(name))[1] IN (
      SELECT c.id::text
      FROM public.clients c
      INNER JOIN public.client_team_assignments ct ON c.id = ct.client_id
      INNER JOIN public.users u ON ct.user_id = u.id
      WHERE u.clerk_user_id::text = auth.jwt() ->> 'sub'
        OR u.id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 
      FROM public.users u
      WHERE (u.clerk_user_id::text = auth.jwt() ->> 'sub' OR u.id::text = auth.uid()::text)
        AND u.is_ease_team = true
    )
  ))
  ```

#### Policy 2: Upload Attachments
- **Policy name**: `Users can upload compliance huddle attachments`
- **Allowed operation**: `INSERT`
- **Target roles**: `authenticated`
- **Policy definition**: (Same as Policy 1)

#### Policy 3: Update Attachments
- **Policy name**: `Users can update compliance huddle attachments`
- **Allowed operation**: `UPDATE`
- **Target roles**: `authenticated`
- **Policy definition**: (Same as Policy 1)

#### Policy 4: Delete Attachments
- **Policy name**: `Users can delete compliance huddle attachments`
- **Allowed operation**: `DELETE`
- **Target roles**: `authenticated`
- **Policy definition**: (Same as Policy 1)

## Step 3: Verify Setup

1. Go back to **Storage** → **buckets**
2. You should see `compliance-huddle-attachments` listed
3. Click on it → **Policies** tab
4. You should see 4 policies

## Done!

Once the bucket and policies are set up, your Compliance Huddle meetings can store file attachments.

