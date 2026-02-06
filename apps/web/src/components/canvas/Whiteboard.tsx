"use client";

import { useCallback, useEffect, useState, useRef, memo } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  useStorage,
  useMutation,
  useMyPresence,
  useOthers,
  useHistory,
  useUndo,
  useRedo,
  useCanUndo,
  useCanRedo,
  useRoom,
  DEFAULT_ARTIFACT_SIZES,
  type LayoutRegion,
  generateLayoutRegionId,
} from "@/lib/liveblocks";
import { type Shape, type RectangleShape, type ArtifactShape } from "@/lib/liveblocks";
import { type Artifact, type ArtifactType } from "@/types/projects";
import { ResizableArtifactContainer } from "./ResizableArtifactContainer";
import { DocumentView } from "./DocumentView";
import { DashboardView } from "./DashboardView";
import { DataTableView } from "./DataTableView";
import { RoomProvider } from "@/lib/liveblocks";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap } from "@liveblocks/client";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useSnapDetection, applyMagneticEffect, type SnapZone } from "@/hooks/useSnapDetection";
import { DropZoneOverlay } from "./DropZoneOverlay";
import { DockedArtifactContainer } from "./DockedArtifactContainer";
import { applySnapTransform, undockArtifact } from "@/lib/layoutTransforms";

const COLORS = ["#DC2626", "#D97706", "#059669", "#7C3AED", "#DB2777"];

function getRandomInt(max: number) {
  return Math.floor(Math.random() * max);
}

function getRandomColor() {
  return COLORS[getRandomInt(COLORS.length)];
}

interface RectangleProps {
  id: string;
  shape: RectangleShape;
  selectionColor: string;
  onShapePointerDown: (id: string) => void;
}

function Rectangle({ id, shape, selectionColor, onShapePointerDown }: RectangleProps) {
  return (
    <rect
      x={shape.x}
      y={shape.y}
      width={100}
      height={100}
      fill={shape.fill}
      stroke={selectionColor}
      strokeWidth={selectionColor === "transparent" ? 0 : 3}
      rx={4}
      className="cursor-move"
      onPointerDown={(e) => {
        e.stopPropagation();
        onShapePointerDown(id);
      }}
    />
  );
}

// Render the appropriate artifact content based on type
interface ArtifactContentProps {
  artifact: Artifact;
  parentCanvasId: string;
}

const ArtifactContent = memo(function ArtifactContent({ artifact, parentCanvasId }: ArtifactContentProps) {
  switch (artifact.type) {
    case "document":
      return <DocumentView artifact={artifact} embedded />;
    case "dashboard":
      return <DashboardView artifact={artifact} embedded />;
    case "data_table":
      return <DataTableView artifact={artifact} embedded />;
    case "canvas":
      // Nested canvas - create a new Liveblocks room
      return (
        <RoomProvider
          id={artifact.id}
          initialPresence={{ selectedShape: null }}
          initialStorage={{ 
            shapes: new LiveMap(),
            layoutMode: 'freeform',
            layoutRegions: new LiveMap()
          }}
        >
          <ClientSideSuspense
            fallback={
              <div className="flex items-center justify-center h-full bg-gray-50">
                <div className="text-gray-400 text-sm">Loading nested canvas...</div>
              </div>
            }
          >
            {() => <NestedWhiteboard />}
          </ClientSideSuspense>
        </RoomProvider>
      );
    default:
      return (
        <div className="flex items-center justify-center h-full bg-gray-50">
          <div className="text-gray-400 text-sm">Unknown artifact type</div>
        </div>
      );
  }
});

