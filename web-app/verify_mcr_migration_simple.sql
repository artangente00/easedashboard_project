-- ============================================
-- Simple Verification Query for MCR Migration
-- ============================================
-- Run this in Supabase SQL Editor to verify migration 068

-- 1. Check if MCR_FINANCIAL enum value exists
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_enum 
      WHERE enumlabel = 'MCR_FINANCIAL' 
      AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ClientDocumentCategory')
    ) THEN '✅ MCR_FINANCIAL enum EXISTS'
    ELSE '❌ MCR_FINANCIAL enum MISSING - Run migration 068'
  END as status;

-- 2. Check if MCR columns exist
SELECT 
  column_name,
  data_type,
  '✅ EXISTS' as status
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'client_documents' 
  AND column_name IN ('mcr_period_id', 'mcr_year', 'mcr_quarter', 'document_type')
ORDER BY column_name;




