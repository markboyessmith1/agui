-- Reload Supabase PostgREST Schema Cache
-- 
-- Run this in the Supabase SQL Editor after making schema changes
-- (adding/removing columns, tables, views, functions, etc.)
--
-- This tells PostgREST to reload its schema cache so it recognizes
-- the new 'layout' column in the 'projects' table.

NOTIFY pgrst, 'reload schema';

-- Verify the layout column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'projects' 
AND column_name = 'layout';

-- If the above query returns a row, the column exists in the database
-- and PostgREST should now recognize it after the NOTIFY command.
