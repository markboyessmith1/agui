# Product Vision: Dynamic Collaborative Surface

## Introduction & Overview

**Dynamic Collaborative Surface** is an AI-driven platform that empowers teams to create their ideal working environment through real-time collaborative surfaces. Users interact with AI agents through a chat-first interface to create and manage multiple surface types within customizable project workspaces.

**Design Inspiration:**
- **ChatGPT**: Conversational interface, minimalism, progressive disclosure
- **Miro**: Canvas interactions, real-time collaboration, workspace flexibility
- **Attio**: Modern UI patterns and interactions
- **V7**: Clean visual design

### Core Value Proposition

- **AI-First Interface**: Chat is not a feature—it's the central hub for all interaction and collaboration
- **Real-Time Collaboration**: Powered by Liveblocks across multiple surface types
- **Project-Based Workspaces**: Persistent state and flexible layouts within project containers
- **Seamless Multi-Surface Collaboration**: Work across different surface types (canvas, documents, dashboards, data tables) within a single conversation context
- **Dynamic Environment**: The UI moulds and adjusts to meet the needs of the user/team

### AI Chat as Central Hub

Unlike traditional applications where chat is a sidebar or modal, this tool positions AI chat as the primary interface. Users interact with AI agents through natural language, and agents respond by dynamically creating and managing specialized surfaces for different types of work. The chat window maintains full conversation history, context, and state across sessions.

### AI-First Development Principle

Every user capability must be accessible through the chat interface. When a developer adds a new feature (e.g., "user can create a dashboard"), they must simultaneously expose that capability to the AI agent as a tool. This ensures:

1. **Feature Parity:** AI agents have the same capabilities as UI controls
2. **Natural Language Interface:** Users can accomplish tasks conversationally
3. **Consistency:** No "UI-only" or "chat-only" features
4. **Future-Proof:** New modalities (voice, etc.) can leverage existing tools

**Implementation:** All user-facing capabilities are exposed via CopilotKit's `useFrontendTool` hook in the chat interface component. See `AI_TOOL_DEVELOPMENT.md` for detailed guidelines on creating chat tools.

## Project-Based Architecture

Projects are the top-level concept. Users can set up multiple projects, each housing an independent topic of work and collaborative environment. Every project starts with a canvas artifact, which is the default view. The chat experience supports users in creating new artifacts like a Document, Datatable, or even another canvas. These artifacts can be dropped on the canvas and can be pinned to individual views.

Projects are the top-level container that wrap:
- **Chat Thread**: A unique conversation thread managed by LangGraph/CopilotKit (identified by `threadId`)
- **Artifacts**: Multiple surfaces (canvas, document, dashboard, data_table) that belong to the project

```typescript
// Core data model
interface Project {
  id: string;              // Project ID (used in routes: /projects/[projectId])
  threadId: string;        // Unique chat thread ID for LangGraph checkpointing
  title: string | null;    // Project title (auto-generated or user-defined)
  org_id: string;          // Organization ID
  created_by: string;      // User ID
  created_at: string;      // ISO timestamp
  updated_at?: string;     // ISO timestamp
  artifacts: Artifact[];   // Array of artifacts/surfaces
}

interface Artifact {
  id: string;              // Artifact ID (also used as Liveblocks room ID for canvas)
  projectId: string;       // Reference to parent project
  type: 'canvas' | 'document' | 'dashboard' | 'data_table';
  title: string;           // Artifact title
  data: any;               // Type-specific data
  layout?: LayoutConfig;   // Position, size, visibility settings
  created_at: string;
  updated_at?: string;
}
```

## Architecture & Protocol

### Real-Time Collaboration via Liveblocks

**Current Implementation:**
- Each canvas artifact is a separate Liveblocks room (room ID = artifact ID)
- Room storage contains `shapes` (LiveMap) for collaborative drawing
- Presence tracking for selected shapes (multi-user awareness)
- Undo/redo history support
- **Status**: Only canvas uses Liveblocks; document/dashboard/data_table are placeholders

**Liveblocks Room Pattern:**
```typescript
// Each canvas artifact gets its own Liveblocks room
<RoomProvider
  id={artifactId}  // Room ID = Artifact ID
  initialPresence={{ selectedShape: null }}
  initialStorage={{ shapes: new LiveMap() }}
>
  <ClientSideSuspense fallback={<div>Loading...</div>}>
    {() => <Whiteboard />}
  </ClientSideSuspense>
</RoomProvider>
```

### AG-UI Protocol Foundation

The application is built on the **AG-UI protocol**, a standardized communication layer that enables AI agents to compose and manage user interface surfaces dynamically. This protocol serves as the foundation for how agents create, update, and interact with different surface types.

#### Protocol-Based Communication Flow

