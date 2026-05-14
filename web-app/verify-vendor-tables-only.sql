-- ============================================
-- Step 1: Verify all vendor tables exist
-- ============================================
-- Run this query first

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





