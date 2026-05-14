# Run Projects & Tasks Migration

## 🎯 What This Does

Running this migration will back up **BOTH**:
- ✅ **Projects** - All project data
- ✅ **Tasks** - All tasks (standalone and project tasks)

## 📋 Step-by-Step Instructions

### Step 1: Open the Migration File

The file is located at:
```
web-app/supabase/migrations/020_add_projects_tables.sql
```

**OR** if you're in the project root:
```
supabase/migrations/020_add_projects_tables.sql
```

### Step 2: Copy All Contents

1. Open the file in your editor
2. Select **ALL** contents (Cmd+A / Ctrl+A)
3. Copy (Cmd+C / Ctrl+C)

### Step 3: Go to Supabase SQL Editor

1. Go to: **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** in the left sidebar
   - (Or go to: Database → SQL Editor)

### Step 4: Run the Migration

1. Click **"New Query"** button (top right)
2. Paste the entire migration SQL (Cmd+V / Ctrl+V)
3. Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### Step 5: Verify Success ✅

You should see:
- **"Success. No rows returned"** - This is correct!

## 🔍 Verification Queries

After running, verify the tables were created:

### Check All Tables Were Created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'Project', 
    'ProjectTask',           -- This is the Tasks table!
    'ProjectActivity', 
    'ProjectDocument', 
    'TaskComment',
    'TaskAttachment',
    'TaskAuditLog'
  )
ORDER BY table_name;
```

**Expected Result**: Should show all 7 tables

### Check Enums Were Created:

```sql
SELECT typname as enum_name
FROM pg_type 
WHERE typtype = 'e' 
  AND typname IN (
    'ProjectStatus',
    'ProjectPriority',
    'ProjectHealthStatus',
    'ProjectRiskLevel',
    'ProjectTypeInternal',
    'ProjectTaskType',
    'TaskStatus',
    'TaskPriority',
    'TaskCategory',
    'ClientImpact',
    'EstimatedEffort',
    'WaitingOn',
    'TaskAuditAction',
    'InternalTaskType'
  )
ORDER BY typname;
```

**Expected Result**: Should show all 14 enums

## ✅ After Migration

### Test Projects:

1. Go to `/projects` page
2. Your existing project ("Testing 1") should load from database
3. Create a new project and verify it persists

### Test Tasks:

1. Go to `/tasks` page
2. Your existing tasks should load from database
3. Create a new task and verify it persists

## 📊 What Gets Backed Up

### Projects:
- ✅ All project information
- ✅ Project activities/comments
- ✅ Project documents

### Tasks:
- ✅ All standalone tasks (projectId = null)
- ✅ All project tasks (projectId set)
- ✅ Task comments
- ✅ Task attachments
- ✅ Task audit logs

## 🚨 Troubleshooting

### Error: "type already exists"
**Solution**: This is fine! The enums might already exist. The migration uses safe creation.

### Error: "relation already exists"
**Solution**: Tables might already exist. The migration uses `IF NOT EXISTS`, so it's safe to run again.

### Error: "permission denied"
**Solution**: Make sure you're logged in as the project owner in Supabase.

## 📝 Summary

**One migration = Projects AND Tasks backed up!** 🎉

Just run `020_add_projects_tables.sql` and you're done!





