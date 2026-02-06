"use client";

import { type Artifact } from "@/types/projects";
import { RoomProvider } from "@/lib/liveblocks";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap } from "@liveblocks/client";
import { Whiteboard } from "@/components/canvas/Whiteboard";
import { DocumentView } from "@/components/canvas/DocumentView";
import { DashboardView } from "@/components/canvas/DashboardView";
import { DataTableView } from "@/components/canvas/DataTableView";
import { KanbanView } from "@/components/kanban/KanbanView";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { X } from "lucide-react";

interface ArtifactPaneViewProps {
  paneId: string;
  artifact: Artifact | undefined;
  allArtifacts: Artifact[];
  onClose: () => void;
  canClose?: boolean; // If false, close button is disabled (prevents closing last artifact in layout)
}

export function ArtifactPaneView({ paneId, artifact, allArtifacts, onClose, canClose = true }: ArtifactPaneViewProps) {
  if (!artifact) {
    return (
      <div className="flex flex-col h-full rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none overflow-hidden">
        <div className="flex items-center justify-center h-full">
          <div className="text-gray-500">Artifact not found</div>
        </div>
      </div>
    );
  }

  const renderArtifactContent = () => {
    switch (artifact.type) {
      case 'canvas':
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
            <ClientSideSuspense fallback={<LoadingSpinner className="h-full" />}>
              {() => <Whiteboard artifacts={allArtifacts} canvasId={artifact.id} />}
            </ClientSideSuspense>
          </RoomProvider>
        );
      case 'document':
        return <DocumentView artifact={artifact} />;
      case 'dashboard':
        return <DashboardView artifact={artifact} />;
      case 'data_table':
        return <DataTableView artifact={artifact} />;
      case 'kanban':
        return <KanbanView artifact={artifact} />;
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500">Unknown artifact type</div>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col h-full rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none overflow-hidden relative group">
      {/* Close button - only shown on hover and when canClose is true */}
      {canClose && (
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-white/80 backdrop-blur-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 opacity-0 group-hover:opacity-100 transition-all shadow-sm"
          aria-label="Close pane"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      
      {/* Artifact content */}
      <div className="flex-1 overflow-hidden">
        {renderArtifactContent()}
      </div>
    </div>
  );
}
