-- ============================================
-- Verify Loan Audit Migrations
-- ============================================
-- Run this in Supabase SQL Editor to check migration status

-- Check if loan_audit tables exist
SELECT 
  'loan_audit_cycles' as table_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'loan_audit_cycles'
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 
  'loan_audits',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'loan_audits'
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END
UNION ALL
SELECT 
  'loan_audit_checklist_items',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'loan_audit_checklist_items'
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END
UNION ALL
SELECT 
  'loan_audit_findings',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'loan_audit_findings'
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END
UNION ALL
SELECT 
  'closed_loans',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'closed_loans'
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END;

-- Check if configuration columns exist on clients table
SELECT 
  column_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'clients' 
    AND column_name = 'loan_audit_selection_method'
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
FROM (
  VALUES 
    ('loan_audit_selection_method'),
    ('loan_audit_fixed_count'),
    ('loan_audit_percentage'),
    ('loan_audit_auto_create_cycles')
) AS cols(column_name);

-- Check if enums exist
SELECT 
  typname as enum_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM pg_type WHERE typname = typname
  ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
FROM (
  VALUES 
    ('LoanAuditStatus'),
    ('CheckpointStatus'),
    ('LoanAuditFindingSeverity'),
    ('LoanAuditOverallResult'),
    ('LoanAuditCycleStatus'),
    ('LoanAuditClientResponseType'),
    ('LoanAuditAttachmentCategory')
) AS enums(typname);