1. **User Input**: User sends a message through the chat interface
2. **Agent Processing**: LangGraph agent processes the message and determines required actions
3. **Protocol Commands**: Agent issues AG-UI protocol commands to create/update surfaces
4. **Surface Rendering**: Frontend receives protocol commands and renders appropriate surface components
5. **State Synchronization**: Surface state is synchronized between frontend and agent backend
6. **User Interaction**: User interacts with surfaces, which can trigger additional agent actions

#### How AI Agents Compose Experiences

AI agents use the AG-UI protocol to:
- **Create Surfaces**: Instantiate new surface instances (canvas, document, dashboard, etc.)
- **Update Surfaces**: Modify surface content, configuration, and state
- **Layout Management**: Control surface positioning (inline vs. docked)
- **State Management**: Maintain and synchronize surface state across sessions
- **Multi-Surface Coordination**: Manage multiple surfaces within a single conversation context

The protocol abstracts away implementation details, allowing agents to focus on user intent while the system handles the complexity of UI composition and state management.

## Surface Types

The application supports multiple specialized surface types, each optimized for different kinds of work:

### Canvas Surface

**Purpose**: Visual and diagramming work

**Use Cases**:
- Creating flowcharts, diagrams, and visual representations
- Drawing and sketching
- Visual brainstorming and ideation
- Interactive visualizations

**Capabilities**:
- Freeform drawing and annotation
- Shape libraries and templates
- Layer management
- Export capabilities (SVG, PNG, PDF)

### Document Editing Surface

**Purpose**: Text and document creation and editing

**Use Cases**:
- Writing documents, articles, and reports
- Collaborative editing
- Markdown and rich text editing
- Code documentation

**Capabilities**:
- Rich text editing with formatting
- Markdown support
- Real-time collaboration
- Version history
- Export to multiple formats

### Dashboard Surface

**Purpose**: Data visualization and monitoring

**Use Cases**:
- Creating data dashboards
- Real-time monitoring displays
- Analytics visualization
- KPI tracking

**Capabilities**:
- Multiple chart types (line, bar, pie, etc.)
- Real-time data updates
- Customizable widgets
- Responsive layouts
- Data source integration

### Data Table Surface

**Purpose**: Structured data manipulation

**Use Cases**:
- Viewing and editing tabular data
- Data analysis and filtering
- Spreadsheet-like operations
- Data import/export

**Capabilities**:
- Sortable and filterable columns
- Inline editing
- Formula support
- Data validation
- CSV/Excel import/export

## Layout System

The application supports flexible layout configurations that adapt to user needs and workflow patterns.

### Inline Rendering

Surfaces can be embedded directly within the chat flow, appearing as part of the conversation thread. This mode is ideal for:
- Quick visualizations and previews
- Contextual information display
- Progressive disclosure of content
- Mobile and compact views

**Characteristics**:
- Surfaces appear as chat message attachments
- Scrollable within conversation flow
- Automatically sized to fit content
- Can be expanded to docked mode

### Docked Surfaces (Macro Layout System)

Surfaces can be "docked" into persistent layout positions, creating a workspace-like environment. This mode enables:
- Multi-surface collaboration
- Persistent workspace configurations
- Side-by-side comparison and editing
- Professional workflow patterns

**Layout Options**:
- **Split View**: Two surfaces side-by-side or stacked
- **Grid Layout**: Multiple surfaces in a grid arrangement
- **Tabbed Interface**: Multiple surfaces in tabs
- **Custom Layouts**: User-defined arrangements

### User-Configurable Layouts

Users can:
- **Save Layout Presets**: Create and save favorite layout configurations
- **Drag-and-Drop**: Reposition surfaces within the layout
- **Resize Panels**: Adjust surface sizes to preference
- **Toggle Visibility**: Show/hide surfaces without losing state
- **Layout Templates**: Start from pre-configured layout templates

### Layout Persistence

Layout configurations are persisted across sessions:
- Surface positions and sizes
- Visibility states
- Layout mode (inline vs. docked)
- User preferences and presets

## Persistence Model

The application maintains full continuity across sessions through comprehensive persistence of all user work and state.

### Chat Window Persistence

**Conversation History**:
- All messages are stored and retrievable
- Conversation context is maintained across sessions
- Thread-based organization (each conversation is a thread)
- Search and filtering capabilities

**Conversation Metadata**:
- Conversation titles (auto-generated or user-defined)
- Creation and modification timestamps
- Associated surfaces and resources
- Tags and organization

### Surface Configuration Persistence

**Surface State**:
- Content and editing state
- Configuration settings
- View preferences (zoom, filters, etc.)
- User customizations

**Surface Relationships**:
- Which surfaces belong to which conversations
- Surface dependencies and references
- Layout associations

### Surface Creation/Editing State Persistence

**Work-in-Progress**:
- Unsaved changes are preserved
- Auto-save functionality
- Recovery from crashes or disconnections
- Draft states for incomplete work

**Version History**:
- Track changes over time
- Ability to revert to previous versions
- Collaboration history (who changed what, when)

### Multi-Window Support

