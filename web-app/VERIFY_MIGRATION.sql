-- Verify parentTaskId column exists
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'ProjectTask'
  AND column_name IN ('parentTaskId', 'order', 'phase')
ORDER BY column_name;
