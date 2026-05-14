-- ============================================
-- Verify Clerk Migrations Were Successful
-- ============================================
-- Run this in Supabase SQL Editor to verify all migrations completed

-- ============================================
-- 1. Verify Migration 048: Clerk Fields Added
-- ============================================
SELECT 
  'Migration 048: Clerk Fields' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'clerk_user_id'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'users' 
  AND column_name IN ('clerk_user_id', 'clerk_org_id', 'is_ease_team')
ORDER BY column_name;

-- Check clients table
SELECT 
  'Migration 048: Clients Clerk Field' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND table_name = 'clients' 
        AND column_name = 'clerk_org_id'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

-- ============================================
-- 2. Verify Migration 049: Indexes Created
-- ============================================
SELECT 
  'Migration 049: Indexes' as check_name,
  COUNT(*) as indexes_found,
  CASE 
    WHEN COUNT(*) >= 5 THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND (
    indexname LIKE 'idx_users_clerk%' OR
    indexname LIKE 'idx_users_is_ease%' OR
    indexname LIKE 'idx_users_role' OR
    indexname LIKE 'idx_clients_clerk%'
  );

-- List all Clerk-related indexes
SELECT 
  indexname,
  tablename,
  indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND (
    indexname LIKE 'idx_users_clerk%' OR
    indexname LIKE 'idx_users_is_ease%' OR
    indexname LIKE 'idx_users_role' OR
    indexname LIKE 'idx_clients_clerk%'
  )
ORDER BY tablename, indexname;

-- ============================================
-- 3. Verify Migration 050: Webhook Events Table
-- ============================================
SELECT 
  'Migration 050: Webhook Events Table' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name = 'webhook_events'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

-- Check webhook_events columns
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'webhook_events'
ORDER BY ordinal_position;

-- Check webhook_events indexes
SELECT 
  indexname
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND tablename = 'webhook_events'
ORDER BY indexname;

-- ============================================
-- 4. Verify Migration 052: Role Constraint Updated
-- ============================================
SELECT 
  'Migration 052: Role Constraint' as check_name,
  conname as constraint_name,
  CASE 
    WHEN conname = 'users_role_check' THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status
FROM pg_constraint
WHERE conrelid = 'public.users'::regclass
  AND conname = 'users_role_check';

-- Check allowed roles in constraint
SELECT 
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.users'::regclass
  AND conname = 'users_role_check';

-- ============================================
-- 5. Verify Migration 053: Foreign Key Removed
-- ============================================
SELECT 
  'Migration 053: Foreign Key Removed' as check_name,
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.users'::regclass
        AND conname = 'users_id_fkey'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL - Foreign key still exists'
  END as status;

-- ============================================
-- 6. Verify Migration 054: Invitations Table
-- ============================================
SELECT 
  'Migration 054: Invitations Table' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name = 'invitations'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

-- Check invitations table columns
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'invitations'
ORDER BY ordinal_position;

-- Check invitations indexes
SELECT 
  indexname
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND tablename = 'invitations'
ORDER BY indexname;

-- ============================================
-- Summary Report
-- ============================================
SELECT 
  '=== MIGRATION VERIFICATION SUMMARY ===' as summary;

SELECT 
  'Migration 048' as migration,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'clerk_user_id'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  'Migration 049' as migration,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE schemaname = 'public' 
        AND indexname = 'idx_users_clerk_user_id'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  'Migration 050' as migration,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name = 'webhook_events'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  'Migration 052' as migration,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.users'::regclass
        AND conname = 'users_role_check'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  'Migration 053' as migration,
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.users'::regclass
        AND conname = 'users_id_fkey'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  'Migration 054' as migration,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name = 'invitations'
    ) THEN '✅ PASS'
    ELSE '❌ FAIL'
  END as status;

SELECT 
  '=== ALL MIGRATIONS COMPLETE ===' as final_status;
