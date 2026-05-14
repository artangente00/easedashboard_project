-- Better verification query - check all tables in public schema
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE '%consumer%'
ORDER BY table_name;

-- Also check if we can query the tables directly
SELECT COUNT(*) as consumer_complaints_count FROM consumer_complaints;
SELECT COUNT(*) as documents_count FROM consumer_complaint_documents;
SELECT COUNT(*) as logs_count FROM consumer_complaint_logs;





