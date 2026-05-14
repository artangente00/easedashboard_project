-- ============================================
-- Add Task Nesting Support
-- ============================================
-- This migration adds parent-child relationships, ordering, and workflow phases to tasks
-- Run this in your Supabase SQL Editor: https://app.supabase.com/project/_/sql

-- ============================================
-- Add Task Nesting Columns
-- ============================================

-- Add parentTaskId column (self-referential foreign key)
ALTER TABLE "public"."ProjectTask"
ADD COLUMN IF NOT EXISTS "parentTaskId" TEXT;

-- Add order column for task ordering within parent
ALTER TABLE "public"."ProjectTask"
ADD COLUMN IF NOT EXISTS "order" INTEGER NOT NULL DEFAULT 0;

-- Add phase column for workflow grouping
ALTER TABLE "public"."ProjectTask"
ADD COLUMN IF NOT EXISTS "phase" TEXT;

-- ============================================
-- Add Foreign Key Constraint
-- ============================================

-- Add self-referential foreign key for parent-child relationship
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'ProjectTask_parentTaskId_fkey'
  ) THEN
    ALTER TABLE "public"."ProjectTask"
    ADD CONSTRAINT "ProjectTask_parentTaskId_fkey" 
    FOREIGN KEY ("parentTaskId") 
    REFERENCES "public"."ProjectTask"("id") 
    ON DELETE CASCADE 
    ON UPDATE NO ACTION;
  END IF;
END $$;

-- ============================================
-- Create Indexes
-- ============================================

CREATE INDEX IF NOT EXISTS "idx_project_tasks_parent_id" ON "public"."ProjectTask"("parentTaskId");
CREATE INDEX IF NOT EXISTS "idx_project_tasks_phase" ON "public"."ProjectTask"("phase");

-- ============================================
-- Set Default Values for Existing Tasks
-- ============================================

-- Ensure all existing tasks have null parentTaskId and order = 0
UPDATE "public"."ProjectTask"
SET 
  "parentTaskId" = NULL,
  "order" = 0
WHERE "parentTaskId" IS NULL AND "order" IS NULL;

-- ============================================
-- Migration Complete
-- ============================================




