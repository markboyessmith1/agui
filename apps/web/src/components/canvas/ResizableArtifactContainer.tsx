"use client";

import { useState, useCallback, useRef, memo } from "react";
import { type ArtifactType } from "@/types/projects";
import { MIN_ARTIFACT_SIZES } from "@/lib/liveblocks";

// Design system container styles
const containerStyles = "rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none";

type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

interface ResizableArtifactContainerProps {
  x: number;
  y: number;
  width: number;
  height: number;
  artifactType: ArtifactType;
  title: string;
  isSelected: boolean;
  selectionColor: string;
  onPointerDown: () => void;
  onResize: (newWidth: number, newHeight: number, newX: number, newY: number) => void;
  children: React.ReactNode;
}

function ResizableArtifactContainerInner({
  x,
  y,
  width,
  height,
  artifactType,
  title,
  isSelected,
  selectionColor,
  onPointerDown,
  onResize,
  children,
}: ResizableArtifactContainerProps) {
  const [isResizing, setIsResizing] = useState(false);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const startPosRef = useRef({ x: 0, y: 0, width: 0, height: 0, shapeX: 0, shapeY: 0 });

  const minSize = MIN_ARTIFACT_SIZES[artifactType];

  const handleResizeStart = useCallback((e: React.PointerEvent, handle: ResizeHandle) => {
    e.stopPropagation();
    e.preventDefault();
    setIsResizing(true);
    setActiveHandle(handle);
    startPosRef.current = {
      x: e.clientX,
      y: e.clientY,
      width,
      height,
      shapeX: x,
      shapeY: y,
    };
    
    // Capture pointer for smooth resizing
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [width, height, x, y]);

  const handleResizeMove = useCallback((e: React.PointerEvent) => {
    if (!isResizing || !activeHandle) return;
    e.stopPropagation();
    e.preventDefault();

    const deltaX = e.clientX - startPosRef.current.x;
    const deltaY = e.clientY - startPosRef.current.y;
    
    let newWidth = startPosRef.current.width;
    let newHeight = startPosRef.current.height;
    let newX = startPosRef.current.shapeX;
    let newY = startPosRef.current.shapeY;

    // Calculate new dimensions based on which handle is being dragged
    if (activeHandle.includes('e')) {
      newWidth = Math.max(minSize.width, startPosRef.current.width + deltaX);
    }
    if (activeHandle.includes('w')) {
      const potentialWidth = startPosRef.current.width - deltaX;
      if (potentialWidth >= minSize.width) {
        newWidth = potentialWidth;
        newX = startPosRef.current.shapeX + deltaX;
      }
    }
    if (activeHandle.includes('s')) {
      newHeight = Math.max(minSize.height, startPosRef.current.height + deltaY);
    }
    if (activeHandle.includes('n')) {
      const potentialHeight = startPosRef.current.height - deltaY;
      if (potentialHeight >= minSize.height) {
        newHeight = potentialHeight;
        newY = startPosRef.current.shapeY + deltaY;
      }
    }

    onResize(newWidth, newHeight, newX, newY);
  }, [isResizing, activeHandle, minSize, onResize]);

  const handleResizeEnd = useCallback((e: React.PointerEvent) => {
    if (isResizing) {
      e.stopPropagation();
      setIsResizing(false);
      setActiveHandle(null);
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    }
  }, [isResizing]);

  // Resize handle positions and cursors
  const handles: { handle: ResizeHandle; cursor: string; position: React.CSSProperties }[] = [
    { handle: 'n', cursor: 'ns-resize', position: { top: -4, left: '50%', transform: 'translateX(-50%)', width: '40%', height: 8 } },
    { handle: 's', cursor: 'ns-resize', position: { bottom: -4, left: '50%', transform: 'translateX(-50%)', width: '40%', height: 8 } },
    { handle: 'e', cursor: 'ew-resize', position: { right: -4, top: '50%', transform: 'translateY(-50%)', width: 8, height: '40%' } },
    { handle: 'w', cursor: 'ew-resize', position: { left: -4, top: '50%', transform: 'translateY(-50%)', width: 8, height: '40%' } },
    { handle: 'ne', cursor: 'nesw-resize', position: { top: -4, right: -4, width: 12, height: 12 } },
    { handle: 'nw', cursor: 'nesw-resize', position: { top: -4, left: -4, width: 12, height: 12 } },
    { handle: 'se', cursor: 'nwse-resize', position: { bottom: -4, right: -4, width: 12, height: 12 } },
    { handle: 'sw', cursor: 'nwse-resize', position: { bottom: -4, left: -4, width: 12, height: 12 } },
  ];

  return (
    <foreignObject
      x={x}
      y={y}
      width={width}
      height={height}
      className="border shadow-md br rounded-lg"
      onPointerDown={(e) => {
        e.stopPropagation();
        onPointerDown();
      }}
      style={{
        outline: isSelected ? `3px solid ${selectionColor}` : 'none',
        outlineOffset: 2,
      }}
    >
      <div
        className={`w-full h-full relative `}
      
      >
        {/* Title bar */}
        <div 
          className="h-10 px-4 flex items-center border-b border-gray-100 cursor-move bg-gray-50/50 rounded-t-[24px]"
          style={{ touchAction: 'none' }}
        >
          <span className="text-sm font-medium text-gray-700 truncate flex-1">
            {title}
          </span>
          <span className="text-xs text-gray-400 ml-2">
            {artifactType === 'data_table' ? 'Data Table' : artifactType.charAt(0).toUpperCase() + artifactType.slice(1)}
          </span>
        </div>

        {/* Content area */}
        <div 
          className="overflow-hidden rounded-b-[24px]"
          style={{ height: height - 40 }}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>

      </div>
        {/* Resize handles - only show when selected */}
        {isSelected && handles.map(({ handle, cursor, position }) => (
          <div
            key={handle}
            className="absolute bg-transparent hover:bg-blue-500/20 transition-colors z-50"
            style={{
              ...position,
              cursor,
              borderRadius: handle.length === 2 ? '50%' : 2,
            }}
            onPointerDown={(e) => handleResizeStart(e, handle)}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeEnd}
            onPointerCancel={handleResizeEnd}
          />
        ))}

        {/* Corner indicators when selected */}
        {isSelected && (
          <>
            <div className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm" />
            <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm" />
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm" />
          </>
        )}
    </foreignObject>
  );
}

export const ResizableArtifactContainer = memo(ResizableArtifactContainerInner);
