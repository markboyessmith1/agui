"use client";

import { CopilotChat } from "@copilotkit/react-ui";
import { useCoAgent, useCopilotContext, useFrontendTool } from "@copilotkit/react-core";
import { useEffect, useState, useRef } from "react";
import { useProjects } from "@/hooks/useProjects";
import { Canvas } from "@/components/canvas/Canvas";
import { Document } from "@/components/document/Document";

interface ChatInterfaceProps {
  projectId: string;
}

export function ChatInterface({ projectId }: ChatInterfaceProps) {
  const { updateProject, getProject, loading } = useProjects();
  const [titleGenerated, setTitleGenerated] = useState(false);
  const previousMessageCountRef = useRef(0);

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

  const { state } = useCoAgent({
    name: "starterAgent",
    initialState: {},
  });

  // Register Canvas tool for unstructured collaboration and workshops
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
      return {
        canvasId: `canvas-${Date.now()}`,
        title: title || "Collaboration Canvas",
      };
    },
    render: (props: any) => {
      // The render function receives the handler's return value
      const result = props.args || props.result || props;
      return <Canvas canvasId={result.canvasId} title={result.title} />;
    },
  });

  // Register Document tool for structured document editing
  useFrontendTool({
    name: "createDocument",
    description: "Create a Document for structured document editing, plans, outlines, or written content. Use this when the user wants to create or edit structured documents, plans, outlines, or any written content.",
    parameters: [
      {
        name: "title",
        type: "string",
        description: "Optional title for the document",
        required: false,
      },
      {
        name: "initialContent",
        type: "string",
        description: "Optional initial content for the document",
        required: false,
      },
    ],
    handler: async ({ title, initialContent }) => {
      return {
        documentId: `document-${Date.now()}`,
        title: title || "Document",
        initialContent: initialContent || "",
      };
    },
    render: (props: any) => {
      // The render function receives the handler's return value
      const result = props.args || props.result || props;
      return <Document documentId={result.documentId} title={result.title} initialContent={result.initialContent} />;
    },
  });

  // Reset state when projectId changes to ensure proper isolation
  useEffect(() => {
    setTitleGenerated(false);
    previousMessageCountRef.current = 0;
    
    // Check if project already has a title
    if (project?.title) {
      setTitleGenerated(true);
    }
  }, [projectId, project, threadId]);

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

  if (!threadId) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500">Loading project...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="max-w-[700px] w-full h-full flex flex-col">
        <CopilotChat
          className="h-full"
          key={finalThreadId}
          labels={{
            title: "AI Assistant",
            initial: "👋 Hi! I'm your AI assistant. How can I help you today?",
          }}
        />
      </div>
    </div>
  );
}
