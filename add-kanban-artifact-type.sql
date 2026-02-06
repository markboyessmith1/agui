-- Migration: Add kanban artifact type
-- Description: Add 'kanban' to the allowed artifact types in the artifacts table constraint
-- Date: 2026-02-04

-- Drop existing constraint if it exists
ALTER TABLE artifacts DROP CONSTRAINT IF EXISTS artifacts_type_check;

-- Add new constraint with kanban included
ALTER TABLE artifacts ADD CONSTRAINT artifacts_type_check 
  CHECK (type IN ('canvas', 'document', 'dashboard', 'data_table', 'kanban'));

-- Verify the constraint was added
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'artifacts'::regclass 
  AND conname = 'artifacts_type_check';
