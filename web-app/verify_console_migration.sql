-- Quick verification script for Migration 070
-- Run this in Supabase SQL Editor to verify the migration was successful

-- Check if ticket_related_records table exists
SELECT 
  'ticket_related_records table' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ticket_related_records') 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status;

-- Check if new columns were added to ticket_messages
SELECT 
  'ticket_messages.email_raw_headers' as check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'ticket_messages' AND column_name = 'email_raw_headers'
    ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status
UNION ALL
SELECT 
  'ticket_messages.email_parsed_from' as check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'ticket_messages' AND column_name = 'email_parsed_from'
    ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status
UNION ALL
SELECT 
  'ticket_messages.email_parsed_to' as check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'ticket_messages' AND column_name = 'email_parsed_to'
    ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status;

-- Check if new columns were added to ticket_sla
SELECT 
  'ticket_sla.first_response_deadline' as check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'ticket_sla' AND column_name = 'first_response_deadline'
    ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status
UNION ALL
SELECT 
  'ticket_sla.resolution_deadline' as check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'ticket_sla' AND column_name = 'resolution_deadline'
    ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status
UNION ALL
SELECT 
  'ticket_sla.time_remaining_minutes' as check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'ticket_sla' AND column_name = 'time_remaining_minutes'
    ) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status;

-- Check indexes
SELECT 
  indexname as index_name,
  '✅ EXISTS' as status
FROM pg_indexes 
WHERE tablename IN ('ticket_related_records', 'ticket_messages', 'ticket_sla', 'tickets', 'ticket_events')
  AND indexname LIKE 'idx_ticket%'
ORDER BY indexname;




