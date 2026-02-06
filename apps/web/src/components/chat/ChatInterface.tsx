"use client";

import { CopilotChat } from "@copilotkit/react-ui";
import { useCoAgent, useCopilotContext, useFrontendTool } from "@copilotkit/react-core";
import { useEffect, useState, useRef } from "react";
import { useProjects } from "@/hooks/useProjects";
import { useArtifacts } from "@/hooks/useArtifacts";
import { useSavedLayouts } from "@/hooks/useSavedLayouts";
import { Canvas } from "@/components/canvas/Canvas";
import { Document } from "@/components/document/Document";
import { DashboardView } from "@/components/canvas/DashboardView";
import { DataTableView } from "@/components/canvas/DataTableView";
import { KanbanView } from "@/components/kanban/KanbanView";
import { ArtifactSuggestions } from "./ArtifactSuggestions";
import { ArtifactType, Project } from "@/types/projects";

interface ChatInterfaceProps {
  projectId: string;
  onReady?: () => void;
  initialPrompt?: string; // Initial prompt to auto-submit (transient, not persisted)
}

export function ChatInterface({ projectId, onReady, initialPrompt }: ChatInterfaceProps) {
  const { updateProject, getProject, deleteProject, createProject, updateProjectLayout, loading } = useProjects();
  const { createArtifact, updateArtifact, deleteArtifact, getArtifact } = useArtifacts(projectId);
  const { savedLayouts, createSavedLayout, getSavedLayout, deleteSavedLayout } = useSavedLayouts(projectId);
  const [titleGenerated, setTitleGenerated] = useState(false);
  const previousMessageCountRef = useRef(0);
  const onReadyCalledRef = useRef<string | null>(null);
  const hasAutoSubmittedRef = useRef<Set<string>>(new Set()); // Track which projects have been auto-submitted

  // Get CopilotKit context to manage threadId
  const { setThreadId: setCopilotThreadId } = useCopilotContext();

  // Get project and extract threadId
  const project = getProject(projectId);
  const threadId = project?.threadId;

  // Initialize the agent with the threadId
  // CopilotKit will use this threadId for LangGraph checkpointing
  // Each threadId maintains its own independent conversation state
  const finalThreadId = threadId || projectId;
  
  // Update CopilotKit threadId when project changes
  useEffect(() => {
    if (finalThreadId) {
      setCopilotThreadId(finalThreadId);
    }
  }, [finalThreadId, setCopilotThreadId]);

  // Notify parent when ChatInterface is ready (after loading completes)
  useEffect(() => {
    if (!loading && onReady && onReadyCalledRef.current !== projectId) {
      onReadyCalledRef.current = projectId;
      onReady();
    }
  }, [loading, onReady, projectId]);

  const { state } = useCoAgent<{ messages?: Array<{ role?: string; name?: string; content?: string; text?: string }> }>({
    name: "starterAgent",
    initialState: {},
  });

  // Register Canvas tool for unstructured collaboration and workshops
  // Creates artifact in handler BEFORE rendering to prevent duplicates
  useFrontendTool({
    name: "createCanvas",
    description: "Create a Canvas for unstructured collaboration, workshops, or collaborative workspaces. Use this when the user wants to set up an environment for visual collaboration, brainstorming sessions, workshops, or any unstructured collaborative activities.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Optional title for the canvas",
        required: false,
      },
    ],
    handler: async ({ title }) => {
      // Create artifact in database FIRST
      const canvasTitle = title || "Collaboration Canvas";
      const artifact = await createArtifact('canvas', canvasTitle, { title: canvasTitle, state: {} });
      
      return {
        artifactId: artifact?.id || null,
        title: artifact?.title || canvasTitle,
      };
    },
    render: (props: any) => {
      // Component receives existing artifact ID - no creation logic needed
      const result = props.result || props.args || props;
      if (!result?.artifactId) {
        return <div className="p-4 text-red-500">Failed to create canvas</div>;
      }
      return (
        <Canvas 
          artifactId={result.artifactId} 
          title={result.title}
          inlineMode={true}
        />
      );
    },
  });

  // Register Document tool for structured document editing
  // Creates artifact in handler BEFORE rendering to prevent duplicates
  useFrontendTool({
    name: "createDocument",
    description: "Create a Document for structured document editing, plans, outlines, or written content. Use this when the user wants to create or edit structured documents, plans, outlines, or any written content.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Title for the document (e.g., 'Project Plan', 'Meeting Notes')",
        required: false,
      },
      {
        name: "initialContent",
        type: "string",
        description: "Initial content for the document in markdown format. Supports headings (#, ##), lists (-, *), bold (**text**), italic (*text*), code blocks (```), and links ([text](url)).",
        required: false,
      },
      {
        name: "template",
        type: "string",
        description: "Optional template type: 'blank' (default), 'meeting-notes' (sections: Attendees, Agenda, Notes, Action Items), 'project-plan' (sections: Overview, Goals, Timeline, Resources), 'technical-spec' (sections: Overview, Requirements, Architecture, Implementation)",
        required: false,
      },
    ],
    handler: async ({ title, initialContent, template }) => {
      // Template content generators
      const templates: Record<string, { title: string; content: string }> = {
        'meeting-notes': {
          title: 'Meeting Notes',
          content: `# Meeting Notes\n\n## Attendees\n- \n\n## Agenda\n1. \n\n## Discussion Notes\n\n\n## Action Items\n- [ ] \n`
        },
        'project-plan': {
          title: 'Project Plan',
          content: `# Project Plan\n\n## Overview\n\n\n## Goals\n- \n\n## Timeline\n| Phase | Duration | Status |\n|-------|----------|--------|\n| Planning | | Not Started |\n| Development | | Not Started |\n| Testing | | Not Started |\n| Launch | | Not Started |\n\n## Resources\n- \n`
        },
        'technical-spec': {
          title: 'Technical Specification',
          content: `# Technical Specification\n\n## Overview\n\n\n## Requirements\n### Functional Requirements\n- \n\n### Non-Functional Requirements\n- \n\n## Architecture\n\n\n## Implementation Details\n\n\n## Testing Strategy\n\n`
        }
      };

      // Determine content and title
      const templateData = template ? templates[template] : undefined;
      const docTitle = title || templateData?.title || "Document";
      const content = initialContent || templateData?.content || "";
      
      const artifact = await createArtifact('document', docTitle, { 
        content,
        format: "markdown"
      });
      
      return {
        artifactId: artifact?.id || null,
        title: artifact?.title || docTitle,
        initialContent: content,
      };
    },
    render: (props: any) => {
      // Component receives existing artifact ID - no creation logic needed
      const result = props.result || props.args || props;
      if (!result?.artifactId) {
        return <div className="p-4 text-red-500">Failed to create document</div>;
      }
      return (
        <Document 
          artifactId={result.artifactId} 
          title={result.title} 
          initialContent={result.initialContent}
          inlineMode={true}
        />
      );
    },
  });

  // Register Dashboard tool for data visualization and monitoring
  useFrontendTool({
    name: "createDashboard",
    description: "Create a Dashboard for data visualization, monitoring, and analytics. Use when user wants charts, metrics, or visual data displays.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Optional title for the dashboard",
        required: false,
      },
      {
        name: "widgets",
        type: "object[]",
        description: "Optional initial widget configurations",
        required: false,
      },
    ],
    handler: async ({ title, widgets }) => {
      const dashboardTitle = title || "Dashboard";
      const artifact = await createArtifact('dashboard', dashboardTitle, { 
        widgets: Array.isArray(widgets) ? widgets : [] 
      });
      
      return {
        artifactId: artifact?.id || null,
        title: artifact?.title || dashboardTitle,
      };
    },
    render: (props: any) => {
      const result = props.result || props.args || props;
      if (!result?.artifactId) {
        return <div className="p-4 text-red-500">Failed to create dashboard</div>;
      }
      
      // Create a mock artifact for DashboardView
      const mockArtifact = {
        id: result.artifactId,
        projectId: projectId,
        type: 'dashboard' as const,
        title: result.title,
        data: {},
        created_at: new Date().toISOString(),
      };
      
      return (
        <div className="w-full h-[400px]">
          <DashboardView artifact={mockArtifact} embedded={true} />
        </div>
      );
    },
  });

  // Register Data Table tool for structured data manipulation
  useFrontendTool({
    name: "createDataTable",
    description: "Create a Data Table for structured data manipulation, spreadsheet-like editing, and tabular data. Use when user wants to work with rows/columns of data, track items, or organize information in a table format.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Title for the data table (e.g., 'Team Members', 'Product Inventory', 'Task Tracker')",
        required: false,
      },
      {
        name: "columns",
        type: "object[]",
        description: "Column definitions array. Each column object should have: key (string, unique identifier), label (string, display name), type (optional: 'string' | 'number' | 'date' | 'status' | 'email'), width (optional number in pixels). Example: [{key: 'name', label: 'Name', type: 'string'}, {key: 'status', label: 'Status', type: 'status'}]",
        required: false,
      },
      {
        name: "rows",
        type: "object[]",
        description: "Initial row data array. Each row must have a unique 'id' field and values for each column key. Example: [{id: '1', name: 'Alice', status: 'Active'}, {id: '2', name: 'Bob', status: 'Pending'}]. Status values like 'Active', 'Done', 'Pending', 'Todo' are automatically styled.",
        required: false,
      },
    ],
    handler: async ({ title, columns, rows }) => {
      const tableTitle = title || "Data Table";
      // Ensure rows have IDs
      const processedRows = Array.isArray(rows) 
        ? rows.map((row: any, index: number) => ({ id: row.id || String(index + 1), ...row }))
        : [];
      
      const artifact = await createArtifact('data_table', tableTitle, { 
        columns: Array.isArray(columns) ? columns : [], 
        rows: processedRows
      });
      
      return {
        artifactId: artifact?.id || null,
        title: artifact?.title || tableTitle,
        columns: Array.isArray(columns) ? columns : [],
        rows: processedRows,
      };
    },
    render: (props: any) => {
      const result = props.result || props.args || props;
      if (!result?.artifactId) {
        return <div className="p-4 text-red-500">Failed to create data table</div>;
      }
      
      // Create artifact with full data for DataTableView
      const mockArtifact = {
        id: result.artifactId,
        projectId: projectId,
        type: 'data_table' as const,
        title: result.title,
        data: {
          columns: result.columns || [],
          rows: result.rows || [],
        },
        created_at: new Date().toISOString(),
      };
      
      return (
        <div className="w-full h-[400px]">
          <DataTableView artifact={mockArtifact} embedded={true} />
        </div>
      );
    },
  });

  // Register Kanban tool for task management
  useFrontendTool({
    name: "createKanban",
    description: "Create a Kanban board for task management with columns (To Do, In Progress, Done). Use when user wants to track tasks, manage workflows, organize work items, or create task lists.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Title for the Kanban board (e.g., 'Sprint Tasks', 'Project Backlog', 'Weekly Goals')",
        required: false,
      },
      {
        name: "initialTasks",
        type: "object[]",
        description: "Initial tasks array. Each task object should have: title (string, required), status ('todo' | 'in_progress' | 'done', defaults to 'todo'), description (optional string), priority (optional: 'low' | 'medium' | 'high'), assignee (optional string). Example: [{title: 'Setup project', status: 'done', priority: 'high'}, {title: 'Write docs', status: 'in_progress'}, {title: 'Deploy', status: 'todo'}]",
        required: false,
      },
    ],
    handler: async ({ title, initialTasks }) => {
      const kanbanTitle = title || "Kanban Board";
      // Process tasks to ensure they have required fields
      const processedTasks = Array.isArray(initialTasks) 
        ? initialTasks.map((task: any) => ({
            title: task.title || "Untitled Task",
            status: task.status || 'todo',
            description: task.description,
            priority: task.priority,
            assignee: task.assignee,
          }))
        : [];
      
      const artifact = await createArtifact('kanban', kanbanTitle, { 
        tasks: processedTasks
      });
      
      return {
        artifactId: artifact?.id || null,
        title: artifact?.title || kanbanTitle,
        initialTasks: processedTasks,
      };
    },
    render: (props: any) => {
      const result = props.result || props.args || props;
      if (!result?.artifactId) {
        return <div className="p-4 text-red-500">Failed to create kanban board</div>;
      }
      
      // Create artifact with full data for KanbanView (tasks will be seeded into Liveblocks)
      const mockArtifact = {
        id: result.artifactId,
        projectId: projectId,
        type: 'kanban' as const,
        title: result.title,
        data: {
          tasks: result.initialTasks || [],
        },
        created_at: new Date().toISOString(),
      };
      
      return (
        <div className="w-full h-[400px]">
          <KanbanView artifact={mockArtifact} embedded={true} />
        </div>
      );
    },
  });

  // ARTIFACT SUGGESTION TOOL

  // Register artifact suggestion tool for workspace construction
  useFrontendTool({
    name: "suggestArtifacts",
    description: "Display interactive artifact suggestion cards for the user to create with one click. Use when offering multiple artifact options to support user's work or goals.",
    parameters: [
      {
        name: "suggestions",
        type: "object[]",
        description: "Array of artifact suggestions with type, title, and description",
        required: true,
      },
    ],
    handler: async ({ suggestions }) => {
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ChatInterface.tsx:382',message:'suggestArtifacts handler called',data:{suggestions,suggestionsType:typeof suggestions,isArray:Array.isArray(suggestions),length:suggestions?.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F1,F2'})}).catch(()=>{});
      // #endregion
      
      // Ensure all suggestions have unique IDs (backend should provide, but add as fallback)
      const suggestionsWithIds = suggestions.map((s: any, index: number) => ({
        ...s,
        id: s.id || `suggestion-${Date.now()}-${index}`,
      }));
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ChatInterface.tsx:388',message:'handler returning suggestionsWithIds',data:{suggestionsWithIds,count:suggestionsWithIds.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F2'})}).catch(()=>{});
      // #endregion
      
      return { suggestions: suggestionsWithIds };
    },
    render: (props: any) => {
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ChatInterface.tsx:390',message:'render function called',data:{props,propsKeys:Object.keys(props),hasResult:!!props.result,hasArgs:!!props.args,hasSuggestions:!!props?.result?.suggestions||!!props?.args?.suggestions||!!props?.suggestions},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F3,F4'})}).catch(()=>{});
      // #endregion
      
      const result = props.result || props.args || props;
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ChatInterface.tsx:393',message:'result extracted',data:{result,resultKeys:Object.keys(result||{}),hasSuggestions:!!result?.suggestions,isArray:Array.isArray(result?.suggestions),suggestionsLength:result?.suggestions?.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F2,F3'})}).catch(()=>{});
      // #endregion
      
      if (!result?.suggestions || !Array.isArray(result.suggestions)) {
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ChatInterface.tsx:394',message:'invalid suggestions - showing error',data:{result},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F2'})}).catch(()=>{});
        // #endregion
        return <div className="p-4 text-red-500">Invalid artifact suggestions</div>;
      }

      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ChatInterface.tsx:403',message:'rendering ArtifactSuggestions component',data:{suggestionsCount:result.suggestions.length,firstSuggestion:result.suggestions[0]},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F4'})}).catch(()=>{});
      // #endregion

      // Handler for creating artifacts from suggestions
      const handleCreateArtifact = async (type: ArtifactType, title: string) => {
        // Reuse existing creation logic from useArtifacts hook
        await createArtifact(type, title, {});
      };

      return (
        <ArtifactSuggestions
          suggestions={result.suggestions}
          onCreateArtifact={handleCreateArtifact}
        />
      );
    },
  });

  // PROJECT MANAGEMENT TOOLS

  // Create new project
  useFrontendTool({
    name: "createProject",
    description: "Create a new project workspace with its own chat thread and artifacts. Use when user wants to start a new topic or workspace.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Optional title for the project",
        required: false,
      },
    ],
    handler: async ({ title }) => {
      const project = await createProject(title);
      return { 
        success: !!project,
        projectId: project?.id, 
        title: project?.title 
      };
    },
  });

  // Configure project metadata (title, description, artifact ordering)
  useFrontendTool({
    name: "configureProjectMetadata",
    description: "Configure project metadata including title, description, and artifact display order. Use this when setting up a new project or updating project organization. IMPORTANT: You should proactively call this during initial project setup to set appropriate title and description based on user's goals.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Project title that clearly describes the project's purpose (e.g., '2027 Product Roadmap', 'Q1 Marketing Strategy', 'Team Onboarding Hub')",
        required: false,
      },
      {
        name: "description",
        type: "string",
        description: "Project description providing context and goals (e.g., 'Planning and tracking our product roadmap for 2027, including feature priorities and timelines')",
        required: false,
      },
      {
        name: "artifactOrder",
        type: "string[]",
        description: "Ordered array of artifact IDs to control display order in navigation (most important/frequently used first)",
        required: false,
      },
    ],
    handler: async ({ title, description, artifactOrder }) => {
      const updates: Partial<Project> = {};
      if (title !== undefined) updates.title = title;
      if (description !== undefined) updates.description = description;
      if (artifactOrder !== undefined) updates.artifact_order = artifactOrder;
      
      const success = await updateProject(projectId, updates);
      return { 
        success, 
        projectId,
        title: title || project?.title,
        description: description || project?.description,
        artifactOrder: artifactOrder || project?.artifact_order
      };
    },
  });

  // Rename current project
  useFrontendTool({
    name: "renameProject",
    description: "Rename the current project.",
    parameters: [
      {
        name: "newTitle",
        type: "string",
        description: "New title for the project",
        required: true,
      },
    ],
    handler: async ({ newTitle }) => {
      const success = await updateProject(projectId, { title: newTitle });
      return { success, newTitle, projectId };
    },
  });

  // Delete project
  useFrontendTool({
    name: "deleteProject",
    description: "Delete a project and all its artifacts. Use with caution.",
    parameters: [
      {
        name: "projectIdToDelete",
        type: "string",
        description: "ID of the project to delete",
        required: true,
      },
    ],
    handler: async ({ projectIdToDelete }) => {
      const success = await deleteProject(projectIdToDelete);
      return { success, deletedId: projectIdToDelete };
    },
  });

  // ARTIFACT MANAGEMENT TOOLS

  // Rename artifact
  useFrontendTool({
    name: "renameArtifact",
    description: "Rename an existing artifact (canvas, document, dashboard, or data table).",
    parameters: [
      {
        name: "artifactId",
        type: "string",
        description: "ID of the artifact to rename",
        required: true,
      },
      {
        name: "newTitle",
        type: "string",
        description: "New title for the artifact",
        required: true,
      },
    ],
    handler: async ({ artifactId, newTitle }) => {
      const success = await updateArtifact(artifactId, { title: newTitle });
      return { success, artifactId, newTitle };
    },
  });

  // Delete artifact
  useFrontendTool({
    name: "deleteArtifact",
    description: "Delete an artifact from the project.",
    parameters: [
      {
        name: "artifactId",
        type: "string",
        description: "ID of the artifact to delete",
        required: true,
      },
    ],
    handler: async ({ artifactId }) => {
      const success = await deleteArtifact(artifactId);
      return { success, deletedId: artifactId };
    },
  });

  // CANVAS MANIPULATION TOOLS

  // Add artifact to canvas
  useFrontendTool({
    name: "addArtifactToCanvas",
    description: "Add an existing artifact to the active canvas at a specific position. Use when user wants to place documents, dashboards, or data tables on the canvas.",
    parameters: [
      {
        name: "artifactId",
        type: "string",
        description: "ID of the artifact to add to canvas",
        required: true,
      },
      {
        name: "x",
        type: "number",
        description: "X coordinate (defaults to center)",
        required: false,
      },
      {
        name: "y",
        type: "number",
        description: "Y coordinate (defaults to center)",
        required: false,
      },
    ],
    handler: async ({ artifactId, x, y }) => {
      const artifact = getArtifact(artifactId);
      if (!artifact) {
        return { success: false, error: "Artifact not found" };
      }
      
      // Dispatch CustomEvent (same pattern as Canvas.tsx line 76)
      window.dispatchEvent(new CustomEvent('addArtifactToCanvas', {
        detail: {
          artifactId,
          artifactType: artifact.type,
          title: artifact.title,
          projectId,
          x: x !== undefined ? x : undefined,
          y: y !== undefined ? y : undefined,
        }
      }));
      
      return { success: true, artifactId, title: artifact.title };
    },
  });

  // Create rectangle on canvas
  useFrontendTool({
    name: "createRectangleOnCanvas",
    description: "Create a rectangle shape on the active canvas. Use for visual elements, containers, or annotations.",
    parameters: [
      {
        name: "x",
        type: "number",
        description: "X coordinate (defaults to center)",
        required: false,
      },
      {
        name: "y",
        type: "number",
        description: "Y coordinate (defaults to center)",
        required: false,
      },
    ],
    handler: async ({ x, y }) => {
      // Dispatch CustomEvent for canvas to handle
      window.dispatchEvent(new CustomEvent('insertCanvasShape', {
        detail: { type: 'rectangle', x, y }
      }));
      return { success: true };
    },
  });

  // LAYOUT MANAGEMENT TOOLS

  // Save current layout
  useFrontendTool({
    name: "saveCurrentLayout",
    description: "Save the current workspace layout (split panes, artifact positions) with a name for later recall.",
    parameters: [
      {
        name: "name",
        type: "string",
        description: "Name for the saved layout",
        required: true,
      },
    ],
    handler: async ({ name }) => {
      const currentLayout = getProject(projectId)?.layout;
      if (!currentLayout) {
        return { success: false, error: "No layout to save" };
      }
      
      const savedLayout = await createSavedLayout(name, currentLayout);
      return { 
        success: !!savedLayout, 
        layoutId: savedLayout?.id, 
        name 
      };
    },
  });

  // Load saved layout
  useFrontendTool({
    name: "loadSavedLayout",
    description: "Load a previously saved workspace layout by name or ID.",
    parameters: [
      {
        name: "layoutId",
        type: "string",
        description: "ID of the layout to load",
        required: false,
      },
      {
        name: "name",
        type: "string",
        description: "Name of the layout to load",
        required: false,
      },
    ],
    handler: async ({ layoutId, name }) => {
      let layout = layoutId ? getSavedLayout(layoutId) : 
                    savedLayouts.find(l => l.name === name);
      
      if (!layout) {
        return { success: false, error: "Layout not found" };
      }
      
      const success = await updateProjectLayout(projectId, layout.layout);
      return { success, layoutId: layout.id, name: layout.name };
    },
  });

  // Delete saved layout
  useFrontendTool({
    name: "deleteSavedLayout",
    description: "Delete a saved layout.",
    parameters: [
      {
        name: "layoutId",
        type: "string",
        description: "ID of the layout to delete",
        required: true,
      },
    ],
    handler: async ({ layoutId }) => {
      const success = await deleteSavedLayout(layoutId);
      return { success, deletedId: layoutId };
    },
  });

  // Reset onReadyCalledRef when projectId changes (before other effects run)
  useEffect(() => {
    onReadyCalledRef.current = null;
  }, [projectId]);

  // Also reset onReadyCalledRef when loading becomes true (component is re-initializing)
  // This allows onReady to be called again if chatReady was reset by parent
  useEffect(() => {
    if (loading && onReadyCalledRef.current === projectId) {
      onReadyCalledRef.current = null;
    }
  }, [loading, projectId]);

  // Reset other state when projectId, project, or threadId changes
  useEffect(() => {
    setTitleGenerated(false);
    previousMessageCountRef.current = 0;
    
    // Check if project already has a title
    if (project?.title) {
      setTitleGenerated(true);
    }
  }, [projectId, project, threadId]);

  // Auto-submit initial prompt using DOM manipulation
  // CopilotKit's appendMessage API has known issues, so we use DOM as a fallback
  useEffect(() => {
    // Only auto-submit if:
    // 1. initialPrompt is provided (transient, from sessionStorage)
    // 2. Haven't already auto-submitted for this project (check ref, not state)
    if (initialPrompt && !hasAutoSubmittedRef.current.has(projectId)) {
      console.log('[ChatInterface] Auto-submitting initial prompt:', initialPrompt);
      
      // Mark as submitted IMMEDIATELY using ref (synchronous, no re-render needed)
      hasAutoSubmittedRef.current.add(projectId);
      
      // Wait for CopilotChat to fully mount and render
      // Note: We don't store timeoutId to avoid cleanup issues with React StrictMode
      setTimeout(() => {
        // Double-check the ref in case cleanup ran
        if (!hasAutoSubmittedRef.current.has(projectId)) {
          return;
        }
        
        try {
          
          // Find the textarea input in CopilotChat - try multiple selectors
          let textarea = document.querySelector('textarea[placeholder*="message"]') as HTMLTextAreaElement;
          if (!textarea) {
            // Fallback: just get the first textarea (CopilotChat should only have one)
            textarea = document.querySelector('textarea') as HTMLTextAreaElement;
          }
          
          // Find submit button - try multiple approaches
          let submitButton = document.querySelector('button[type="submit"]') as HTMLButtonElement;
          if (!submitButton && textarea) {
            // Fallback: look for button near the textarea (likely a sibling or nearby element)
            const container = textarea.closest('form') || textarea.parentElement;
            submitButton = container?.querySelector('button[aria-label*="Send"], button[aria-label*="send"]') as HTMLButtonElement;
            if (!submitButton) {
              // Last resort: any button in the container
              submitButton = container?.querySelector('button') as HTMLButtonElement;
            }
          }
          
          if (textarea && submitButton && initialPrompt) {
            
            // Use React's internal property setter to update the value (more reliable than .value)
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
              window.HTMLTextAreaElement.prototype,
              'value'
            )?.set;
            
            if (nativeInputValueSetter) {
              nativeInputValueSetter.call(textarea, initialPrompt);
            } else {
              textarea.value = initialPrompt;
            }
            
            // Trigger both input and change events so React detects the change
            const inputEvent = new Event('input', { bubbles: true });
            const changeEvent = new Event('change', { bubbles: true });
            textarea.dispatchEvent(inputEvent);
            textarea.dispatchEvent(changeEvent);
            
            // Focus the textarea to ensure it's active
            textarea.focus();
            
            // Small delay to let React update, then click submit
            setTimeout(() => {
              submitButton.click();
              console.log('[ChatInterface] Successfully auto-submitted via DOM');
            }, 200);
          } else {
            console.warn('[ChatInterface] Could not find chat input elements');
          }
        } catch (error) {
          console.error('[ChatInterface] Failed to auto-submit:', error);
          // If it fails, user can manually send the message
        }
      }, 800); // Wait 800ms for CopilotChat to fully render
      
      // No cleanup function - let the timeout complete
      // The ref ensures we won't double-submit even if StrictMode runs effect twice
    }
  }, [initialPrompt, projectId]);

  // Ensure project exists (only log error if projects have finished loading)
  useEffect(() => {
    if (!loading && !project) {
      console.warn("Project not found in localStorage:", projectId);
    }
  }, [projectId, project, loading]);

  // Handle title generation from first user message
  // Only generate title if project doesn't already have one
  useEffect(() => {
    if (!state?.messages || !project) return;

    const shouldGenerateTitle = !titleGenerated && !project.title;
    
    if (!shouldGenerateTitle) return;

    const currentMessageCount = state.messages.length;
    
    // Only process if we have new messages
    if (currentMessageCount > previousMessageCountRef.current) {
      const userMessages = state.messages.filter(
        (msg: any) => msg.role === "user" || msg.name === "user"
      );
      
      if (userMessages.length > 0) {
        const firstUserMessage = userMessages[0];
        const content = firstUserMessage.content || firstUserMessage.text || "";
        
        if (content && typeof content === "string" && content.trim()) {
          // Generate title from first 50 characters
          const title = content.trim().slice(0, 50);
          if (title) {
            updateProject(projectId, { title });
            setTitleGenerated(true);
          }
        }
      }
      
      previousMessageCountRef.current = currentMessageCount;
    }
  }, [state?.messages, projectId, project, updateProject, titleGenerated]);

  // Show loading state only while loading
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500">Loading project...</div>
      </div>
    );
  }

  // Render chat interface with finalThreadId (works with or without threadId)
  return (
    <div className="w-full h-full flex flex-col">
      <CopilotChat
        className="h-full w-full"
        key={finalThreadId}
        labels={{
          title: "AI Assistant",
          initial: "👋 Hi! I'm your AI assistant. How can I help you today?",
        }}
      />
    </div>
  );
}
