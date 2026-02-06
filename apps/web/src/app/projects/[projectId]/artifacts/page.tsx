"use client";

import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useState, useCallback, useEffect, useMemo } from "react";
import { useDndContext } from "@dnd-kit/core";
import { ProjectLayoutContainer } from "@/components/layout/ProjectLayoutContainer";
import { useArtifacts } from "@/hooks/useArtifacts";
import { useProjects } from "@/hooks/useProjects";
import { useSavedLayouts } from "@/hooks/useSavedLayouts";
import { type LayoutPane } from "@/types/projects";
import { splitPane, generateLayoutName } from "@/lib/projectLayoutTransforms";
import { snapZoneToDirection, type ProjectSnapZone } from "@/hooks/useProjectSnapDetection";
import { useDragContext } from "../layout";

export default function ProjectArtifactsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = params?.projectId as string;
  const { artifacts, loading } = useArtifacts(projectId);
  const { getProject } = useProjects();
  const project = getProject(projectId);
  
  // Get drag context from layout
  const { draggedItem, setDraggedItem, dragPosition, setDragPosition } = useDragContext();
  const dndContext = useDndContext();
  
  // Saved layouts hook
  const { 
    savedLayouts, 
    createSavedLayout,
    updateSavedLayout, 
    getSavedLayout,
  } = useSavedLayouts(projectId);
  
  const [activeSnapZone, setActiveSnapZone] = useState<ProjectSnapZone | null>(null);
  
  // Selection state: tracks whether viewing a single artifact (fullscreen) or a saved layout
  type SelectedItem = 
    | { type: 'artifact'; artifactId: string }
    | { type: 'layout'; layoutId: string };
  const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);
  
  // Derive currentLayout from selectedItem (memoized to prevent infinite re-renders)
  // Use a stable pane ID for fullscreen layouts to avoid recreating layout objects
  const currentLayout: LayoutPane | null = useMemo(() => {
    if (!selectedItem) return null;
    
    if (selectedItem.type === 'artifact') {
      // Fullscreen view: create stable layout with artifact ID as pane ID
      // This ensures we return the same layout object reference for the same artifact
      return {
        id: `fullscreen-${selectedItem.artifactId}`,
        type: 'artifact',
        artifactId: selectedItem.artifactId,
      };
    } else {
      // Layout view: get from saved layouts
      const savedLayout = getSavedLayout(selectedItem.layoutId);
      return savedLayout?.layout || null;
    }
  }, [selectedItem, getSavedLayout]);
  
  // Initialize selection from URL query params or default to first artifact
  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'artifacts/page.tsx:urlSyncEffect',message:'URL sync effect running',data:{artifactParam:searchParams.get('artifact'),layoutParam:searchParams.get('layout'),currentSelectedType:selectedItem?.type,currentSelectedId:selectedItem?.type==='artifact'?selectedItem.artifactId:selectedItem?.layoutId},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2,H5'})}).catch(()=>{});
    // #endregion
    // Check URL query params for artifact or layout selection
    const artifactParam = searchParams.get('artifact');
    const layoutParam = searchParams.get('layout');
    
    if (artifactParam && artifacts.some(a => a.id === artifactParam)) {
      // Select artifact from URL (only if different)
      if (selectedItem?.type !== 'artifact' || selectedItem?.artifactId !== artifactParam) {
        setSelectedItem({ type: 'artifact', artifactId: artifactParam });
      }
    } else if (layoutParam && savedLayouts.some(l => l.id === layoutParam)) {
      // Select layout from URL (only if different)
      if (selectedItem?.type !== 'layout' || selectedItem?.layoutId !== layoutParam) {
        setSelectedItem({ type: 'layout', layoutId: layoutParam });
      }
    } else if (!selectedItem && artifacts.length > 0) {
      // Default to first artifact
      setSelectedItem({ type: 'artifact', artifactId: artifacts[0].id });
    }
  }, [artifacts, savedLayouts, searchParams, selectedItem]);

  // Handle drag end events from the DndContext in parent layout
  useEffect(() => {
    const handleDragEndEvent = async (event: CustomEvent) => {
      const { over } = event.detail;
      
      // Check if dropped onto a canvas
      if (over && over.id && typeof over.id === 'string' && over.id.startsWith('canvas-drop-zone-')) {
        const canvasId = over.id.replace('canvas-drop-zone-', '');
        
        if (draggedItem) {
          // Calculate drop position within canvas
          const canvasElement = document.querySelector(`[data-canvas-id="${canvasId}"]`);
          if (canvasElement && dragPosition) {
            const rect = canvasElement.getBoundingClientRect();
            const x = Math.max(0, dragPosition.x - rect.left - 150); // Center the artifact (300px width / 2)
            const y = Math.max(0, dragPosition.y - rect.top - 100); // Center the artifact (200px height / 2)
            
            // Dispatch event to add artifact to canvas
            window.dispatchEvent(new CustomEvent('addArtifactToCanvas', {
              detail: {
                canvasId,
                artifactId: draggedItem.artifactId,
                artifactType: draggedItem.artifactType,
                title: draggedItem.title,
                x,
                y,
              }
            }));
          }
        }
      }
      // Check if we have an active snap zone and dragged item (for layout splitting)
      else if (activeSnapZone && draggedItem && currentLayout) {
        const direction = snapZoneToDirection(activeSnapZone.type);
        const targetPaneId = activeSnapZone.targetPaneId || null;
        
        // Apply layout transformation
        const newLayout = splitPane(
          currentLayout,
          targetPaneId,
          direction,
          draggedItem.artifactId
        );
        
        // Check if we're transitioning from artifact view to layout view
        // (first time combining two artifacts)
        if (selectedItem?.type === 'artifact') {
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'artifacts/page.tsx:beforeCreateLayout',message:'Creating new layout from artifact view',data:{currentSelectedType:selectedItem?.type,currentArtifactId:selectedItem?.artifactId},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H2'})}).catch(()=>{});
          // #endregion
          // Auto-create a new saved layout
          const layoutName = generateLayoutName(newLayout, artifacts);
          const savedLayout = await createSavedLayout(layoutName, newLayout);
          
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'artifacts/page.tsx:afterCreateLayout',message:'Layout created',data:{createdLayoutId:savedLayout?.id,layoutName:layoutName},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H4'})}).catch(()=>{});
          // #endregion
          
          if (savedLayout) {
            // Transition selection to the new layout by navigating to the new URL
            // #region agent log
            fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'artifacts/page.tsx:navigateToLayout',message:'Navigating to new layout',data:{newLayoutId:savedLayout.id},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'H2'})}).catch(()=>{});
            // #endregion
            router.push(`/projects/${projectId}/artifacts?layout=${savedLayout.id}`);
          }
        } else if (selectedItem?.type === 'layout') {
          // Already viewing a layout - update it with the new pane
          await updateSavedLayout(selectedItem.layoutId, newLayout);
        }
      }
      
      // Clear snap zone
      setActiveSnapZone(null);
    };
    
    // We need to intercept drag end from the parent DndContext
    // Listen for a custom event we'll dispatch from the layout
    window.addEventListener('artifactDragEnd' as any, handleDragEndEvent as EventListener);
    
    return () => {
      window.removeEventListener('artifactDragEnd' as any, handleDragEndEvent as EventListener);
    };
  }, [draggedItem, dragPosition, activeSnapZone, currentLayout, selectedItem, artifacts, createSavedLayout, updateSavedLayout]);

  // Handler for layout changes (e.g., from closing panes, resizing)
  const handleLayoutChange = useCallback(async (newLayout: LayoutPane | null) => {
    if (selectedItem?.type === 'layout' && newLayout) {
      // Update the saved layout
      await updateSavedLayout(selectedItem.layoutId, newLayout);
    }
    // Note: For artifact views, layout is derived from selectedItem, no persistence needed
  }, [selectedItem, updateSavedLayout]);

  const handleSnapZoneChange = useCallback((snapZone: ProjectSnapZone | null) => {
    setActiveSnapZone(snapZone);
  }, []);

  return (
    <div className="py-4 h-full flex flex-col content-region">
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-gray-500">Loading project...</div>
        </div>
      ) : artifacts.length > 0 ? (
        <ProjectLayoutContainer
          projectId={projectId}
          artifacts={artifacts}
          layout={currentLayout}
          onLayoutChange={handleLayoutChange}
          dragPosition={dragPosition}
          isDragging={draggedItem !== null}
          onSnapZoneChange={handleSnapZoneChange}
        />
      ) : (
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-gray-500">
            <p className="mb-2">No artifacts available</p>
            <p className="text-sm">Try refreshing the page or creating a new project.</p>
          </div>
        </div>
      )}
    </div>
  );
}
