"use client";

import { useState, useEffect, useCallback } from "react";
import { useArtifacts } from "@/hooks/useArtifacts";
import { type Artifact, type ArtifactType } from "@/types/projects";
import { type CanvasData } from "@/types/canvas";
import { RoomProvider } from "@/lib/liveblocks";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap } from "@liveblocks/client";
import { Whiteboard, type WhiteboardActions } from "./Whiteboard";
import { DocumentView } from "./DocumentView";
import { DashboardView } from "./DashboardView";
import { DataTableView } from "./DataTableView";
import { ArtifactTabs } from "./ArtifactTabs";
import { CanvasToolbar } from "./CanvasToolbar";
import { ArtifactProvider, useArtifactContext } from "@/contexts/ArtifactContext";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { PanelLeftOpen } from "lucide-react";

interface DefaultCanvasViewProps {
  projectId: string;
  artifacts: Artifact[];
  onWhiteboardActionsReady?: (actions: WhiteboardActions | null) => void;
  isSidebarCollapsed?: boolean;
  onExpandSidebar?: () => void;
}

function DefaultCanvasViewInner({ projectId, artifacts, onWhiteboardActionsReady, isSidebarCollapsed, onExpandSidebar }: DefaultCanvasViewProps) {
  const { currentArtifactId, setCurrentArtifact } = useArtifactContext();
  const { createArtifact, deleteArtifact } = useArtifacts(projectId);
  const [whiteboardActions, setWhiteboardActions] = useState<WhiteboardActions | undefined>();
  const [openArtifactIds, setOpenArtifactIds] = useState<string[]>([artifacts[0]?.id].filter(Boolean));

  const currentArtifact = artifacts.find((a) => a.id === currentArtifactId) || artifacts[0];
  const openArtifacts = artifacts.filter((a) => openArtifactIds.includes(a.id));

  // Update current artifact if it no longer exists in artifacts list
  useEffect(() => {
    if (!currentArtifact && artifacts.length > 0) {
      setCurrentArtifact(artifacts[0].id);
    }
  }, [currentArtifact, artifacts, setCurrentArtifact]);

  // Forward whiteboard actions to parent
  useEffect(() => {
    if (onWhiteboardActionsReady) {
      if (currentArtifact?.type === 'canvas' && whiteboardActions) {
        onWhiteboardActionsReady(whiteboardActions);
      } else {
        onWhiteboardActionsReady(null);
      }
    }
  }, [whiteboardActions, currentArtifact, onWhiteboardActionsReady]);
  
  // Listen for global "addArtifactToCanvas" events and add artifacts to the active canvas
  useEffect(() => {
    const handleAddArtifactToCanvas = (event: CustomEvent) => {
      const { artifactId, artifactType, title, x, y } = event.detail;
      
      // Only handle if we're currently viewing a canvas
      if (currentArtifact?.type === 'canvas' && whiteboardActions?.insertArtifactShape) {
        // Use provided coordinates or calculate center position
        let finalX: number;
        let finalY: number;
        
        if (x !== undefined && y !== undefined) {
          // Use provided coordinates
          finalX = x;
          finalY = y;
        } else {
          // Calculate center position
          const canvasElement = document.querySelector('svg.w-full.h-full');
          if (canvasElement) {
            const rect = canvasElement.getBoundingClientRect();
            finalX = Math.max(0, (rect.width / 2) - 100);
            finalY = Math.max(0, (rect.height / 2) - 75);
          } else {
            // Fallback if canvas not found
            finalX = 100;
            finalY = 100;
          }
        }
        
        whiteboardActions.insertArtifactShape(artifactId, artifactType, title, finalX, finalY);
      }
    };
    
    window.addEventListener('addArtifactToCanvas' as any, handleAddArtifactToCanvas);
    return () => window.removeEventListener('addArtifactToCanvas' as any, handleAddArtifactToCanvas);
  }, [currentArtifact, whiteboardActions]);

  // Listen for "insertCanvasShape" events to create shapes on canvas
  useEffect(() => {
    const handleInsertCanvasShape = (event: CustomEvent) => {
      const { type, x, y } = event.detail;
      
      // Only handle if we're currently viewing a canvas and have whiteboard actions
      if (currentArtifact?.type === 'canvas' && whiteboardActions) {
        if (type === 'rectangle' && whiteboardActions.insertRectangle) {
          // insertRectangle doesn't take parameters, it creates at a default position
          // In the future, this could be enhanced to support positioning
          whiteboardActions.insertRectangle();
        }
      }
    };
    
    window.addEventListener('insertCanvasShape' as any, handleInsertCanvasShape);
    return () => window.removeEventListener('insertCanvasShape' as any, handleInsertCanvasShape);
  }, [currentArtifact, whiteboardActions]);

  // Listen for artifacts added from chat
  useEffect(() => {
    const handleArtifactAdded = (event: CustomEvent) => {
      if (event.detail.projectId === projectId) {
        // Switch to the newly added artifact
        setCurrentArtifact(event.detail.artifactId);
      }
    };
    
    window.addEventListener('artifactAddedToCanvas', handleArtifactAdded as EventListener);
    return () => window.removeEventListener('artifactAddedToCanvas', handleArtifactAdded as EventListener);
  }, [projectId, setCurrentArtifact]);

  const handleCreateArtifact = async (type: ArtifactType) => {
    const typeLabels: Record<ArtifactType, string> = {
      canvas: "New Canvas",
      document: "New Document",
      dashboard: "New Dashboard",
      data_table: "New Data Table",
    };
    
    const newArtifact = await createArtifact(type, typeLabels[type], {});
    if (newArtifact) {
      // Switch to the newly created artifact
      setCurrentArtifact(newArtifact.id);
    }
  };

  const handleDeleteArtifact = async (artifactId: string) => {
    if (artifacts.length <= 1) {
      alert("Cannot delete the last artifact in the project.");
      return;
    }
    await deleteArtifact(artifactId);
  };

  const handleAddTabForArtifact = useCallback((artifactId: string) => {
    if (!openArtifactIds.includes(artifactId)) {
      setOpenArtifactIds([...openArtifactIds, artifactId]);
    }
    setCurrentArtifact(artifactId);
  }, [openArtifactIds, setCurrentArtifact]);

  // Listen for artifacts dragged onto canvas to open them in tabs
  useEffect(() => {
    const handleOpenArtifactTab = (event: CustomEvent) => {
      const { artifactId } = event.detail;
      // Open the artifact in a new tab and switch to it
      handleAddTabForArtifact(artifactId);
    };
    
    window.addEventListener('openArtifactTab', handleOpenArtifactTab as EventListener);
    return () => window.removeEventListener('openArtifactTab', handleOpenArtifactTab as EventListener);
  }, [handleAddTabForArtifact]);

  const handleCloseTab = (artifactId: string) => {
    if (openArtifactIds.length <= 1) {
      return; // Keep at least one tab open
    }
    const newOpenIds = openArtifactIds.filter((id) => id !== artifactId);
    setOpenArtifactIds(newOpenIds);
    
    // If closing the current tab, switch to another
    if (currentArtifactId === artifactId) {
      const currentIndex = openArtifactIds.findIndex((id) => id === artifactId);
      const nextId = openArtifactIds[currentIndex + 1] || openArtifactIds[currentIndex - 1];
      if (nextId) {
        setCurrentArtifact(nextId);
      }
    }
  };

  const renderArtifactContent = () => {
    if (!currentArtifact) {
      return (
        <div className="flex items-center justify-center h-full bg-white">
          <div className="text-gray-500">No artifact selected</div>
        </div>
      );
    }

    switch (currentArtifact.type) {
      case "canvas":
        const roomId = currentArtifact.id;
        return (
          <RoomProvider
            id={roomId}
            initialPresence={{ selectedShape: null }}
            initialStorage={{ 
              shapes: new LiveMap(),
              layoutMode: 'freeform',
              layoutRegions: new LiveMap()
            }}
          >
            <ClientSideSuspense
              fallback={<LoadingSpinner className="h-full" />}
            >
              {() => (
                <Whiteboard 
                  onActionsReady={setWhiteboardActions} 
                  artifacts={artifacts}
                  canvasId={currentArtifact.id}
                />
              )}
            </ClientSideSuspense>
          </RoomProvider>
        );
      case "document":
        return <DocumentView artifact={currentArtifact} />;
      case "dashboard":
        return <DashboardView artifact={currentArtifact} />;
      case "data_table":
        return <DataTableView artifact={currentArtifact} />;
      default:
        return (
          <div className="flex items-center justify-center h-full bg-white">
            <div className="text-gray-500">Unknown artifact type</div>
          </div>
        );
    }
  };

  return (
    <div className="w-full h-full overflow-hidden flex flex-col relative px-4 py-3">
      {/* Top bar with tabs only - fixed positioning for canvas */}
      {currentArtifact?.type === "canvas" ? (
        <div className="z-[9999] flex items-center gap-2">
          {/* Expand sidebar button - only shown when sidebar is collapsed */}
          {isSidebarCollapsed && onExpandSidebar && (
            <button
              onClick={onExpandSidebar}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors flex-shrink-0 bg-white rounded-lg shadow-lg border border-gray-200"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <ArtifactTabs
            openArtifacts={openArtifacts}
            allArtifacts={artifacts}
            currentArtifact={currentArtifact}
            onTabChange={setCurrentArtifact}
            onAddTabForArtifact={handleAddTabForArtifact}
            onCloseTab={handleCloseTab}
            onCreateArtifact={handleCreateArtifact}
            onDeleteArtifact={handleDeleteArtifact}
          />
        </div>
      ) : (
        <div className="">
          <div className="px-4 py-2 flex items-center gap-2">
            {/* Expand sidebar button - only shown when sidebar is collapsed */}
            {isSidebarCollapsed && onExpandSidebar && (
              <button
                onClick={onExpandSidebar}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors flex-shrink-0"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <ArtifactTabs
              openArtifacts={openArtifacts}
              allArtifacts={artifacts}
              currentArtifact={currentArtifact}
              onTabChange={setCurrentArtifact}
              onAddTabForArtifact={handleAddTabForArtifact}
              onCloseTab={handleCloseTab}
              onCreateArtifact={handleCreateArtifact}
              onDeleteArtifact={handleDeleteArtifact}
            />
          </div>
        </div>
      )}
      
      {/* Content area */}
      <div className="flex-1 overflow-hidden">
        {renderArtifactContent()}
      </div>

      {/* Floating toolbar at bottom center (only for canvas) */}
      {currentArtifact?.type === "canvas" && whiteboardActions && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-[9999]">
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 px-3 py-2">
            <CanvasToolbar actions={whiteboardActions} />
          </div>
        </div>
      )}
    </div>
  );
}

export function DefaultCanvasView({ projectId, artifacts, onWhiteboardActionsReady, isSidebarCollapsed, onExpandSidebar }: DefaultCanvasViewProps) {
  const initialArtifactId = artifacts[0]?.id || undefined;

  return (
    <ArtifactProvider initialArtifactId={initialArtifactId}>
      <DefaultCanvasViewInner 
        projectId={projectId} 
        artifacts={artifacts}
        onWhiteboardActionsReady={onWhiteboardActionsReady}
        isSidebarCollapsed={isSidebarCollapsed}
        onExpandSidebar={onExpandSidebar}
      />
    </ArtifactProvider>
  );
}
