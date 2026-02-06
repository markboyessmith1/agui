# Add to Canvas Implementation

## Overview
This document describes the implementation of the "Add to Canvas" feature that allows users to convert inline artifacts (created in chat) into persistent tab views in the canvas.

## Implementation Date
January 29, 2026

## Feature Description
When artifacts (Canvas or Document) are created in the chat using the AI assistant, they initially appear as inline components. Users can now click an "Add to Canvas" button to convert these inline artifacts into persistent tabs that appear in the canvas tab bar.

## User Flow

1. **User requests artifact creation in chat**
   - User: "Create a canvas for brainstorming"
   - AI creates an inline Canvas component in the chat

2. **Inline artifact appears with "Add to Canvas" button**
   - The artifact displays inline in the chat with a prominent "Add to Canvas" button
   - Users can interact with the artifact (add shapes, write content, etc.)

3. **User clicks "Add to Canvas"**
   - Button creates a persistent artifact in the project
   - Button changes to "Added to Canvas" with a checkmark
   - The canvas view automatically switches to show the new tab

4. **Artifact appears as a tab in the canvas**
   - The artifact is now available in the tab bar at the top of the canvas
   - Users can switch between this and other artifacts
   - Changes are automatically saved

## Technical Implementation

### Modified Files

#### 1. `/apps/web/src/components/canvas/Canvas.tsx`
**Changes:**
- Added `inlineMode` prop (boolean) to indicate when component is rendered inline in chat
- Added `onAddToCanvas` callback prop for parent notification
- Added `isAddedToCanvas` state to track if artifact has been added
- Added `handleAddToCanvas` function that:
  - Creates a new artifact using `createArtifact` hook
  - Sets the artifact ID and marks as added
  - Dispatches `artifactAddedToCanvas` custom event
  - Calls optional `onAddToCanvas` callback
- Updated header UI to show:
  - "Add to Canvas" button when in inline mode and not yet added
  - "Added to Canvas" checkmark when in inline mode and added

#### 2. `/apps/web/src/components/document/Document.tsx`
**Changes:**
- Added `inlineMode` prop (boolean)
- Added `onAddToCanvas` callback prop
- Added `isAddedToCanvas` state
- Modified initialization logic to skip auto-creation of artifact when in inline mode
- Added `handleAddToCanvas` function with same behavior as Canvas
- Updated header UI with same button/checkmark pattern
- Disabled title editing when in inline mode until artifact is created

#### 3. `/apps/web/src/components/chat/ChatInterface.tsx`
**Changes:**
- Updated `createCanvas` tool render function to pass `inlineMode={true}` to Canvas component
- Updated `createDocument` tool render function to pass `inlineMode={true}` to Document component

#### 4. `/apps/web/src/components/canvas/DefaultCanvasView.tsx`
**Changes:**
- Added event listener for `artifactAddedToCanvas` custom event
- When event is received, automatically switches to the newly added artifact tab
- Event listener is scoped to the current project ID

### Key Design Decisions

1. **Inline Mode Flag**: Used a prop rather than creating separate components to maintain code reusability

2. **Custom Events**: Used browser custom events (`artifactAddedToCanvas`) to communicate between chat components and canvas view without prop drilling

3. **Visual Feedback**: Clear visual distinction between "Add to Canvas" (action button) and "Added to Canvas" (success state)

4. **Auto-switching**: Canvas automatically switches to newly added artifact for immediate user feedback

5. **Non-intrusive**: Only artifacts in inline mode show the button; existing tab artifacts remain unchanged

## Event System

### Custom Event: `artifactAddedToCanvas`
**Dispatched when:** User clicks "Add to Canvas" button
**Detail payload:**
```typescript
{
  artifactId: string;  // ID of newly created artifact
  projectId: string;   // ID of current project
}
```

**Listeners:**
- `DefaultCanvasView` - switches to the new artifact tab

## UI Components

### "Add to Canvas" Button
- **Color**: Indigo 600 background with white text
- **Icon**: Plus icon (svg)
- **Hover state**: Darkens to indigo 700
- **Text**: "Add to Canvas"

### "Added to Canvas" Indicator
- **Color**: Green 600 text
- **Icon**: Checkmark icon (svg)
- **Text**: "Added to Canvas"

## Future Enhancements

Potential improvements for future iterations:

1. **Natural Language Support**: Add a tool that AI can call to convert artifacts
   - User could say "pin this canvas" or "save this document"
   - AI would automatically call the conversion tool

2. **Bulk Operations**: Allow adding multiple inline artifacts at once

3. **Toast Notifications**: Show a toast when artifact is added to canvas

4. **Undo/Remove**: Add ability to "remove from canvas" to convert back to inline-only

5. **Auto-add Option**: User preference to automatically add all artifacts to canvas

## Testing Checklist

- [ ] Create canvas in chat - verify "Add to Canvas" button appears
- [ ] Click "Add to Canvas" - verify button changes to "Added to Canvas"
- [ ] Verify artifact appears in canvas tab bar
- [ ] Verify canvas view switches to new artifact
- [ ] Verify artifact data is preserved (shapes, content)
- [ ] Create document in chat - verify same behavior
- [ ] Test with multiple artifacts in sequence
- [ ] Verify existing tab artifacts are not affected
- [ ] Test in different projects (verify project isolation)

## Dependencies

- React hooks: `useState`, `useEffect`
- `useArtifacts` hook for artifact CRUD operations
- Browser Custom Events API
- CopilotKit `useFrontendTool` for tool registration

## Related Files

- `/apps/web/src/hooks/useArtifacts.ts` - Artifact management hook
- `/apps/web/src/types/projects.ts` - Artifact type definitions
- `/apps/web/src/contexts/ArtifactContext.tsx` - Current artifact state management
