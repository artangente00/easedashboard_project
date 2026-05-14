-- Quick verification query for Consumer Complaint Tracker tables
-- Run this in Supabase SQL Editor to check if tables exist

-- Check if consumer_complaints table exists
SELECT 
  'consumer_complaints' as table_name,
  COUNT(*) as row_count
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'consumer_complaints';

-- Check if consumer_complaint_documents table exists
SELECT 
  'consumer_complaint_documents' as table_name,
  COUNT(*) as row_count
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'consumer_complaint_documents';

-- Check if consumer_complaint_logs table exists
SELECT 
  'consumer_complaint_logs' as table_name,
  COUNT(*) as row_count
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'consumer_complaint_logs';

-- If all three return 1, the tables exist!