**Multiple Conversations**:
- Users can have multiple conversation windows open simultaneously
- Each window maintains independent state
- Cross-window references and linking
- Window management (minimize, maximize, close)

**Window State**:
- Window positions and sizes
- Active conversation per window
- Layout configurations per window
- User preferences for window behavior

## Technical Foundation

### Current Tech Stack

The application is built on modern, scalable technologies:

- **Frontend**: React 19 with Next.js 16 (App Router)
- **Styling**: Tailwind CSS 4
- **Real-Time**: Liveblocks (@liveblocks/client ^3.13.3, @liveblocks/react ^3.13.3)
- **AI Integration**: CopilotKit (1.50.0) for AI agent communication
- **Backend**: LangGraph for agent orchestration, LangChain for AI tooling
- **AI Model**: OpenAI GPT-4o for chat model
- **Drag-and-Drop**: @dnd-kit/core
- **Components**: Radix UI for accessible components, ShadCN for component library
- **Database**: Supabase (PostgreSQL) for persistence (planned; currently localStorage)
- **Protocol**: AG-UI protocol for surface composition
- **Monorepo**: Turborepo with pnpm workspaces
- **Apps**: `apps/web` (Next.js), `apps/agent` (LangGraph)

### How Existing Components Relate to the Vision

**Current State**:
- Basic CopilotKit integration with LangGraph agent
- Simple chat interface with CopilotSidebar
- Frontend actions and shared state support
- Generative UI capabilities (e.g., weather card, task lists)

**Evolution Path**:
- Extend CopilotKit actions to support AG-UI protocol commands
- Build surface type components (Canvas, Document, Dashboard, DataTable)
- Implement layout system with inline/docked modes
- Add persistence layer for conversations and surfaces
- Create multi-window conversation management

### Integration Points

**Agent ↔ Frontend Communication**:
- CopilotKit provides the communication layer
- AG-UI protocol commands flow through CopilotKit actions
- State synchronization via shared state and actions

**Database Schema**:
- `agent_threads`: Conversation/thread management
- Surface storage tables (to be designed)
- Layout configuration storage
- User preferences and settings

**API Routes**:
- `/api/copilotkit/route.ts`: Main agent communication endpoint
- Additional routes for surface CRUD operations
- Layout management endpoints
- Persistence and sync endpoints

## Key Architectural Principles

### 1. Protocol-Driven Design

The AG-UI protocol provides a clean abstraction layer, allowing agents to compose UI without knowing implementation details. This enables:
- Easy addition of new surface types
- Consistent behavior across surfaces
- Agent-agnostic UI composition
- Future extensibility

### 2. State as First-Class Citizen

All state (chat, surfaces, layouts) is persisted and synchronized:
- No data loss across sessions
- Collaborative editing support
- Undo/redo capabilities
- State inspection and debugging

### 3. Progressive Enhancement

The system gracefully handles:
- Different device capabilities
- Network connectivity issues
- Performance constraints
- Feature availability

### 4. User Agency

While AI agents compose experiences, users maintain full control:
- Manual surface creation and editing
- Layout customization
- Override agent decisions
- Direct manipulation of all surfaces

### 5. Dynamic and Non-Deterministic Environment

Much of the project surface is free for the user to adjust and alter to suit their needs. The UI moulds and adjusts dynamically to meet the needs of the user/team.

## Key Principles Summary

1. **Chat-First**: Chat is the primary interface, not a sidebar feature
2. **Dynamic and Non-Deterministic Environment**: The project surface adapts to user needs
3. **Real-Time First**: All surfaces should support real-time collaboration
4. **Project-Centric**: Everything belongs to a project (thread + artifacts)
5. **State Persistence**: All state must persist across sessions
6. **Minimalist UX**: Clean, intuitive, inspired by ChatGPT and Miro
7. **Protocol-Driven**: AI agents compose UI through structured communication
8. **User Agency**: Users maintain full control despite AI assistance

## Future Considerations

### Scalability

- Support for large conversations (thousands of messages)
- Efficient surface rendering for many surfaces
- Optimized database queries and indexing
- Caching strategies for frequently accessed data

### Collaboration

- Real-time multi-user collaboration
- Presence indicators
- Conflict resolution
- Permissions and access control

### Extensibility

- Plugin system for custom surface types
- Third-party integrations
- Custom agent capabilities
- API for external tools

### Performance

- Lazy loading of surfaces
- Virtual scrolling for long conversations
- Optimistic UI updates
- Background synchronization

## Conclusion

This vision document outlines a transformative approach to AI-powered collaboration, where AI agents dynamically compose user experiences through a protocol-based architecture. By positioning chat as the central interface and supporting multiple specialized surface types with flexible layouts and full persistence, the application enables a new paradigm of human-AI collaboration.

The technical foundation is in place, and the path forward involves building out the surface types, layout system, and persistence layer while maintaining the core principles of protocol-driven design, state-first architecture, and user agency.
