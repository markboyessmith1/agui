"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { type LayoutPane } from "@/types/projects";
import { type Artifact } from "@/types/projects";
import { LayoutPaneRenderer } from "./LayoutPaneRenderer";
import { ProjectDropZoneOverlay } from "./ProjectDropZoneOverlay";
import { useProjectSnapDetection } from "@/hooks/useProjectSnapDetection";
import { removePane, getAllArtifactPanes } from "@/lib/projectLayoutTransforms";

interface ProjectLayoutContainerProps {
  projectId: string;
  artifacts: Artifact[];
  layout: LayoutPane | null;
  onLayoutChange: (layout: LayoutPane | null) => void;
  dragPosition: { x: number; y: number } | null;
  isDragging: boolean;
  onSnapZoneChange?: (snapZone: ProjectSnapZone | null) => void;
}

export function ProjectLayoutContainer({
  projectId,
  artifacts,
  layout,
  onLayoutChange,
  dragPosition,
  isDragging,
  onSnapZoneChange,
}: ProjectLayoutContainerProps) {
  // #region agent log
  fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ProjectLayoutContainer.tsx:21',message:'ProjectLayoutContainer render',data:{layoutId:layout?.id,renderTime:Date.now()},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H4'})}).catch(()=>{});
  // #endregion
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerBounds, setContainerBounds] = useState<{ width: number; height: number; top: number; left: number; right: number; bottom: number } | null>(null);

  // Update container bounds on mount, window resize, AND when containerRef becomes available
  useEffect(() => {
    const updateBounds = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerBounds(prev => {
          // Only update if dimensions actually changed to avoid infinite loops
          if (prev && 
              prev.width === rect.width && 
              prev.height === rect.height && 
              prev.top === rect.top && 
              prev.left === rect.left &&
              prev.right === rect.right &&
              prev.bottom === rect.bottom) {
            return prev;
          }
          return {
            width: rect.width,
            height: rect.height,
            top: rect.top,
            left: rect.left,
            right: rect.right,
            bottom: rect.bottom,
          };
        });
      }
    };

    // Call immediately and also set up resize listener
    updateBounds();
    
    // Also try again on next tick to catch ref attachment
    const timer = setTimeout(updateBounds, 0);
    
    window.addEventListener('resize', updateBounds);
    return () => {
      window.removeEventListener('resize', updateBounds);
      clearTimeout(timer);
    };
  }, []); // Keep empty deps - only run once on mount

  // Snap detection
  const activeSnapZone = useProjectSnapDetection({
    containerBounds,
    dragPosition,
    layoutPane: layout,
    isDragging,
  });

  // Notify parent of snap zone changes
  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ProjectLayoutContainer.tsx:75',message:'onSnapZoneChange effect running',data:{hasCallback:!!onSnapZoneChange,activeSnapZone:activeSnapZone?JSON.stringify(activeSnapZone):'null'},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2,H5'})}).catch(()=>{});
    // #endregion
    if (onSnapZoneChange) {
      onSnapZoneChange(activeSnapZone);
    }
  }, [activeSnapZone, onSnapZoneChange]);

  // Handle pane close
  const handleClosePane = useCallback((paneId: string) => {
    if (!layout) return;

    const newLayout = removePane(layout, paneId);
    
    // If no layout remains, create a new one with the first artifact
    if (!newLayout && artifacts.length > 0) {
      const remainingArtifacts = artifacts.filter(a => {
        const panes = getAllArtifactPanes(layout);
        return !panes.some(p => p.artifactId === a.id && p.id === paneId);
      });
      
      if (remainingArtifacts.length > 0) {
        // Create layout with first remaining artifact
        onLayoutChange({
          id: `pane-${Date.now()}`,
          type: 'artifact',
          artifactId: remainingArtifacts[0].id,
        });
      } else {
        // No artifacts left, set to null
        onLayoutChange(null);
      }
    } else {
      onLayoutChange(newLayout);
    }
  }, [layout, artifacts, onLayoutChange]);

  // Handle layout updates (for resize)
  const handleUpdateLayout = useCallback((updater: (layout: LayoutPane) => LayoutPane) => {
    if (layout) {
      onLayoutChange(updater(layout));
    }
  }, [layout, onLayoutChange]);

  if (!layout) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center text-gray-500">
          <p className="mb-2">No artifacts in layout</p>
          <p className="text-sm">Drag an artifact from the sidebar to get started</p>
        </div>
      </div>
    );
  }

  const bounds = containerBounds ? {
    width: containerBounds.width,
    height: containerBounds.height,
  } : undefined;

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {/* Render layout panes */}
      <LayoutPaneRenderer
        pane={layout}
        allArtifacts={artifacts}
        onClose={handleClosePane}
        onUpdateLayout={handleUpdateLayout}
        containerBounds={bounds}
      />

      {/* Drop zone overlay */}
      <ProjectDropZoneOverlay snapZone={activeSnapZone} containerBounds={containerBounds} />
    </div>
  );
}
