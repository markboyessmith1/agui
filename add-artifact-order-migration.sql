-- Add artifact_order column to projects table
-- This column stores an ordered array of artifact IDs for controlling display order in navigation

ALTER TABLE projects
ADD COLUMN artifact_order text[] DEFAULT NULL;

-- Add comment to document the column
COMMENT ON COLUMN projects.artifact_order IS 'Ordered array of artifact IDs for controlling display order in navigation (most important/frequently used first)';
