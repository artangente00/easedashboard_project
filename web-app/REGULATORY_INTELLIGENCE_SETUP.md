# Regulatory Intelligence Archive Setup Guide

## Overview
The Regulatory Intelligence Archive is a historical intelligence library for storing and organizing state regulatory enforcement actions. EASE users have full CRUD access, while clients have read-only access to records marked as client-safe.

## Setup Steps

### 1. Database Migration

Run the Supabase migration to create the necessary tables:

1. Go to your Supabase project dashboard: https://app.supabase.com
2. Navigate to **SQL Editor**
3. Open the migration file: `web-app/supabase/migrations/078_add_regulatory_intelligence_tables.sql`
4. Copy the entire contents and paste into the SQL Editor
5. Click **Run** to execute the migration

This will create:
- `regulatory_intelligence` table
- `regulatory_intelligence_tags` table
- `regulatory_intelligence_documents` table
- `EnforcementType` enum
- All necessary indexes and RLS policies

### 2. Prisma Schema Update

After running the migration, update your Prisma client:

```bash
npx prisma generate
```

### 3. Storage Bucket Setup

Create the Supabase Storage bucket for document uploads:

1. Go to **Storage** in your Supabase dashboard
2. Click **New bucket**
3. Configure the bucket:
   - **Name**: `regulatory-intelligence`
   - **Public bucket**: ❌ **Unchecked** (make it private)
   - **File size limit**: `10` MB (or your preference)
   - **Allowed MIME types**: Leave empty for all types, or specify:
     - `application/pdf` (for PDFs)
     - `image/*` (for images)
4. Click **Create bucket**

### 4. Storage Policies

Set up Row Level Security policies for the storage bucket:

1. Go to **Storage** → **Policies** tab
2. Select the `regulatory-intelligence` bucket
3. Create the following policies:

**Policy 1: EASE users can upload files**
- Policy name: `EASE users can upload files`
- Allowed operation: `INSERT`
- Policy definition:
```sql
(
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id::text = (storage.foldername(name))[1]
    AND (
      users.is_ease_team = true
      OR users.role IN ('super_admin', 'admin', 'team_member')
    )
  )
)
```

**Policy 2: EASE users can view all files**
- Policy name: `EASE users can view all files`
- Allowed operation: `SELECT`
- Policy definition:
```sql
(
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id::text = (current_setting('request.jwt.claims', true)::json->>'sub')
    AND (
      users.is_ease_team = true
      OR users.role IN ('super_admin', 'admin', 'team_member')
    )
  )
)
```

**Policy 3: Clients can view client-safe files**
- Policy name: `Clients can view client-safe files`
- Allowed operation: `SELECT`
- Policy definition:
```sql
(
  EXISTS (
    SELECT 1 FROM regulatory_intelligence ri
    JOIN users u ON u.id::text = (current_setting('request.jwt.claims', true)::json->>'sub')
    WHERE ri.id = (storage.foldername(name))[1]
    AND ri.is_client_safe = true
    AND (
      u.is_ease_team = true
      OR u.role IN ('super_admin', 'admin', 'team_member', 'client_admin', 'client_viewer')
    )
  )
)
```

### 5. Verify Setup

1. **Test Database Access**:
   - Try creating a record via the UI at `/regulatory-intelligence/new`
   - Verify EASE users can create/edit/delete
   - Verify clients can only see client-safe records

2. **Test Document Upload**:
   - Create a record and upload a document
   - Verify the file appears in the Supabase Storage bucket
   - Verify signed URLs are generated correctly

3. **Test Permissions**:
   - Login as a client user
   - Verify you cannot see non-client-safe records
   - Verify you cannot access create/edit pages
   - Verify internal notes are not visible

## Navigation

The "Regulatory Intelligence" navigation item has been added to the sidebar after "Compliance News Feed".

## API Routes

- `GET /api/regulatory-intelligence` - List records with filters
- `POST /api/regulatory-intelligence` - Create new record (EASE only)
- `GET /api/regulatory-intelligence/[id]` - Get single record
- `PATCH /api/regulatory-intelligence/[id]` - Update record (EASE only)
- `DELETE /api/regulatory-intelligence/[id]` - Delete record (EASE only)
- `POST /api/regulatory-intelligence/[id]/documents` - Upload document (EASE only)
- `GET /api/regulatory-intelligence/[id]/documents` - List documents

## Features

- ✅ Full CRUD for EASE users
- ✅ Read-only access for clients (client-safe records only)
- ✅ Advanced filtering (state, enforcement type, tags, date range, search)
- ✅ Tag management system
- ✅ Document upload and storage
- ✅ Internal notes (EASE only)
- ✅ Structured citations (statutes, subsections, federal)
- ✅ Historical archive (no status workflow - visibility controlled by is_client_safe)

## Troubleshooting

### Records not appearing for clients
- Verify `is_client_safe = true` on the record
- Check RLS policies are correctly configured
- Verify user role in database

### Document upload fails
- Verify storage bucket exists: `regulatory-intelligence`
- Check storage policies are configured
- Verify file size is within limits
- Check Supabase service role key is configured

### Permission errors
- Verify user `is_ease_team` flag or role in database
- Check API route authentication is working
- Verify Clerk user ID matches database `clerk_user_id`



