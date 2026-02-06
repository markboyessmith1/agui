# AI Tool Development Guide

## Overview

This project follows an **AI-First Development** approach where every user capability must be accessible through the chat interface. This document provides guidelines for implementing chat tools.

## When to Create a Tool

Create a `useFrontendTool` whenever you add functionality that:
- A user can trigger through UI (buttons, menus, shortcuts)
- Manipulates project state (creates, updates, deletes entities)
- Coordinates between components (navigation, layout changes)
- Performs operations on behalf of the user

**Simple rule:** If a user can do it, the AI must be able to do it.

## Tool Architecture

### Frontend Tools (via CopilotKit)

Tools are defined in `apps/web/src/components/chat/ChatInterface.tsx` using `useFrontendTool`:

```typescript
useFrontendTool({
  name: "toolName",                    // Unique identifier (camelCase)
  description: "When to use this...",  // Clear guidance for AI model
  parameters: [...],                   // Typed parameters
  handler: async (args) => {...},      // Execution logic
  render: (props) => <Component />     // Optional: Generative UI
});
```

### Component Integration Patterns

**Pattern 1: Direct Hook Calls**
```typescript
handler: async ({ artifactId, newTitle }) => {
  const success = await updateArtifact(artifactId, { title: newTitle });
  return { success, artifactId, newTitle };
}
```

**Pattern 2: CustomEvent Dispatch**
```typescript
handler: async ({ artifactId }) => {
  window.dispatchEvent(new CustomEvent('addArtifactToCanvas', {
    detail: { artifactId, ... }
  }));
  return { success: true };
}
```

**Pattern 3: Generative UI**
```typescript
handler: async ({ title }) => {
  const artifact = await createArtifact('canvas', title, {});
  return { artifactId: artifact.id, title };
},
render: (props) => <Canvas artifactId={props.result.artifactId} inlineMode />
```

## Tool Categories

### 1. Project Management Tools
- Create, rename, delete projects
- Switch between projects
- Example: `createProject`, `renameProject`

### 2. Artifact Management Tools
- Create, update, delete artifacts
- Rename, duplicate artifacts
- Example: `createCanvas`, `renameArtifact`

### 3. Layout Management Tools  
- Save/load workspace layouts
- Manage split panes
- Example: `saveCurrentLayout`, `loadSavedLayout`

### 4. Canvas Manipulation Tools
- Add artifacts to canvas
- Create shapes and elements
- Position and arrange items
- Example: `addArtifactToCanvas`, `createRectangleOnCanvas`

### 5. Navigation Tools
- Switch views
- Open specific artifacts
- Example: `openArtifact`, `switchToGridView`

## Best Practices

### Tool Naming
- Use camelCase: `createProject`, `addArtifactToCanvas`
- Start with verb: `create`, `update`, `delete`, `rename`, `load`, `save`
- Be specific: `createCanvas` not `create`

### Description Writing
- First sentence: What it does
- Second sentence: When to use it
- Example: "Create a Canvas for unstructured collaboration. Use this when the user wants visual brainstorming or workshops."

### Parameter Design
- Keep parameters simple and flat (avoid deep nesting)
- Mark required vs optional clearly
- Provide descriptions for complex parameters
- Use sensible defaults in handler

### Error Handling
```typescript
handler: async (args) => {
  try {
    const result = await someOperation(args);
    if (!result) {
      return { success: false, error: "Operation failed" };
    }
    return { success: true, data: result };
  } catch (error) {
    console.error("Tool error:", error);
    return { success: false, error: error.message };
  }
}
```

### Return Values
Always return an object with:
- `success: boolean` - Did it work?
- Relevant IDs - For created/modified entities
- Error messages - If something failed
- Contextual data - For AI to form response

## Testing Tools

### Manual Testing
1. Start dev server: `pnpm dev`
2. Open chat interface
3. Type natural language request
4. Verify tool executes correctly
5. Check return values in console

### Testing Checklist
- [ ] Tool appears in CopilotKit actions list
- [ ] AI model can discover and call tool
- [ ] Parameters validate correctly
- [ ] Handler executes without errors
- [ ] Return value is useful for AI response
- [ ] UI updates reflect changes
- [ ] Error cases handled gracefully

