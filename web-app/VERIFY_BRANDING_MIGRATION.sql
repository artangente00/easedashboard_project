-- Verification queries for Branding & DBAs migration
-- Run these in Supabase SQL Editor to verify everything was created correctly

-- 1. Verify all tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('client_branding', 'client_dbas', 'client_branding_assets')
ORDER BY table_name;

-- 2. Verify logo_url column exists in client_dbas
SELECT column_name 
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'client_dbas' 
  AND column_name = 'logo_url';

-- 3. Check all columns in client_dbas table
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'client_dbas'
ORDER BY ordinal_position;

-- 4. Check all columns in client_branding table
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'client_branding'
ORDER BY ordinal_position;





