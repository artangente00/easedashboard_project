# Guide: Running the Projects Migration

## Summary

This migration creates the complete projects management system in your SQL database.

## What Gets Created

### Tables:
1. **Project** - Main projects table with all project information
2. **ProjectTask** - Tasks and milestones associated with projects
3. **ProjectActivity** - Activity feed for project interactions
4. **ProjectDocument** - File attachments for projects
5. **TaskComment** - Comments on project tasks
6. **TaskAttachment** - File attachments on project tasks
7. **TaskAuditLog** - Audit log tracking all changes to tasks

### Enums (13 total):
- ProjectStatus (NOT_STARTED, IN_PROGRESS, BLOCKED, etc.)
- ProjectPriority (LOW, MEDIUM, HIGH, CRITICAL)
- ProjectHealthStatus (ON_TRACK, AT_RISK, OFF_TRACK, UNKNOWN)
- ProjectRiskLevel (LOW, MEDIUM, HIGH)
- ProjectTypeInternal (SOFTWARE_BUILDOUT, BSA_AML_AUDIT, etc.)
- ProjectTaskType (TASK, MILESTONE)
- InternalTaskType
- TaskStatus
- TaskPriority
- TaskCategory
- ClientImpact
- EstimatedEffort
- WaitingOn
- TaskAuditAction

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** (or Database → SQL Editor)

### Step 2: Open the Migration File

The migration file is at:
```
web-app/supabase/migrations/020_add_projects_tables.sql
```

### Step 3: Copy and Run

1. Open the migration file
2. Select **ALL** contents (Cmd+A / Ctrl+A)
3. Copy it (Cmd+C / Ctrl+C)
4. Paste into Supabase SQL Editor
5. Click **"Run"** (or Cmd+Enter / Ctrl+Enter)

### Step 4: Verify Success

You should see:
- ✅ **"Success. No rows returned"** or **"Success"**

### Step 5: Verify Tables Were Created

Run this verification query:

```sql
-- Verify all project tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('Project', 'ProjectTask', 'ProjectActivity', 'ProjectDocument', 'TaskComment', 'TaskAttachment', 'TaskAuditLog')
ORDER BY table_name;
```

You should see all 7 tables listed.

### Step 6: Test the Application

1. **Restart your dev server** (if running):
   ```bash
   cd web-app
   # Stop with Ctrl+C if needed, then:
   npm run dev
   ```

2. **Test the Projects section**:
   - Go to `/projects` page
   - Try creating a new project ("Testing 1" should already exist)
   - Add tasks to the project
   - Verify everything persists after refresh

## Current Status

✅ **Prisma Schema** - Already defined  
✅ **API Endpoints** - Already created (`/api/projects`)  
✅ **Frontend Components** - Already built  
✅ **SQL Migration** - **NOW READY** (`020_add_projects_tables.sql`)

## Important Notes

- Projects use **cuid()** for IDs (TEXT in SQL), not UUID
- Column names use **camelCase** (quoted) to match Prisma schema
- All relationships are properly set up with CASCADE deletes
- Triggers automatically update `updatedAt` fields

## Troubleshooting

### Error: "type already exists"
- **Solution**: This is fine! The enums might already exist. The migration uses safe creation.

### Error: "relation already exists"
- **Solution**: Tables might already exist. The migration uses `IF NOT EXISTS`, so it's safe to run again.

### Error: "permission denied"
- **Solution**: Make sure you're logged in as the project owner or have proper permissions.

## After Migration

Once the migration runs successfully:
- Projects will be fully backed up to SQL
- All project operations (create, update, delete) will persist
- Tasks, activities, and documents will be stored in database
- The project you see ("Testing 1") will be stored in SQL

## Need Help?

If you encounter any errors, copy the full error message and let me know!