// Simplified nested whiteboard (without artifacts support to avoid infinite nesting)
function NestedWhiteboard() {
  const shapes = useStorage((root) => root.shapes);
  const [myPresence, updateMyPresence] = useMyPresence();
  const selectedShape = myPresence.selectedShape;
  const others = useOthers();

  const insertRectangle = useMutation(({ storage, setMyPresence }) => {
    const shapes = storage.get("shapes");
    const shapeId = Date.now().toString();
    const shape: RectangleShape = {
      type: 'rectangle',
      x: getRandomInt(200),
      y: getRandomInt(150),
      fill: getRandomColor(),
    };
    shapes.set(shapeId, shape);
    setMyPresence({ selectedShape: shapeId }, { addToHistory: true });
  }, []);

  if (!shapes) {
    return <LoadingSpinner className="h-full" size="sm" />;
  }

  return (
    <svg className="w-full h-full bg-white">
      <defs>
        <pattern id="nested-dot-matrix" x="0" y="0" width="15" height="15" patternUnits="userSpaceOnUse">
          <circle cx="7.5" cy="7.5" r="0.75" fill="#e5e7eb" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#nested-dot-matrix)" />
      {Array.from(shapes.entries()).map(([shapeId, shape]: [string, Shape]) => {
        if (shape.type === 'rectangle') {
          let selectionColor = "transparent";
          if (selectedShape === shapeId) {
            selectionColor = "#3B82F6";
          } else if (others.some((user) => user.presence?.selectedShape === shapeId)) {
            selectionColor = "#10B981";
          }
          return (
            <rect
              key={shapeId}
              x={shape.x}
              y={shape.y}
              width={60}
              height={60}
              fill={shape.fill}
              stroke={selectionColor}
              strokeWidth={selectionColor === "transparent" ? 0 : 2}
              rx={3}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                updateMyPresence({ selectedShape: shapeId });
              }}
            />
          );
        }
        return null;
      })}
    </svg>
  );
}

interface ArtifactElementProps {
  shapeId: string;
  shape: ArtifactShape;
  artifact: Artifact | undefined;
  isSelected: boolean;
  selectionColor: string;
  parentCanvasId: string;
  onShapePointerDown: (id: string) => void;
  onResize: (shapeId: string, width: number, height: number, x: number, y: number) => void;
}

const ArtifactElement = memo(function ArtifactElement({ 
  shapeId, 
  shape, 
  artifact,
  isSelected,
  selectionColor, 
  parentCanvasId,
  onShapePointerDown,
  onResize,
}: ArtifactElementProps) {
  // Get dimensions with fallback to defaults
  const width = shape.width || DEFAULT_ARTIFACT_SIZES[shape.artifactType].width;
  const height = shape.height || DEFAULT_ARTIFACT_SIZES[shape.artifactType].height;

  const handleResize = useCallback((newWidth: number, newHeight: number, newX: number, newY: number) => {
    onResize(shapeId, newWidth, newHeight, newX, newY);
  }, [shapeId, onResize]);

  // If artifact data is not found, show a placeholder that can be selected/deleted
  if (!artifact) {
    return (
      <foreignObject 
        x={shape.x} 
        y={shape.y} 
        width={width} 
        height={height}
        onPointerDown={(e) => {
          e.stopPropagation();
          onShapePointerDown(shapeId);
        }}
      >
        <div 
          className="w-full h-full flex items-center justify-center bg-gray-100 rounded-[24px] border-2 border-dashed cursor-pointer"
          style={{
            borderColor: isSelected ? selectionColor : '#d1d5db',
          }}
        >
          <div className="text-center text-gray-500 p-4">
            <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-sm font-medium">Artifact not found</p>
            <p className="text-xs mt-1">{shape.title}</p>
            <p className="text-xs mt-2 text-gray-400">Select and press Delete to remove</p>
          </div>
        </div>
      </foreignObject>
    );
  }

  return (
    <ResizableArtifactContainer
      x={shape.x}
      y={shape.y}
      width={width}
      height={height}
      artifactType={shape.artifactType}
      title={shape.title}
      isSelected={isSelected}
      selectionColor={selectionColor}
      onPointerDown={() => onShapePointerDown(shapeId)}
      onResize={handleResize}
    >
      <ArtifactContent artifact={artifact} parentCanvasId={parentCanvasId} />
    </ResizableArtifactContainer>
  );
});

export interface WhiteboardActions {
  insertRectangle: () => void;
  insertArtifactShape: (artifactId: string, artifactType: ArtifactType, title: string, x: number, y: number) => void;
  deleteShape: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  selectedShape: string | null;
}

interface WhiteboardProps {
  onActionsReady?: (actions: WhiteboardActions) => void;
  artifacts?: Artifact[];
  canvasId?: string;
}

