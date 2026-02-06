"use client";

import { motion } from "motion/react";
import { type LayoutRegion } from "@/lib/liveblocks";
import { type Artifact } from "@/types/projects";
import { DocumentView } from "./DocumentView";
import { DashboardView } from "./DashboardView";
import { DataTableView } from "./DataTableView";
import { RoomProvider } from "@/lib/liveblocks";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap } from "@liveblocks/client";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Maximize2, X } from "lucide-react";
import { snapAnimations } from "@/lib/motion-config";

interface DockedArtifactContainerProps {
  region: LayoutRegion;
  artifact: Artifact | undefined;
  onUndock: () => void;
  onMaximize?: () => void;
}

// Nested Whiteboard for canvas artifacts
function NestedWhiteboard() {
  // Import Whiteboard dynamically to avoid circular dependencies
  const Whiteboard = require("./Whiteboard").default;
  return <Whiteboard />;
}

export function DockedArtifactContainer({
  region,
  artifact,
  onUndock,
  onMaximize,
}: DockedArtifactContainerProps) {
  if (!artifact) {
    return (
      <motion.div
        className="absolute rounded-[24px] bg-gray-50 border-2 border-dashed border-gray-300 flex items-center justify-center"
        style={{
          left: region.bounds.x,
          top: region.bounds.y,
          width: region.bounds.width,
          height: region.bounds.height,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={snapAnimations.layoutTransform.transition}
      >
        <div className="text-gray-400 text-sm">Empty region</div>
      </motion.div>
    );
  }

  const renderArtifactContent = () => {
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
                  <LoadingSpinner size="sm" />
                </div>
              }
            >
              {() => <NestedWhiteboard />}
            </ClientSideSuspense>
          </RoomProvider>
        );
      default:
        return (
          <div className="flex items-center justify-center h-full bg-white">
            <div className="text-gray-500">Unknown artifact type</div>
          </div>
        );
    }
  };

  return (
    <motion.div
      className="absolute group"
      style={{
        left: region.bounds.x,
        top: region.bounds.y,
        width: region.bounds.width,
        height: region.bounds.height,
      }}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={snapAnimations.layoutTransform.transition}
    >
      {/* Container with design system styling */}
      <div className="w-full h-full rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none overflow-hidden flex flex-col">
        {/* Title bar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 bg-gray-50/50 flex-shrink-0">
          <div className="text-sm font-medium text-gray-700 truncate">
            {artifact.title}
          </div>
          
          {/* Action buttons - appear on hover */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onMaximize && (
              <button
                onClick={onMaximize}
                className="p-1.5 hover:bg-gray-200 rounded-md transition-colors"
                aria-label="Maximize"
              >
                <Maximize2 className="w-3.5 h-3.5 text-gray-600" />
              </button>
            )}
            <button
              onClick={onUndock}
              className="p-1.5 hover:bg-gray-200 rounded-md transition-colors"
              aria-label="Undock"
            >
              <X className="w-3.5 h-3.5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-hidden">
          {renderArtifactContent()}
        </div>
      </div>

      {/* Docked indicator - subtle border highlight */}
      <div className="absolute inset-0 rounded-[24px] border-2 border-indigo-400/30 pointer-events-none" />
    </motion.div>
  );
}
