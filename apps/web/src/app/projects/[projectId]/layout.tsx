"use client";

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useCallback, useMemo, createContext, useContext } from "react";
import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { ChatNavPanel } from "@/components/layout/ChatNavPanel";
import { useSavedLayouts } from "@/hooks/useSavedLayouts";
import { useProjects } from "@/hooks/useProjects";
import { useArtifacts } from "@/hooks/useArtifacts";
import { type SelectedItem, type LayoutPane, type ArtifactType } from "@/types/projects";
import { motion } from "motion/react";
import { springPresets } from "@/lib/motion-config";

// Drag context for sharing drag state between layout and pages
type DraggedItem = { artifactId: string; artifactType: ArtifactType; title: string; source: string } | null;
type DragContextType = {
  draggedItem: DraggedItem;
  setDraggedItem: (item: DraggedItem) => void;
  dragPosition: { x: number; y: number } | null;
  setDragPosition: (pos: { x: number; y: number } | null) => void;
};

const DragContext = createContext<DragContextType | undefined>(undefined);

export function useDragContext() {
  const context = useContext(DragContext);
  if (!context) {
    throw new Error('useDragContext must be used within ProjectLayout');
  }
  return context;
}

// Icon components for artifact types
function ArtifactIcon({ type }: { type: ArtifactType }) {
  const iconClass = "w-5 h-5";
  
  switch (type) {
    case "canvas":
      return (
        <svg className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
        </svg>
      );
    case "document":
      return (
        <svg className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case "dashboard":
      return (
        <svg className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case "data_table":
      return (
        <svg className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      );
    case "kanban":
      return (
        <svg className={iconClass} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      );
  }
}

// Drag overlay component showing the artifact being dragged
function DragOverlayContent({ artifactType, title }: { artifactType: ArtifactType; title: string }) {
  const badgeStyles: Record<ArtifactType, string> = {
    canvas: "bg-purple-100 text-purple-700",
    document: "bg-blue-100 text-blue-700",
    dashboard: "bg-green-100 text-green-700",
    data_table: "bg-orange-100 text-orange-700",
    kanban: "bg-pink-100 text-pink-700",
  };

  return (
    <motion.div 
      className="w-[200px] h-[150px] bg-white rounded-lg shadow-lg border-2 border-indigo-500 p-4 cursor-move"
      initial={{ scale: 1, opacity: 0.9, rotate: 0 }}
      animate={{ scale: 1.05, opacity: 0.95, rotate: 3 }}
      transition={springPresets.snappy}
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="text-gray-600 flex-shrink-0">
          <ArtifactIcon type={artifactType} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm text-gray-900 truncate mb-2">
            {title}
          </h3>
          <span className={`px-2 py-0.5 text-xs font-medium rounded ${badgeStyles[artifactType]}`}>
            {artifactType === "data_table" ? "Data Table" : artifactType.charAt(0).toUpperCase() + artifactType.slice(1)}
          </span>
        </div>
      </div>
      <div className="text-xs text-gray-500 mt-4">
        Artifact Reference
      </div>
    </motion.div>
  );
}

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = params?.projectId as string;
  const { getProject } = useProjects();
  const { artifacts } = useArtifacts(projectId);
  const project = getProject(projectId);
  
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Drag and drop state
  const [draggedItem, setDraggedItem] = useState<DraggedItem>(null);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  
  // Configure DnD sensors with activation constraint
  // Require 8px movement before drag starts (allows clicks to work)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Saved layouts hook
  const { 
    savedLayouts, 
    renameSavedLayout,
    deleteSavedLayout,
    getSavedLayout,
  } = useSavedLayouts(projectId);

  // Determine variant based on pathname
  const isArtifactsView = pathname?.includes('/artifacts');
  const variant = isArtifactsView ? 'artifacts' : 'homeview';

  // Derive selection state from URL (for artifacts view only)
  const selectedItem: SelectedItem | null = useMemo(() => {
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'layout.tsx:deriveSelectedItem',message:'Deriving selectedItem from URL',data:{isArtifactsView:isArtifactsView,artifactParam:searchParams.get('artifact'),layoutParam:searchParams.get('layout'),savedLayoutsCount:savedLayouts.length},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H5'})}).catch(()=>{});
    // #endregion
    if (!isArtifactsView) return null;
    
    const artifactParam = searchParams.get('artifact');
    const layoutParam = searchParams.get('layout');
    
    if (artifactParam && artifacts.some(a => a.id === artifactParam)) {
      return { type: 'artifact', artifactId: artifactParam };
    } else if (layoutParam && savedLayouts.some(l => l.id === layoutParam)) {
      return { type: 'layout', layoutId: layoutParam };
    }
    
    return null;
  }, [isArtifactsView, searchParams, artifacts, savedLayouts]);

  // Derive currentLayout from selectedItem (for artifacts view only)
  const currentLayout: LayoutPane | null = useMemo(() => {
    if (!selectedItem) return null;
    
    if (selectedItem.type === 'artifact') {
      return {
        id: `fullscreen-${selectedItem.artifactId}`,
        type: 'artifact',
        artifactId: selectedItem.artifactId,
      };
    } else {
      const savedLayout = getSavedLayout(selectedItem.layoutId);
      return savedLayout?.layout || null;
    }
  }, [selectedItem, getSavedLayout]);

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev);
  }, []);

  // Navigate to artifacts view when user wants to view an artifact in fullscreen
  const handleArtifactFullscreen = useCallback((artifactId: string) => {
    router.push(`/projects/${projectId}/artifacts?artifact=${artifactId}`);
  }, [projectId, router]);

  // Navigate to artifacts view when user wants to apply a layout
  const handleApplyLayout = useCallback((layoutId: string) => {
    router.push(`/projects/${projectId}/artifacts?layout=${layoutId}`);
  }, [projectId, router]);

  // For saved layout management (no-op in homeview, handled in artifacts page)
  const handleSaveLayout = useCallback(async (name: string) => {
    console.log('[ProjectLayout] Save layout called:', name);
  }, []);

  const handleRenameLayout = useCallback(async (layoutId: string, name: string) => {
    await renameSavedLayout(layoutId, name);
  }, [renameSavedLayout]);

  const handleDeleteLayout = useCallback(async (layoutId: string) => {
    await deleteSavedLayout(layoutId);
  }, [deleteSavedLayout]);
  
  // Handle drag start
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    if (active.data.current) {
      const data = active.data.current as any;
      setDraggedItem({
        artifactId: data.artifactId,
        artifactType: data.artifactType,
        title: data.title,
        source: data.source || 'sidebar',
      });
    }
    
    // Track mouse position during drag
    const handleMouseMove = (e: MouseEvent) => {
      setDragPosition({ x: e.clientX, y: e.clientY });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    
    // Clean up listener when drag ends
    const cleanup = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', cleanup);
    };
    window.addEventListener('mouseup', cleanup);
  }, []);
  
  // Handle drag end - dispatch event so artifacts page can handle it
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    // Dispatch event for artifacts page to handle
    window.dispatchEvent(new CustomEvent('artifactDragEnd', { detail: event }));
    
    // Clear drag state after a delay to allow page to handle the event
    setTimeout(() => {
      setDraggedItem(null);
      setDragPosition(null);
    }, 0);
  }, []);

  const dragContextValue = useMemo(() => ({
    draggedItem,
    setDraggedItem,
    dragPosition,
    setDragPosition,
  }), [draggedItem, dragPosition]);

  return (
    <DragContext.Provider value={dragContextValue}>
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex h-screen max-h-screen gap-4 pr-4">
          <ChatNavPanel 
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            variant={variant}
            // Selection state (for artifacts view)
            selectedItem={selectedItem}
            currentLayout={currentLayout}
            // Saved layouts props (for navigation)
            savedLayouts={savedLayouts}
            onArtifactFullscreen={handleArtifactFullscreen}
            onApplyLayout={handleApplyLayout}
            onSaveLayout={handleSaveLayout}
            onRenameLayout={handleRenameLayout}
            onDeleteLayout={handleDeleteLayout}
          />
          
          {/* Page content */}
          <div className={`flex-1 flex flex-col h-full transition-all duration-300 ${isSidebarCollapsed ? 'ml-4' : ''}`}>
            {children}
          </div>
        </div>
        
        {/* Drag overlay */}
        <DragOverlay>
          {draggedItem ? (
            <DragOverlayContent 
              artifactType={draggedItem.artifactType} 
              title={draggedItem.title} 
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </DragContext.Provider>
  );
}
