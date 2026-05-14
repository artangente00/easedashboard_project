-- ============================================
-- Vendor Management Setup Verification
-- ============================================
-- Run this in Supabase SQL Editor to verify everything is set up correctly

-- Step 1: Verify all vendor tables exist
SELECT 
  'TABLE CHECK' as check_type,
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'Vendor',
    'VendorContract',
    'VendorDueDiligence',
    'VendorMonitoring',
    'VendorOffboarding'
  )
ORDER BY table_name;

-- Step 2: Check storage bucket exists
SELECT 
  'BUCKET CHECK' as check_type,
  CASE 
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'vendor-documents')
    THEN '✅ Bucket exists'
    ELSE '❌ Bucket missing - Create it in Dashboard: Storage → New bucket → Name: vendor-documents'
  END as status,
  name as bucket_name,
  public as is_public
FROM storage.buckets
WHERE name = 'vendor-documents';

-- Step 3: Count indexes (should have several indexes created)
SELECT 
  'INDEX CHECK' as check_type,
  COUNT(*) as index_count,
  CASE 
    WHEN COUNT(*) >= 10 THEN '✅ All indexes created'
    ELSE '⚠️ Some indexes may be missing'
  END as status
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('Vendor', 'VendorContract', 'VendorDueDiligence', 'VendorMonitoring', 'VendorOffboarding');

-- Expected Results:
-- ✅ 5 tables should exist
-- ✅ 1 bucket should exist (vendor-documents, private)
-- ✅ Multiple indexes should be created





