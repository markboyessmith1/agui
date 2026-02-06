# Project Metadata Configuration Feature

## Overview

This feature enables the AI agent to automatically configure project metadata (title, description, and artifact ordering) during project setup, providing better organization and context for workspaces.

## Changes Made

### 1. Database Schema

**New Column**: `artifact_order` added to `projects` table

```sql
-- Migration file: add-artifact-order-migration.sql
ALTER TABLE projects
ADD COLUMN artifact_order text[] DEFAULT NULL;
```

**Purpose**: Stores an ordered array of artifact IDs to control display order in navigation (most important/frequently used artifacts first).

### 2. Type Definitions

**Updated**: `apps/web/src/types/projects.ts`

```typescript
export interface Project {
  id: string;
  threadId: string;
  title: string | null;
  description?: string | null;        // Now documented as AI-configured
  artifact_order?: string[];          // NEW: Ordered artifact IDs
  org_id: string;
  created_by: string;
  created_at: string;
  updated_at?: string;
  artifacts: Artifact[];
  layout?: LayoutPane;
}
```

### 3. Frontend Tool

**New Tool**: `configureProjectMetadata` in `apps/web/src/components/chat/ChatInterface.tsx`

```typescript
useFrontendTool({
  name: "configureProjectMetadata",
  description: "Configure project metadata including title, description, and artifact display order. IMPORTANT: You should proactively call this during initial project setup to set appropriate title and description based on user's goals.",
  parameters: [
    {
      name: "title",
      type: "string",
      description: "Project title that clearly describes the project's purpose",
      required: false,
    },
    {
      name: "description",
      type: "string",
      description: "Project description providing context and goals",
      required: false,
    },
    {
      name: "artifactOrder",
      type: "string[]",
      description: "Ordered array of artifact IDs to control display order",
      required: false,
    },
  ],
  handler: async ({ title, description, artifactOrder }) => {
    // Updates project metadata via useProjects hook
    const updates: Partial<Project> = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (artifactOrder !== undefined) updates.artifact_order = artifactOrder;
    
    const success = await updateProject(projectId, updates);
    return { success, projectId, title, description, artifactOrder };
  },
});
```

### 4. Agent Instructions

**Updated**: `apps/agent/src/agent.ts` system prompt

Added **MANDATORY PROJECT SETUP PROTOCOL** section:

```
⚠️ CRITICAL: When starting any new project or workspace setup, you MUST:
1. Analyze the user's stated goals, project type, and intended use
2. Call configureProjectMetadata with:
   - title: Clear, descriptive title reflecting the project's purpose
   - description: Concise description of project goals and context (1-2 sentences)
3. This should happen automatically during initial setup conversations
4. If the project already has a title, you can skip this step
```

**Examples provided in prompt:**
- User: "Let's plan our product roadmap" → `configureProjectMetadata({title: "Product Roadmap Planning", description: "Strategic planning and prioritization for upcoming product features and releases"})`
- User: "I need to organize our team onboarding" → `configureProjectMetadata({title: "Team Onboarding Hub", description: "Centralized workspace for new team member onboarding process, documentation, and task tracking"})`

### 5. Project Management Hook

**Updated**: `apps/web/src/hooks/useProjects.ts`

- Added `artifact_order` to database transformation logic
- Added `artifact_order` to update mutation logic
- Updated `updateProject` to handle `artifact_order` field

### 6. Documentation

**Updated**: `.cursorrules` file

- Updated Project interface documentation
- Added "Project Metadata Configuration" section under "AI-First Development Convention"
- Added `configureProjectMetadata` to list of required tools
- Documented automatic project setup protocol

## Usage

### For AI Agent

The agent will automatically call `configureProjectMetadata` when:
- A new project is being set up
- The user mentions project goals, planning needs, or workspace organization
- The project doesn't already have a title

Example conversation flow:
```
User: "I need to plan our 2027 product roadmap"
Agent: [Internally calls configureProjectMetadata({
  title: "2027 Product Roadmap",
  description: "Planning and tracking our product roadmap for 2027, including feature priorities and timelines"
})]
Agent: "Let me set up your roadmap planning workspace with some suggested artifacts:" [calls suggestArtifacts]
```

### For Developers

To manually update project metadata:

```typescript
const { updateProject } = useProjects();

// Update title and description
await updateProject(projectId, {
  title: "My Project Title",
  description: "Description of project goals and context",
  artifact_order: ["artifact-1-id", "artifact-2-id", "artifact-3-id"]
});
```

## Database Migration

Run the SQL migration to add the `artifact_order` column:

```bash
# In Supabase SQL editor, run:
cat add-artifact-order-migration.sql
```

Or manually execute:
```sql
ALTER TABLE projects
ADD COLUMN artifact_order text[] DEFAULT NULL;

COMMENT ON COLUMN projects.artifact_order IS 'Ordered array of artifact IDs for controlling display order in navigation (most important/frequently used first)';
```

## Benefits

1. **Better Organization**: Projects have clear, descriptive titles and context
2. **Automatic Setup**: No manual configuration needed - AI handles it intelligently
3. **Improved Navigation**: Artifact ordering allows prioritization of important surfaces
4. **Context Preservation**: Description field captures project goals for future reference
5. **AI-First Design**: Demonstrates chat-first interface pattern where AI proactively manages workspace

## Future Enhancements

- Display project description in UI (project header, tooltips, navigation)
- Use `artifact_order` in navigation panel to sort artifacts
- Allow users to manually reorder artifacts via drag-and-drop
- Search/filter projects by description
- Generate project summaries based on metadata and artifacts
