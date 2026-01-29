---
name: Multiple Conversations Support
overview: Transform the application to support multiple conversations (called "projects" in the UI) with a left navigation bar listing conversations and a right-side conversation window. Conversations will be stored as agent_threads and managed through routing.
todos:
  - id: create-conversations-hook
    content: Create useConversations hook for managing agent_threads (CRUD operations, org-scoped fetching)
    status: completed
  - id: update-routing
    content: Add /projects/:threadId route and update App.tsx routing structure
    status: completed
  - id: transform-nav-panel
    content: Replace ChatNavPanel with conversation list UI showing projects/conversations
    status: completed
  - id: update-dashboard
    content: Update Dashboard to extract threadId from route params and pass to ChatInterface
    status: completed
  - id: update-chat-interface
    content: Make ChatInterface threadId required and handle thread creation on first message
    status: completed
  - id: create-empty-state
    content: Create EmptyConversationState component for when no conversation selected
    status: completed
  - id: update-agent-routes
    content: Ensure agent routes create/update agent_threads records properly
    status: completed
  - id: add-title-generation
    content: Implement conversation title generation from first message
    status: completed
isProject: false
---

# Multiple Conversations Support

## Overview

Transform the application to support multiple conversations with a left navigation sidebar showing conversations (labeled as "projects" in the UI) and a right-side conversation window. Each conversation maps to an `agent_threads` record in the database.

## Current State

- `ChatNavPanel` currently shows Dashboard/Settings navigation
- `Dashboard` renders `ChatNavPanel` on left and `ChatInterface` on right
- `ChatInterface` accepts optional `threadId` prop (defaults to 'default')
- `agent_threads` table exists with fields: `id`, `org_id`, `created_by`, `title`, `created_at`
- No UI for managing multiple conversations
- No routing for conversation selection

## Implementation Plan

### 1. Create Conversation Management Hook (`src/hooks/useConversations.ts`)

Create a new hook similar to `useProjects` that:

- Fetches `agent_threads` for the active organization
- Provides CRUD operations (create, read, update, delete)
- Generates conversation titles from first message if not set
- Orders conversations by most recent activity

**Key functions:**

- `fetchConversations()` - Load threads for active org
- `createConversation(title?: string)` - Create new thread
- `updateConversation(threadId, updates)` - Update thread title/metadata
- `deleteConversation(threadId)` - Delete thread
- `getConversation(threadId)` - Get single conversation

### 2. Update Routing (`src/App.tsx`)

Add new route structure:

- `/` - Redirects to first conversation or shows empty state
- `/projects/:threadId` - Shows specific conversation
- `/settings` - Keep existing settings route

**Changes:**

- Add route parameter for threadId
- Update Dashboard route to handle threadId parameter
- Add redirect logic for root path

### 3. Transform ChatNavPanel (`src/components/layout/ChatNavPanel.tsx`)

Replace current navigation with conversation list:

**New structure:**

- Header: "Projects" title
- List of conversations (from `useConversations`)
- Each item shows:
  - Conversation title (or "New Conversation" if no title)
  - Last activity timestamp
  - Active state highlighting
- "New Project" button at top
- OrgSwitcher remains at bottom

**Features:**

- Click conversation to navigate to `/projects/:threadId`
- Active conversation highlighted
- Loading states
- Empty state when no conversations

### 4. Update Dashboard (`src/pages/Dashboard.tsx`)

Modify to:

- Extract `threadId` from route params (`useParams`)
- Pass `threadId` to `ChatInterface`
- Handle case when no threadId (show empty state or create new)
- Handle case when threadId doesn't exist (404 or redirect)

**Structure:**

```tsx
<ChatNavPanel />
<div className="flex-1">
  {threadId ? (
    <ChatInterface threadId={threadId} />
  ) : (
    <EmptyState onNewConversation={handleNewConversation} />
  )}
</div>
```

### 5. Update ChatInterface (`src/components/chat/ChatInterface.tsx`)

Ensure it properly handles:

- `threadId` prop (required, not optional)
- Creates new thread if needed when sending first message
- Updates thread title based on first user message
- Proper cleanup when switching conversations

### 6. Create Conversation Title Generation

When creating or updating conversations:

- Extract title from first user message (first 50 chars)
- Fallback to "New Conversation" if no message
- Allow manual title editing later

### 7. Add Empty State Component (`src/components/chat/EmptyConversationState.tsx`)

Create component for when no conversation is selected:

- Welcome message
- "Start New Project" button
- Recent conversations list (optional)

### 8. Update Agent Thread Creation (`agent/src/routes/agui.ts`)

Ensure agent route:

- Creates `agent_threads` record when thread doesn't exist
- Links messages to correct thread_id
- Updates thread title from first message

### 9. Database Considerations

Verify `agent_threads` table has:

- Proper RLS policies for org-scoped access
- Indexes for performance
- `title` field nullable (can be generated)

### 10. State Management

Ensure:

- `useSurfaces` hook properly scopes surfaces by threadId
- CopilotKit agent context uses correct threadId
- No state leakage between conversations

## File Changes Summary

**New files:**

- `src/hooks/useConversations.ts` - Conversation management hook
- `src/components/chat/EmptyConversationState.tsx` - Empty state component

**Modified files:**

- `src/App.tsx` - Add routing for `/projects/:threadId`
- `src/components/layout/ChatNavPanel.tsx` - Replace with conversation list
- `src/pages/Dashboard.tsx` - Extract threadId from route, pass to ChatInterface
- `src/components/chat/ChatInterface.tsx` - Make threadId required, handle thread creation
- `agent/src/routes/agu