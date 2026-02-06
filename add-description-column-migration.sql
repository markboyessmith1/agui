-- Add description column to projects table
-- This column stores a text description of the project

ALTER TABLE projects
ADD COLUMN description TEXT DEFAULT NULL;

-- Add comment to document the column
COMMENT ON COLUMN projects.description IS 'Text description of the project, explaining its purpose and goals';
