# Project-Based Architecture - Implementation Notes

## Overview

This implementation supports a **Project-based architecture** where Projects are wrapper containers that hold:
1. A unique chat thread (conversation)
2. Any number of artifacts (canvas, document, dashboard, data table, etc.)

Each project maintains its own independent conversation thread and can contain multiple artifacts/surfaces for different types of work.

## Architecture

### Project Structure

Projects are the top-level container that wrap:
- **Chat Thread**: A unique conversation thread managed by LangGraph/CopilotKit
- **Artifacts**: Multiple surfaces (canvas, document, dashboard, data table) that belong to the project

### Data Model

```typescript
interface Project {
  id: string;              // Project ID (used in routes)
  threadId: string;        // Unique chat thread ID (for LangGraph checkpointing)
  title: string | null;    // Project title (auto-generated or user-defined)
  org_id: string;          // Organization ID (currently mock)
  created_by: string;      // User ID (currently mock)
  created_at: string;      // ISO timestamp
  updated_at?: string;     // ISO timestamp (optional)
  artifacts: Artifact[];    // Array of artifacts/surfaces
}

interface Artifact {
  id: string;              // Artifact ID
  projectId: string;       // Reference to parent project
  type: ArtifactType;      // 'canvas' | 'document' | 'dashboard' | 'data_table'
  title: string;           // Artifact title
  data: any;               // Type-specific data
  layout?: LayoutConfig;   // Position, size, visibility settings
  created_at: string;      // ISO timestamp
  updated_at?: string;     // ISO timestamp (optional)
}
```

## What Was Implemented

### 1. Type Definitions

**File**: `apps/web/src/types/projects.ts`
- `Project` interface - Container for thread and artifacts
- `Artifact` interface - Surface/artifact types
- `ArtifactType` type union - Supported artifact types
- `LayoutConfig` interface - Layout configuration for artifacts

**File**: `apps/web/src/types/conversations.ts`
- Deprecated `AgentThread` type (kept for migration)
- Old data structure migrated to Project format

### 2. Project Management Hook

**File**: `apps/web/src/hooks/useProjects.ts`
- Provides CRUD operations for Projects:
  - `fetchProjects()` - Load projects for active org from localStorage
  - `createProject(title?)` - Create new project with threadId and empty artifacts array
  - `updateProject(projectId, updates)` - Update project metadata
  - `deleteProject(projectId)` - Delete project
  - `getProject(projectId)` - Get single project
- Includes automatic migration from old `agent_threads` format
- Generates both `project.id` and `project.threadId` when creating projects

### 3. Artifact Management Hook

**File**: `apps/web/src/hooks/useArtifacts.ts`
- Provides CRUD operations for artifacts within a project:
  - `createArtifact(type, title, data?)` - Create new artifact
  - `updateArtifact(artifactId, updates)` - Update artifact
  - `deleteArtifact(artifactId)` - Delete artifact
  - `getArtifact(artifactId)` - Get single artifact
- Artifacts are stored nested within the Project object
- Filtered by `projectId`

### 4. Routing Structure

- Updated `/apps/web/src/app/page.tsx` - Redirects to first project or `/projects/new`
- Created `/apps/web/src/app/projects/[projectId]/page.tsx` - Main project page (renamed from `[threadId]`)
- Updated `/apps/web/src/app/projects/new/page.tsx` - New project creation page
- Route parameter changed from `threadId` to `projectId`

### 5. Components

#### ChatNavPanel (`/apps/web/src/components/layout/ChatNavPanel.tsx`)
- Updated to use `useProjects` hook
- Displays list of projects (not conversations)
- Navigation uses `project.id` instead of `threadId`

#### ChatInterface (`/apps/web/src/components/chat/ChatInterface.tsx`)
- Updated to accept `projectId` prop instead of `threadId`
- Extracts `threadId` from project: `project.threadId`
- Passes `threadId` to `useCoAgent` hook for LangGraph checkpointing
- Each project maintains its own independent conversation state

#### EmptyConversationState (`/apps/web/src/components/chat/EmptyConversationState.tsx`)
- Shown when no project is selected
- "New Project" button to create a project

## Storage Details

### LocalStorage Structure

- **Storage Key**: `projects` (migrated from `agent_threads`)
- **Format**: JSON array of `Project` objects
- **Migration**: Automatic migration from old `agent_threads` format on first load
- **Filtering**: Projects are filtered by `org_id` when fetching (using mock org_id for now)

### Data Migration

When the app loads:
1. Checks for old `agent_threads` data in localStorage
2. If found, migrates each `AgentThread` to `Project` format:
   - `AgentThread.id` → `Project.threadId`
   - Generates new `Project.id`
   - Initializes `artifacts: []`
3. Saves migrated data to `projects` key
4. Removes old `agent_threads` data after migration

### Thread ID Management

- `Project.threadId` is the unique identifier for the LangGraph conversation thread
- This threadId is passed to `useCoAgent` for checkpointing
- Each project has exactly one threadId
- ThreadId is generated when project is created (separate from project.id)

### Artifact Storage

- Artifacts are stored nested within the Project object (`project.artifacts`)
- Each artifact references its parent project via `artifact.projectId`
- Artifacts can be managed through the `useArtifacts` hook

## Current Limitations

1. **Mock Organization/User IDs**: Currently using `MOCK_ORG_ID` and `MOCK_USER_ID` constants. In production, these should come from authentication context.

2. **LocalStorage Only**: Data is stored only in the browser's localStorage. This means:
   - Data is not synced across devices
   - Data is lost if localStorage is cleared
   - No server-side persistence

3. **Artifact Management**: Artifact CRUD operations are implemented but UI for managing artifacts is not yet built.

4. **Title Generation**: Project titles are generated from the first 50 characters of the first user message. More sophisticated title generation could be added.

5. **Storage Quota**: localStorage has a ~5-10MB limit. If exceeded, users will see an error message.

## Next Steps

1. Integrate with authentication system to get real `org_id` and `user_id`
2. Build UI for artifact management (create, view, edit, delete artifacts)
3. Implement artifact rendering components (canvas, document, dashboard, data table)
4. Add project title editing
5. Add search/filter functionality for projects
6. Add project archiving
7. Improve error handling and loading states
8. Add optimistic updates for better UX
9. Consider migrating to a backend database when needed for multi-device sync

## Testing

To test the implementation:

1. Run `pnpm dev` to start the development servers
2. Navigate to `http://localhost:3000`
3. Create a new project and send messages
4. Verify that:
   - Projects appear in the sidebar
   - Titles are generated from first message
   - Switching between projects works
   - Each project maintains its own conversation thread
   - Thread state persists across page refreshes
   - Data persists after closing and reopening the browser
   - Migration from old format works correctly

## Migration Notes

### From Old Architecture

The codebase was migrated from a thread-based architecture to a project-based architecture:

**Before**:
- `AgentThread` was both the thread and the "project"
- Route used `[threadId]` parameter
- Hook was `useConversations`

**After**:
- `Project` contains `threadId` and `artifacts`
- Route uses `[projectId]` parameter
- Hook is `useProjects`
- Old data is automatically migrated on first load

### Future Database Migration

If migrating from localStorage to a backend database:

1. The `Project` and `Artifact` interfaces remain the same
2. Update `useProjects` hook to use API calls instead of localStorage
3. Update `useArtifacts` hook to use API calls
4. Add a migration script to export localStorage data and import to database
5. Update error handling for network errors instead of quota errors
