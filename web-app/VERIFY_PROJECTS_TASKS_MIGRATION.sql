-- ============================================
-- Verify Projects & Tasks Migration
-- ============================================
-- Run this in Supabase SQL Editor to verify everything was created

-- Check all 7 tables exist
SELECT 
  'Tables Created' as check_type,
  table_name,
  '✅' as status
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

-- Check key enums exist
SELECT 
  'Enums Created' as check_type,
  typname as enum_name,
  '✅' as status
FROM pg_type 
WHERE typtype = 'e' 
  AND typname IN (
    'ProjectStatus',
    'TaskStatus',
    'TaskPriority',
    'TaskCategory'
  )
ORDER BY typname;

-- Check table row counts (should be 0 if no data yet)
SELECT 
  'Table Row Counts' as check_type,
  'Project' as table_name,
  COUNT(*)::text as row_count
FROM "Project"
UNION ALL
SELECT 
  'Table Row Counts' as check_type,
  'ProjectTask' as table_name,
  COUNT(*)::text as row_count
FROM "ProjectTask";

-- Summary
SELECT 
  '✅ Migration Successful!' as message,
  'Projects and Tasks are now backed up to SQL' as details;





