# Quick Fix: Add DBA Logo Column

## Status
The `logo_url` column is missing from the `client_dbas` table.

## Solution

Run this SQL in Supabase SQL Editor:

```sql
-- Add logo_url column to client_dbas table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'client_dbas' 
    AND column_name = 'logo_url'
  ) THEN
    ALTER TABLE "public"."client_dbas"
    ADD COLUMN "logo_url" TEXT;
    
    RAISE NOTICE 'Column logo_url added successfully';
  ELSE
    RAISE NOTICE 'Column logo_url already exists';
  END IF;
END $$;
```

## Steps

1. Go to Supabase Dashboard → SQL Editor
2. Click "New Query"
3. Copy and paste the SQL above
4. Click "Run" (or Cmd/Ctrl + Enter)
5. You should see "Success" message
6. Restart your dev server

## Verify

After running, verify with:

```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'client_dbas' 
  AND column_name = 'logo_url';
```

Should return 1 row.