export function Whiteboard({ onActionsReady, artifacts = [], canvasId = '' }: WhiteboardProps) {
  const room = useRoom();
  const shapes = useStorage((root) => root.shapes);
  const layoutMode = useStorage((root) => root.layoutMode);
  const layoutRegions = useStorage((root) => root.layoutRegions);
  const [myPresence, updateMyPresence] = useMyPresence();
  const selectedShape = myPresence.selectedShape;
  const setSelectedShape = updateMyPresence;
  const others = useOthers();
  const history = useHistory();
  const undo = useUndo();
  const redo = useRedo();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();

  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  const [canvasBounds, setCanvasBounds] = useState<DOMRect | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [isExternalDragOver, setIsExternalDragOver] = useState(false);
  
  // Convert layoutRegions LiveMap to regular Map for snap detection
  const layoutRegionsMap = new Map(layoutRegions ? Array.from(layoutRegions.entries()) : []);
  
  // Snap detection
  const activeSnapZone = useSnapDetection({
    canvasBounds,
    dragPosition,
    existingShapes: shapes ? Array.from(shapes.values()) : [],
    layoutRegions: layoutRegionsMap,
    isDragging,
  });

  // Set up drop zone for artifacts from sidebar
  const { setNodeRef, isOver } = useDroppable({
    id: `canvas-drop-zone-${canvasId}`,
  });

  // Insert a new rectangle
  const insertRectangle = useMutation(({ storage, setMyPresence }) => {
    const shapes = storage.get("shapes");
    const shapeId = Date.now().toString();
    const shape: RectangleShape = {
      type: 'rectangle',
      x: getRandomInt(500),
      y: getRandomInt(300),
      fill: getRandomColor(),
    };
    shapes.set(shapeId, shape);
    setMyPresence({ selectedShape: shapeId }, { addToHistory: true });
  }, []);

  // Insert an artifact shape with default dimensions
  const insertArtifactShape = useMutation(({ storage, setMyPresence }, artifactId: string, artifactType: ArtifactType, title: string, x: number, y: number) => {
    const shapes = storage.get("shapes");
    const shapeId = Date.now().toString();
    const defaultSize = DEFAULT_ARTIFACT_SIZES[artifactType];
    const shape: ArtifactShape = {
      type: 'artifact',
      x,
      y,
      artifactId,
      artifactType,
      title,
      width: defaultSize.width,
      height: defaultSize.height,
    };
    shapes.set(shapeId, shape);
    setMyPresence({ selectedShape: shapeId }, { addToHistory: true });
  }, []);

  // Delete the selected shape
  const deleteShape = useMutation(({ storage, setMyPresence, self }) => {
    const selectedShapeId = self.presence.selectedShape;
    if (!selectedShapeId) return;

    const shapes = storage.get("shapes");
    shapes.delete(selectedShapeId);
    setMyPresence({ selectedShape: null }, { addToHistory: true });
  }, []);

  // Resize an artifact shape
  const resizeShape = useMutation(({ storage }, shapeId: string, width: number, height: number, x: number, y: number) => {
    const shapes = storage.get("shapes");
    const shape = shapes.get(shapeId);
    if (!shape || shape.type !== 'artifact') return;

    shapes.set(shapeId, {
      ...shape,
      width,
      height,
      x,
      y,
    });
  }, []);

  // Commit layout snap - dock an artifact to a snap zone
  const commitLayoutSnap = useMutation(
    ({ storage }, snapZone: SnapZone, artifactId: string, artifactType: ArtifactType, title: string) => {
      const layoutRegions = storage.get('layoutRegions');
      const layoutRegionsMap = new Map(Array.from(layoutRegions.entries()));
      
      // Get canvas bounds for calculations
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const canvasBounds = { width: rect.width, height: rect.height };
      
      // Apply snap transformation
      const newRegions = applySnapTransform(
        layoutRegionsMap,
        snapZone,
        artifactId,
        canvasBounds
      );
      
      // Update storage - delete all existing regions first
      Array.from(layoutRegions.keys()).forEach(key => {
        layoutRegions.delete(key);
      });
      newRegions.forEach((region, id) => {
        layoutRegions.set(id, region);
      });
      
      // Set layout mode to mixed (has both docked and free-form)
      storage.set('layoutMode', 'mixed');
      
      // Remove from free-form shapes if present
      const shapes = storage.get('shapes');
      const shapeToRemove = Array.from(shapes.entries()).find(
        ([_, shape]) => shape.type === 'artifact' && shape.artifactId === artifactId
      );
      if (shapeToRemove) {
        shapes.delete(shapeToRemove[0]);
      }
    },
    []
  );

  // Undock an artifact - convert from docked to free-form
  const undockArtifactMutation = useMutation(
    ({ storage }, regionId: string) => {
      const layoutRegions = storage.get('layoutRegions');
      const region = layoutRegions.get(regionId);
      if (!region || !region.artifactId) return;
      
      // Get canvas bounds
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const canvasBounds = { width: rect.width, height: rect.height };
      
      // Get artifact info before removing region
      const artifactId = region.artifactId;
      const artifact = artifacts.find(a => a.id === artifactId);
      if (!artifact) return;
      
      // Calculate free-form position (center of region)
      const freeformX = region.bounds.x + region.bounds.width / 2 - DEFAULT_ARTIFACT_SIZES[artifact.type].width / 2;
      const freeformY = region.bounds.y + region.bounds.height / 2 - DEFAULT_ARTIFACT_SIZES[artifact.type].height / 2;
      
      // Remove from docked regions
      layoutRegions.delete(regionId);
      
      // Add to free-form shapes
      const shapes = storage.get('shapes');
      const shapeId = Date.now().toString();
      const shape: ArtifactShape = {
        type: 'artifact',
        x: Math.max(0, freeformX),
        y: Math.max(0, freeformY),
        artifactId: artifact.id,
        artifactType: artifact.type,
        title: artifact.title,
        width: DEFAULT_ARTIFACT_SIZES[artifact.type].width,
        height: DEFAULT_ARTIFACT_SIZES[artifact.type].height,
      };
      shapes.set(shapeId, shape);
      
      // Update layout mode
      if (layoutRegions.size === 0) {
        storage.set('layoutMode', 'freeform');
      }
    },
    [artifacts]
  );

  // Expose actions to parent component
  useEffect(() => {
    if (onActionsReady) {
      onActionsReady({
        insertRectangle,
        insertArtifactShape,
        deleteShape,
        undo,
        redo,
        canUndo,
        canRedo,
        selectedShape,
      });
    }
  }, [onActionsReady, insertRectangle, insertArtifactShape, deleteShape, undo, redo, canUndo, canRedo, selectedShape]);

  // Update external drag over state
  useEffect(() => {
    setIsExternalDragOver(isOver);
  }, [isOver]);

  // Listen for addArtifactToCanvas events
  useEffect(() => {
    const handleAddArtifact = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { canvasId: targetCanvasId, artifactId, artifactType, title, x, y } = customEvent.detail;
      
      // Only handle if this is the target canvas
      if (targetCanvasId === canvasId) {
        insertArtifactShape(artifactId, artifactType, title, x, y);
      }
    };

    window.addEventListener('addArtifactToCanvas', handleAddArtifact);
    return () => window.removeEventListener('addArtifactToCanvas', handleAddArtifact);
  }, [canvasId, insertArtifactShape]);

  // Handle shape selection
  const onShapePointerDown = useCallback(
    (shapeId: string) => {
      history.pause();
      setSelectedShape({ selectedShape: shapeId }, { addToHistory: true });
      setIsDragging(true);
    },
    [history, setSelectedShape]
  );

  // Update canvas bounds on mount and resize
  useEffect(() => {
    const updateBounds = () => {
      if (svgRef.current) {
        setCanvasBounds(svgRef.current.getBoundingClientRect());
      }
    };
    
    updateBounds();
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, []);

  // Store current shape info for snap commit
  const currentShapeRef = useRef<ArtifactShape | null>(null);
  
  // Track selected artifact shape
  useEffect(() => {
    if (selectedShape && shapes) {
      const shape = shapes.get(selectedShape);
      if (shape && shape.type === 'artifact') {
        currentShapeRef.current = shape as ArtifactShape;
      } else {
        currentShapeRef.current = null;
      }
    } else {
      currentShapeRef.current = null;
    }
  }, [selectedShape, shapes]);

  // Handle canvas pointer up - check for snap commit
  const onCanvasPointerUp = useCallback(() => {
    // Check if we should commit a snap
    if (isDragging && activeSnapZone && currentShapeRef.current) {
      const shape = currentShapeRef.current;
      commitLayoutSnap(activeSnapZone, shape.artifactId, shape.artifactType, shape.title);
    }
    
    setIsDragging(false);
    setDragPosition(null);
    history.resume();
  }, [history, isDragging, activeSnapZone, commitLayoutSnap]);

  // Handle canvas pointer move for dragging
  const onCanvasPointerMove = useMutation(
    ({ storage, self }, e: React.PointerEvent<SVGSVGElement>) => {
      e.preventDefault();

      // Update drag position for snap detection
      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      const currentPos = {
        x: e.clientX,
        y: e.clientY,
      };
      setDragPosition(currentPos);

      if (!isDragging) return;

      const selectedShapeId = self.presence.selectedShape;
      if (!selectedShapeId) return;

      const shapes = storage.get("shapes");
      const shape = shapes.get(selectedShapeId);
      if (!shape) return;

      // Calculate offset based on shape type
      const offsetX = shape.type === 'artifact' 
        ? (shape.width || DEFAULT_ARTIFACT_SIZES[shape.artifactType].width) / 2 
        : 50;
      const offsetY = shape.type === 'artifact'
        ? 20 // Offset to title bar for better drag feel
        : 50;
      
      let x = e.clientX - rect.left - offsetX;
      let y = e.clientY - rect.top - offsetY;

      // Apply magnetic effect if in snap zone
      if (activeSnapZone) {
        const magneticPos = applyMagneticEffect(
          { x: e.clientX - rect.left, y: e.clientY - rect.top },
          activeSnapZone,
          0.15 // Reduced strength for smoother feel
        );
        x = magneticPos.x - offsetX;
        y = magneticPos.y - offsetY;
      }

      shapes.set(selectedShapeId, {
        ...shape,
        x: Math.max(0, x),
        y: Math.max(0, y),
      });
    },
    [isDragging, activeSnapZone]
  );

  // Handle canvas click to deselect
  const onCanvasClick = useCallback(() => {
    setSelectedShape({ selectedShape: null });
  }, [setSelectedShape]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "Backspace" || e.key === "Delete") && selectedShape) {
        // Don't delete if user is typing in an input
        const activeElement = document.activeElement;
        if (activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA' || (activeElement as HTMLElement)?.isContentEditable) {
          return;
        }
        deleteShape();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedShape, deleteShape]);

  // Create a map of artifacts by ID for quick lookup
  const artifactsMap = new Map(artifacts.map(a => [a.id, a]));

  if (!shapes) {
    return <LoadingSpinner className="h-full" />;
  }

  return (
    <div className="relative w-full h-full" data-canvas-id={canvasId}>
      <svg
        ref={(node) => {
          svgRef.current = node;
          setNodeRef(node as HTMLElement | null);
        }}
        className="w-full h-full"
        style={{
          backgroundColor: isExternalDragOver ? '#f3f4f6' : 'transparent',
          transition: 'background-color 0.2s',
        }}
        onPointerMove={onCanvasPointerMove}
        onPointerUp={onCanvasPointerUp}
        onClick={onCanvasClick}
      >
        {/* Define dot matrix pattern */}
        <defs>
          <pattern
            id="dot-matrix"
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="10" cy="10" r="1" fill="#d1d5db" />
          </pattern>
        </defs>
        
        {/* Background rectangle with dot matrix pattern */}
        <rect width="100%" height="100%" fill="url(#dot-matrix)" />
        
        {/* Render free-form shapes */}
        {shapes && Array.from(shapes.entries()).map(([shapeId, shape]: [string, Shape]) => {
          const isSelected = selectedShape === shapeId;
          let selectionColor = "transparent";

          if (isSelected) {
            selectionColor = "#3B82F6"; // blue
          } else if (
            others.some((user) => user.presence?.selectedShape === shapeId)
          ) {
            selectionColor = "#10B981"; // green
          }

          // Render based on shape type
          if (shape.type === 'artifact') {
            const artifact = artifactsMap.get(shape.artifactId);
            return (
              <ArtifactElement
                key={shapeId}
                shapeId={shapeId}
                shape={shape}
                artifact={artifact}
                isSelected={isSelected}
                selectionColor={selectionColor}
                parentCanvasId={canvasId}
                onShapePointerDown={onShapePointerDown}
                onResize={resizeShape}
              />
            );
          } else {
            return (
              <Rectangle
                key={shapeId}
                id={shapeId}
                shape={shape}
                selectionColor={selectionColor}
                onShapePointerDown={onShapePointerDown}
              />
            );
          }
        })}
      </svg>

      {/* Render docked artifacts */}
      {layoutRegions && Array.from(layoutRegions.entries()).map(([regionId, region]) => {
        const artifact = artifactsMap.get(region.artifactId || '');
        return (
          <DockedArtifactContainer
            key={regionId}
            region={region}
            artifact={artifact}
            onUndock={() => undockArtifactMutation(regionId)}
          />
        );
      })}

      {/* Drop zone overlay */}
      <DropZoneOverlay snapZone={activeSnapZone} canvasBounds={canvasBounds} />
    </div>
  );
}
