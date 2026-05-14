-- ============================================
-- Verify MCR Document Support Migration
-- ============================================
-- Run this in Supabase SQL Editor to verify migration 068 was applied

-- 1. Check if MCR_FINANCIAL exists in enum
SELECT 
  'MCR_FINANCIAL enum value' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_enum 
      WHERE enumlabel = 'MCR_FINANCIAL' 
      AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ClientDocumentCategory')
    ) THEN '✅ EXISTS'
    ELSE '❌ MISSING - Run migration 068'
  END as status;

-- 2. Check if MCR columns exist on client_documents table
SELECT 
  c.column_name,
  c.data_type,
  '✅ EXISTS' as status
FROM information_schema.columns c
WHERE c.table_schema = 'public' 
  AND c.table_name = 'client_documents' 
  AND c.column_name IN ('mcr_period_id', 'mcr_year', 'mcr_quarter', 'document_type')
ORDER BY c.column_name;

-- Show which columns are missing (if any)
SELECT 
  'Missing Columns Check' as check_name,
  CASE 
    WHEN COUNT(*) = 4 THEN '✅ ALL COLUMNS EXIST'
    ELSE '❌ MISSING COLUMNS - Run migration 068'
  END as status,
  STRING_AGG(missing_col, ', ') as missing_columns
FROM (
  SELECT col_name as missing_col
  FROM (VALUES 
    ('mcr_period_id'),
    ('mcr_year'),
    ('mcr_quarter'),
    ('document_type')
  ) AS expected_cols(col_name)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_schema = 'public' 
      AND c.table_name = 'client_documents' 
      AND c.column_name = expected_cols.col_name
  )
) missing;

-- 3. Check if foreign key exists
SELECT 
  'mcr_period_id foreign key' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_schema = 'public'
        AND tc.table_name = 'client_documents'
        AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'mcr_period_id'
    ) THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status;

-- 4. Check if indexes exist
SELECT 
  i.indexname,
  '✅ EXISTS' as status
FROM pg_indexes i
WHERE i.schemaname = 'public' 
  AND i.tablename = 'client_documents'
  AND i.indexname IN ('idx_client_documents_mcr_period_id', 'idx_client_documents_mcr_category_period')
ORDER BY i.indexname;