## Common Patterns

### Getting Current Project Context
```typescript
const { getProject } = useProjects();
// ... in handler
const project = getProject(projectId);
```

### Getting Artifact Context
```typescript
const { getArtifact } = useArtifacts(projectId);
// ... in handler
const artifact = getArtifact(artifactId);
```

### Coordinating with Canvas
```typescript
// Dispatch event that canvas listens for
window.dispatchEvent(new CustomEvent('addArtifactToCanvas', {
  detail: { artifactId, artifactType, title, x, y }
}));
```

### Using Saved Layouts
```typescript
const { savedLayouts, createSavedLayout, getSavedLayout } = useSavedLayouts(projectId);
```

## Current Implemented Tools

See `apps/web/src/components/chat/ChatInterface.tsx` for complete examples:

### Artifact Creation Tools
- **`createCanvas`** - Create canvas for visual collaboration with generative UI
- **`createDocument`** - Create document for structured content with initial content support
- **`createDashboard`** - Create dashboard for data visualization
- **`createDataTable`** - Create data table for tabular data

### Project Management Tools
- **`createProject`** - Create new project workspace
- **`renameProject`** - Rename the current project
- **`deleteProject`** - Delete a project and all its artifacts

### Artifact Management Tools
- **`renameArtifact`** - Rename any artifact
- **`deleteArtifact`** - Delete an artifact from the project

### Canvas Manipulation Tools
- **`addArtifactToCanvas`** - Place an artifact on the canvas with optional positioning
- **`createRectangleOnCanvas`** - Create a rectangle shape on canvas

### Layout Management Tools
- **`saveCurrentLayout`** - Save current workspace layout configuration
- **`loadSavedLayout`** - Load a previously saved layout by name or ID
- **`deleteSavedLayout`** - Delete a saved layout

## Example: Complete Tool Implementation

Here's a complete example showing all aspects of a well-implemented tool:

```typescript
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
    try {
      // Validate inputs
      if (!artifactId || !newTitle) {
        return { success: false, error: "Missing required parameters" };
      }
      
      // Perform operation using hook
      const success = await updateArtifact(artifactId, { title: newTitle });
      
      // Return structured result
      return { 
        success, 
        artifactId, 
        newTitle,
        message: success ? `Renamed to "${newTitle}"` : "Failed to rename"
      };
    } catch (error) {
      console.error("renameArtifact error:", error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      };
    }
  },
});
```

## Troubleshooting

### Tool Not Appearing
- Check that `useFrontendTool` is called within the component body (not in a callback)
- Verify the component is mounted and rendering
- Check browser console for CopilotKit errors

### Tool Not Being Called by AI
- Improve the `description` to be more specific about when to use it
- Add more context about what the tool does
- Consider if parameters are too complex or unclear

### Handler Errors
- Add try/catch blocks around all async operations
- Return structured error objects instead of throwing
- Log errors for debugging: `console.error("Tool error:", error)`

### UI Not Updating
- Verify hooks are properly invalidating queries
- Check if CustomEvents are being dispatched and listened for
- Ensure React Query cache is being updated

## Migration Guide

When adding a new UI capability, follow these steps:

1. **Implement the core feature** (component, hook, or API)
2. **Add the tool** in `ChatInterface.tsx`:
   ```typescript
   useFrontendTool({
     name: "yourToolName",
     description: "Clear description",
     parameters: [...],
     handler: async (args) => { /* implementation */ }
   });
   ```
3. **Test manually** through chat interface
4. **Document** the tool in this file's "Current Implemented Tools" section
5. **Update** any relevant documentation (README, VISION, etc.)

## Future Enhancements

Potential tool additions for future development:
- Duplicate artifact
- Export/import project
- Search artifacts by content
- Batch operations (e.g., delete multiple artifacts)
- Canvas zoom and pan controls
- Theme customization
- User preferences management

## References

- CopilotKit Documentation: https://docs.copilotkit.ai
- Project Architecture: `VISION.md`
- Implementation Notes: `IMPLEMENTATION_NOTES.md`
- Coding Conventions: `.cursorrules`
