-- ============================================
-- Step 3: Count indexes
-- ============================================
-- Run this query third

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





