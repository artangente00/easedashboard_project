-- ============================================
-- Compliance Huddle Setup Verification
-- ============================================
-- Run this in Supabase SQL Editor to verify everything is set up correctly

-- Check 1: Verify all Compliance Huddle tables exist
SELECT 
  'Tables Check' AS check_type,
  table_name,
  CASE 
    WHEN table_name IN (
      'compliance_huddle_meetings',
      'compliance_huddle_agenda_topics',
      'compliance_huddle_action_items',
      'compliance_huddle_linked_items',
      'compliance_huddle_attachments',
      'fireflies_unmatched_meetings'
    ) THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END AS status
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'compliance_huddle_meetings',
    'compliance_huddle_agenda_topics',
    'compliance_huddle_action_items',
    'compliance_huddle_linked_items',
    'compliance_huddle_attachments',
    'fireflies_unmatched_meetings'
  )
ORDER BY table_name;

-- Check 2: Verify storage bucket exists
SELECT 
  'Storage Bucket Check' AS check_type,
  id AS bucket_name,
  CASE 
    WHEN id = 'compliance-huddle-attachments' THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END AS status,
  public AS is_public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE id = 'compliance-huddle-attachments';

-- Check 3: Verify storage policies exist
SELECT 
  'Storage Policies Check' AS check_type,
  policyname AS policy_name,
  '✅ EXISTS' AS status,
  cmd AS operation_type
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%compliance huddle%'
ORDER BY policyname;

-- Check 4: Count policies (should be 4)
SELECT 
  'Policy Count Check' AS check_type,
  COUNT(*) AS policy_count,
  CASE 
    WHEN COUNT(*) = 4 THEN '✅ CORRECT (4 policies found)'
    ELSE '❌ INCORRECT (expected 4, found ' || COUNT(*) || ')'
  END AS status
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%compliance huddle%';

-- Check 5: Verify table structures (column counts)
SELECT 
  'Table Structure Check' AS check_type,
  table_name,
  COUNT(*) AS column_count,
  CASE 
    WHEN table_name = 'compliance_huddle_meetings' AND COUNT(*) >= 10 THEN '✅ OK'
    WHEN table_name = 'compliance_huddle_agenda_topics' AND COUNT(*) >= 5 THEN '✅ OK'
    WHEN table_name = 'compliance_huddle_action_items' AND COUNT(*) >= 6 THEN '✅ OK'
    WHEN table_name = 'compliance_huddle_linked_items' AND COUNT(*) >= 5 THEN '✅ OK'
    WHEN table_name = 'compliance_huddle_attachments' AND COUNT(*) >= 6 THEN '✅ OK'
    WHEN table_name = 'fireflies_unmatched_meetings' AND COUNT(*) >= 5 THEN '✅ OK'
    ELSE '⚠️ CHECK'
  END AS status
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'compliance_huddle_meetings',
    'compliance_huddle_agenda_topics',
    'compliance_huddle_action_items',
    'compliance_huddle_linked_items',
    'compliance_huddle_attachments',
    'fireflies_unmatched_meetings'
  )
GROUP BY table_name
ORDER BY table_name;

-- Check 6: Verify foreign key relationships exist
SELECT 
  'Foreign Keys Check' AS check_type,
  tc.table_name AS table_name,
  kcu.column_name AS column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  '✅ EXISTS' AS status
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND (tc.table_name LIKE 'compliance_huddle%' OR tc.table_name = 'fireflies_unmatched_meetings')
ORDER BY tc.table_name, kcu.column_name;

-- Check 7: Verify indexes exist on key columns
SELECT 
  'Indexes Check' AS check_type,
  tablename AS table_name,
  indexname AS index_name,
  '✅ EXISTS' AS status
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'compliance_huddle_meetings',
    'compliance_huddle_agenda_topics',
    'compliance_huddle_action_items',
    'compliance_huddle_linked_items',
    'compliance_huddle_attachments',
    'fireflies_unmatched_meetings'
  )
ORDER BY tablename, indexname;

-- Summary: Overall status
SELECT 
  '🎉 SETUP SUMMARY' AS summary,
  (SELECT COUNT(*) FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN (
     'compliance_huddle_meetings',
     'compliance_huddle_agenda_topics',
     'compliance_huddle_action_items',
     'compliance_huddle_linked_items',
     'compliance_huddle_attachments',
     'fireflies_unmatched_meetings'
   )) AS tables_found,
  (SELECT COUNT(*) FROM storage.buckets WHERE id = 'compliance-huddle-attachments') AS bucket_found,
  (SELECT COUNT(*) FROM pg_policies 
   WHERE schemaname = 'storage' 
   AND tablename = 'objects' 
   AND policyname LIKE '%compliance huddle%') AS policies_found,
  CASE 
    WHEN (SELECT COUNT(*) FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name IN (
            'compliance_huddle_meetings',
            'compliance_huddle_agenda_topics',
            'compliance_huddle_action_items',
            'compliance_huddle_linked_items',
            'compliance_huddle_attachments',
            'fireflies_unmatched_meetings'
          )) = 6
      AND (SELECT COUNT(*) FROM storage.buckets WHERE id = 'compliance-huddle-attachments') = 1
      AND (SELECT COUNT(*) FROM pg_policies 
           WHERE schemaname = 'storage' 
           AND tablename = 'objects' 
           AND policyname LIKE '%compliance huddle%') = 4
    THEN '✅ ALL SETUP COMPLETE!'
    ELSE '❌ SOME COMPONENTS MISSING - CHECK ABOVE'
  END AS overall_status;

