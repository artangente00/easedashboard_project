-- ============================================
-- Step 2: Check storage bucket exists
-- ============================================
-- Run this query second

SELECT 
  'BUCKET CHECK' as check_type,
  CASE 
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'vendor-documents')
    THEN '✅ Bucket exists'
    ELSE '❌ Bucket missing - Create it in Dashboard: Storage → New bucket → Name: vendor-documents'
  END as status,
  COALESCE(
    (SELECT name FROM storage.buckets WHERE name = 'vendor-documents'),
    'NOT FOUND'
  ) as bucket_name,
  COALESCE(
    (SELECT public::text FROM storage.buckets WHERE name = 'vendor-documents'),
    'N/A'
  ) as is_public;





