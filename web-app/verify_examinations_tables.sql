-- Verify all examination tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'examinations',
    'exam_milestones',
    'exam_findings',
    'exam_remediations',
    'exam_remediation_documents',
    'exam_attachments'
  )
ORDER BY table_name;





