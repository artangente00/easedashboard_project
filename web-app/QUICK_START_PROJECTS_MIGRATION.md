# Quick Start: Run Projects Migration

## 🚀 3 Simple Steps

### 1. Copy the Migration
The file is already open: `web-app/supabase/migrations/020_add_projects_tables.sql`
- Select **ALL** (Cmd+A / Ctrl+A)
- Copy (Cmd+C / Ctrl+C)

### 2. Run in Supabase
1. Go to: **https://app.supabase.com** → Your Project → **SQL Editor**
2. Click **"New Query"**
3. Paste the migration SQL
4. Click **"Run"** (or press Cmd+Enter / Ctrl+Enter)

### 3. Verify Success ✅
You should see: **"Success. No rows returned"**

## Quick Verification Query

After running, verify tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('Project', 'ProjectTask', 'ProjectActivity', 'ProjectDocument', 'TaskComment', 'TaskAttachment', 'TaskAuditLog')
ORDER BY table_name;
```

Should show all 7 tables! ✅

## After Migration

Your existing project ("Testing 1") will be stored in SQL and persist across refreshes!

---

**Need help?** Let me know if you see any errors!





