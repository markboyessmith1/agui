-- Migration: Add layout column to projects table
-- Run this in Supabase SQL Editor

-- Check if the column exists first
DO $$ 
BEGIN
    -- Add layout column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'projects' 
        AND column_name = 'layout'
    ) THEN
        ALTER TABLE projects ADD COLUMN layout JSONB;
        RAISE NOTICE 'Added layout column to projects table';
    ELSE
        RAISE NOTICE 'Layout column already exists';
    END IF;
    
    -- Add index if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE tablename = 'projects'
        AND indexname = 'idx_projects_layout'
    ) THEN
        CREATE INDEX idx_projects_layout ON projects USING GIN (layout);
        RAISE NOTICE 'Added GIN index on layout column';
    ELSE
        RAISE NOTICE 'Layout index already exists';
    END IF;
END $$;

-- Reload the PostgREST schema cache
NOTIFY pgrst, 'reload schema';

-- Verify the column was added
SELECT 
    column_name, 
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'projects' 
AND column_name = 'layout';

-- Show success message
SELECT 'Migration complete! The layout column has been added.' AS status;
