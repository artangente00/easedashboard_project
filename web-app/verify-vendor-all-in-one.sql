-- ============================================
-- Complete Vendor Management Verification
-- ============================================
-- Run this to see all checks at once

-- Check 1: Tables
SELECT 
  '1. TABLE CHECK' as verification_step,
  COUNT(*)::text as count,
  CASE 
    WHEN COUNT(*) = 5 THEN '✅ All 5 tables exist'
    ELSE '❌ Missing tables - Expected 5, found ' || COUNT(*)::text
  END as status,
  string_agg(table_name, ', ' ORDER BY table_name) as details
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'Vendor',
    'VendorContract',
    'VendorDueDiligence',
    'VendorMonitoring',
    'VendorOffboarding'
  )

UNION ALL

-- Check 2: Storage Bucket
SELECT 
  '2. BUCKET CHECK' as verification_step,
  CASE 
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'vendor-documents')
    THEN '1'
    ELSE '0'
  END as count,
  CASE 
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'vendor-documents')
    THEN '✅ Bucket exists (vendor-documents)'
    ELSE '❌ Bucket missing - Create it in Dashboard: Storage → New bucket'
  END as status,
  COALESCE(
    (SELECT 'Private: ' || (NOT public)::text FROM storage.buckets WHERE name = 'vendor-documents'),
    'NOT FOUND'
  ) as details

UNION ALL

-- Check 3: Indexes
SELECT 
  '3. INDEX CHECK' as verification_step,
  COUNT(*)::text as count,
  CASE 
    WHEN COUNT(*) >= 10 THEN '✅ All indexes created (' || COUNT(*)::text || ' total)'
    ELSE '⚠️ Some indexes may be missing (' || COUNT(*)::text || ' found)'
  END as status,
  'Indexes on vendor tables' as details
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('Vendor', 'VendorContract', 'VendorDueDiligence', 'VendorMonitoring', 'VendorOffboarding');

