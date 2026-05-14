-- Quick verification: Check if the worker fields exist in the people table
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'people' 
  AND column_name IN ('worker_classification', 'is_remote_worker');

-- Expected result: 2 rows
-- Row 1: worker_classification, character varying, YES, null
-- Row 2: is_remote_worker, boolean, YES, false





