-- SQL to add the archived column to ProjectTask table in Supabase
-- Run this in Supabase SQL Editor

-- Add the archived column with default value false
ALTER TABLE "ProjectTask" 
ADD COLUMN IF NOT EXISTS "archived" BOOLEAN NOT NULL DEFAULT false;

-- Create an index on the archived column for better query performance
CREATE INDEX IF NOT EXISTS "idx_project_tasks_archived" ON "ProjectTask"("archived");

-- Verify the column was added (optional - you can run this to check)
-- SELECT column_name, data_type, column_default 
-- FROM information_schema.columns 
-- WHERE table_name = 'ProjectTask' AND column_name = 'archived';
