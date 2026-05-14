-- SQL to create the ServiceFees table in Supabase
-- Run this in Supabase SQL Editor

-- Create the service_fees table
CREATE TABLE IF NOT EXISTS "ServiceFees" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "service_id" TEXT NOT NULL,
  "state_code" VARCHAR(2) NOT NULL,
  "fee" DECIMAL(10, 2) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create unique constraint on service_id and state_code
CREATE UNIQUE INDEX IF NOT EXISTS "idx_service_fees_unique" ON "ServiceFees"("service_id", "state_code");

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS "idx_service_fees_service_id" ON "ServiceFees"("service_id");
CREATE INDEX IF NOT EXISTS "idx_service_fees_state_code" ON "ServiceFees"("state_code");

-- Verify the table was created (optional - you can run this to check)
-- SELECT column_name, data_type, column_default 
-- FROM information_schema.columns 
-- WHERE table_name = 'ServiceFees';
