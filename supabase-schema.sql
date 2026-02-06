-- Supabase Schema for Dynamic Collaborative Surface
-- Run this SQL in your Supabase SQL Editor

-- Projects table (simplified - no FK constraints for org/user)
-- Note: After initial creation, run add-description-column-migration.sql to add 'description' column
-- Note: After initial creation, run add-artifact-order-migration.sql to add 'artifact_order' column
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID UNIQUE NOT NULL,
  title TEXT,
  description TEXT,
  artifact_order text[],
  org_id TEXT NOT NULL DEFAULT 'default-org',
  created_by TEXT NOT NULL DEFAULT 'default-user',
  layout JSONB, -- Project-level split-pane layout tree
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Artifacts table
-- Note: After initial creation, run add-kanban-artifact-type.sql migration to add 'kanban' type
CREATE TABLE artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('canvas', 'document', 'dashboard', 'data_table', 'kanban')),
  title TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  layout JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_projects_org_id ON projects(org_id);
CREATE INDEX idx_projects_created_at ON projects(created_at DESC);
CREATE INDEX idx_projects_layout ON projects USING GIN (layout);
CREATE INDEX idx_artifacts_project_id ON artifacts(project_id);

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_artifacts_updated_at BEFORE UPDATE ON artifacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Saved Layouts table (for persisting multi-pane workspace configurations)
CREATE TABLE saved_layouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  layout JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_saved_layouts_project_id ON saved_layouts(project_id);

CREATE TRIGGER update_saved_layouts_updated_at BEFORE UPDATE ON saved_layouts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
