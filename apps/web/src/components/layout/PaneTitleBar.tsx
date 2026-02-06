"use client";

import { useDraggable } from "@dnd-kit/core";
import { type Artifact, type ArtifactType } from "@/types/projects";
import { X } from "lucide-react";

// Icon components for artifact types
function ArtifactIcon({ type }: { type: ArtifactType }) {
  const iconClass = "w-4 h-4";
  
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
  }
}

interface PaneTitleBarProps {
  paneId: string;
  artifact: Artifact;
  onClose: () => void;
}

export function PaneTitleBar({ paneId, artifact, onClose }: PaneTitleBarProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pane-${paneId}`,
    data: {
      source: 'pane',
      paneId,
      artifactId: artifact.id,
      artifactType: artifact.type,
      title: artifact.title,
    },
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="flex items-center justify-between px-4 py-2 border-b border-gray-100 bg-gray-50/50 cursor-move flex-shrink-0 group"
      style={{
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="text-gray-600 flex-shrink-0">
          <ArtifactIcon type={artifact.type} />
        </div>
        <span className="text-sm font-medium text-gray-700 truncate">
          {artifact.title}
        </span>
      </div>
      
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="p-1 hover:bg-gray-200 rounded-md transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
        aria-label="Close pane"
      >
        <X className="w-4 h-4 text-gray-600" />
      </button>
    </div>
  );
}
