-- Migration: Add saved_layouts table
-- Run this SQL in your Supabase SQL Editor to add saved layouts support

-- Saved Layouts table (for persisting multi-pane workspace configurations)
CREATE TABLE IF NOT EXISTS saved_layouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  layout JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster lookups by project
CREATE INDEX IF NOT EXISTS idx_saved_layouts_project_id ON saved_layouts(project_id);

-- Auto-update trigger for updated_at (only create if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_saved_layouts_updated_at'
  ) THEN
    CREATE TRIGGER update_saved_layouts_updated_at BEFORE UPDATE ON saved_layouts
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END
$$;

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
