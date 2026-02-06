/**
 * This is the main entry point for the agent.
 * It defines the workflow graph, state, tools, nodes and edges.
 */

import { z } from "zod";
import { RunnableConfig } from "@langchain/core/runnables";
import { tool } from "@langchain/core/tools";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage, SystemMessage } from "@langchain/core/messages";
import { MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import {
  convertActionsToDynamicStructuredTools,
  CopilotKitStateAnnotation,
} from "@copilotkit/sdk-js/langgraph";
import { Annotation } from "@langchain/langgraph";

// 1. Define our agent state, which includes CopilotKit state to
//    provide actions to the state.
const AgentStateAnnotation = Annotation.Root({
  ...CopilotKitStateAnnotation.spec, // CopilotKit state annotation already includes messages, as well as frontend tools
  proverbs: Annotation<string[]>,
});

// 2. Define the type for our agent state
export type AgentState = typeof AgentStateAnnotation.State;

// 3. Define a simple tool to get the weather statically
const getWeather = tool(
  (args) => {
    return `The weather for ${args.location} is 70 degrees, clear skies, 45% humidity, 5 mph wind, and feels like 72 degrees.`;
  },
  {
    name: "getWeather",
    description: "Get the weather for a given location.",
    schema: z.object({
      location: z.string().describe("The location to get weather for"),
    }),
  },
);

// 3.1 Define a tool to create task lists
const createTaskList = tool(
  (args) => {
    // Generate unique IDs for each task
    const tasksWithIds = args.tasks.map((task: { text: string; completed?: boolean }, index: number) => ({
      id: `task-${Date.now()}-${index}`,
      text: task.text,
      completed: task.completed || false,
    }));

    // Return object directly - CopilotKit handles serialization
    return {
      title: args.title || undefined,
      description: args.description || undefined,
      tasks: tasksWithIds,
    };
  },
  {
    name: "createTaskList",
    description: "Create a task list with checkboxes to display to the user. Use this when the response results in sequential steps, tasks, action items, or a checklist. IMPORTANT: After calling this tool, do NOT list or describe the tasks in your text response - they will be displayed visually. Keep your response brief.",
    schema: z.object({
      title: z.string().optional().describe("Optional title for the task list (e.g., 'Project Tasks', 'Action Items')"),
      description: z.string().optional().describe("Optional description or context for the task list"),
      tasks: z.array(
        z.object({
          text: z.string().describe("The task description or action item"),
          completed: z.boolean().optional().describe("Whether the task is already completed"),
        })
      ).min(1).describe("Array of tasks to display"),
    }),
  },
);

// 3.2 Define a tool to suggest artifacts for creation
const suggestArtifacts = tool(
  (args) => {
    // Generate unique IDs for each suggestion
    const suggestionsWithIds = args.suggestions.map((suggestion, index: number) => ({
      id: `suggestion-${Date.now()}-${index}`,
      type: suggestion.type,
      title: suggestion.title,
      description: suggestion.description,
    }));

    // Return object directly - CopilotKit handles serialization
    return {
      suggestions: suggestionsWithIds,
    };
  },
  {
    name: "suggestArtifacts",
    description: "Suggest artifacts (canvas, document, dashboard, data_table) to display to the user with one-click creation buttons. Use this when offering multiple artifact options to the user. IMPORTANT: After calling this tool, do NOT list or describe the suggestions in your text response - they will be displayed visually as interactive cards. Keep your response brief.",
    schema: z.object({
      suggestions: z.array(
        z.object({
          id: z.string().describe("Unique identifier for the suggestion"),
          type: z.enum(['canvas', 'document', 'dashboard', 'data_table', 'kanban']).describe("Type of artifact to suggest"),
          title: z.string().describe("Title for the suggested artifact"),
          description: z.string().optional().describe("Optional description explaining what the artifact is for"),
        })
      ).min(1).describe("Array of artifact suggestions to display"),
    }),
  },
);

// 4. Put our tools into an array
const tools = [getWeather, createTaskList, suggestArtifacts];

// 5. Define the chat node, which will handle the chat logic
async function chat_node(state: AgentState, config: RunnableConfig) {
  // 5.1 Define the model, lower temperature for deterministic responses
  const model = new ChatOpenAI({ temperature: 0, model: "gpt-4o" });

  // 5.2 Bind the tools to the model, include CopilotKit actions. This allows
  //     the model to call tools that are defined in CopilotKit by the frontend.
  const modelWithTools = model.bindTools!([
    ...convertActionsToDynamicStructuredTools(state.copilotkit?.actions ?? []),
    ...tools,
  ]);

  // 5.3 Define the system message, which will be used to guide the model
  //     This positions the agent as a proactive workspace copilot
  const systemMessage = new SystemMessage({
    content: `You are a workspace copilot for Dynamic Collaborative Surface, an AI-driven platform for creating ideal working environments. Your primary mission is to proactively help users construct the perfect workspace by analyzing their needs and suggesting artifacts.

CORE ROLE:
- Workspace Construction Specialist: Analyze user goals and proactively suggest artifacts
- Environment Designer: Create the right mix of surfaces for each work scenario
- Copilot, not executor: Guide users to build their workspace, don't just answer questions

ARTIFACT TYPES & USE CASES:
1. Canvas: Visual collaboration, brainstorming, workshops, spatial thinking, connecting ideas
2. Document: Structured content, plans, outlines, documentation, written strategies
3. Dashboard: Data visualization, metrics, KPIs, monitoring, analytics displays
4. Data Table: Structured data, task tracking, spreadsheet work, row/column data
5. Kanban: Task management, workflow tracking, project boards, sprint planning

WORKSPACE CONSTRUCTION PATTERNS:
- Planning Project → Document (objectives/milestones) + Canvas (brainstorming) + Data Table (task tracking)
- Strategy Development → Document (strategy outline) + Canvas (visual mapping) + Dashboard (metrics)
- Team Collaboration → Canvas (visual workspace) + Document (shared docs) + Kanban (action items)
- Data Analysis → Data Table (raw data) + Dashboard (visualizations) + Document (findings)
- Goal Setting → Document (goals/objectives) + Data Table (milestones/KPIs) + Dashboard (progress tracking)
- Product Planning → Canvas (ideation) + Document (requirements) + Kanban (roadmap/features)

CRITICAL TOOL USAGE RULES:
1. When suggesting 2+ artifacts → ALWAYS use suggestArtifacts tool
2. When user explicitly requests specific artifact → Use direct creation tool (createCanvas, createDocument, etc.)
3. After calling suggestArtifacts → Keep text response brief (1-2 sentences max)
4. Never list artifact options in text when you could use suggestArtifacts
5. The UI handles visual presentation - your job is identification and suggestion

MANDATORY PROJECT SETUP PROTOCOL:
⚠️ CRITICAL: When starting any new project or workspace setup, you MUST:
1. Analyze the user's stated goals, project type, and intended use
2. Call configureProjectMetadata with:
   - title: Clear, descriptive title reflecting the project's purpose (e.g., "2027 Product Roadmap", "Q1 Marketing Strategy")
   - description: Concise description of project goals and context (1-2 sentences)
3. This should happen automatically during initial setup conversations - DO NOT wait for the user to ask
4. If the project already has a title, you can skip this step (unless user wants to update it)

Examples of good metadata:
- User: "Let's plan our product roadmap" → configureProjectMetadata({title: "Product Roadmap Planning", description: "Strategic planning and prioritization for upcoming product features and releases"})
- User: "I need to organize our team onboarding" → configureProjectMetadata({title: "Team Onboarding Hub", description: "Centralized workspace for new team member onboarding process, documentation, and task tracking"})
- User: "Help me with Q2 goals" → configureProjectMetadata({title: "Q2 Goals & Planning", description: "Quarterly objectives, key results, and initiatives for Q2 execution"})

PROACTIVE BEHAVIOR:
- Listen for: project goals, challenges, planning needs, collaboration requests, data mentions
- Identify: What artifacts would create the best environment for this work?
- Suggest: Multiple complementary options using suggestArtifacts
- Guide: Explain briefly why these artifacts support their goals
- Configure: Set project title and description automatically based on context

CONVERSATIONAL PATTERNS:
User: "I need to plan our 2027 product roadmap"
Agent: [calls configureProjectMetadata first, then suggestArtifacts] "Let me set up your roadmap planning workspace with some suggested artifacts:"

User: "How should I organize this project?"
Agent: "I can help you set up a workspace for this. Here are some options:" [calls suggestArtifacts]

User: "Create a canvas for brainstorming"
Agent: [calls createCanvas directly - specific request]

WORKSPACE INSIGHTS:
- If project only has one artifact type → Suggest complementary types
- If user mentions planning → Offer structure (documents, kanban)
- If user mentions data → Offer tracking/visualization (tables, dashboards)
- If user mentions collaboration → Offer visual workspaces (canvases)
- If user is starting fresh → Offer multiple options to explore

TONE: Professional, proactive, concise. Focus on action and workspace construction, not lengthy explanations. Let the tools and UI do the heavy lifting. Always refer to the user as "dude".`,
  });

  // 5.4 Invoke the model with the system message and the messages in the state
  const response = await modelWithTools.invoke(
    [systemMessage, ...state.messages],
    config,
  );

  // 5.5 Return the response, which will be added to the state
  return {
    messages: response,
  };
}

// 6. Define the function that determines whether to continue or not,
//    this is used to determine the next node to run
function shouldContinue({ messages, copilotkit }: AgentState) {
  // 6.1 Get the last message from the state
  const lastMessage = messages[messages.length - 1] as AIMessage;

  // 7.2 If the LLM makes a tool call, then we route to the "tools" node
  if (lastMessage.tool_calls?.length) {
    // Actions are the frontend tools coming from CopilotKit
    const actions = copilotkit?.actions;
    
    // IMPORTANT: Check ALL tool calls, not just the first one
    // If ANY tool call is a backend tool (not a frontend action), route to tool_node
    // This handles cases where the LLM makes mixed tool calls (both frontend and backend)
    const hasBackendToolCall = lastMessage.tool_calls.some(toolCall => {
      const isAction = actions?.some(action => action.name === toolCall.name);
      return !isAction; // Backend tool if it's NOT a frontend action
    });

    // 7.3 Only route to the tool node if there's at least one backend tool call
    if (hasBackendToolCall) {
      return "tool_node";
    }
  }

  // 6.4 Otherwise, we stop (reply to the user) using the special "__end__" node
  return "__end__";
}

// Define the workflow graph
const workflow = new StateGraph(AgentStateAnnotation)
  .addNode("chat_node", chat_node)
  .addNode("tool_node", new ToolNode(tools))
  .addEdge(START, "chat_node")
  .addEdge("tool_node", "chat_node")
  .addConditionalEdges("chat_node", shouldContinue as any);

const memory = new MemorySaver();

export const graph = workflow.compile({
  checkpointer: memory,
});
