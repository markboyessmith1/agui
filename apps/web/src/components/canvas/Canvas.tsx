"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import { useArtifacts } from "@/hooks/useArtifacts";
import { type CanvasData } from "@/types/canvas";
import { RoomProvider } from "@/lib/liveblocks";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap } from "@liveblocks/client";
import { Whiteboard } from "./Whiteboard";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { motion, AnimatePresence } from "motion/react";
import { modalVariants, backdropVariants } from "@/lib/motion-variants";
import { springPresets } from "@/lib/motion-config";

interface CanvasProps {
  artifactId: string;  // Required - artifact must be created before rendering
  title?: string;
  inlineMode?: boolean;
  onAddToCanvas?: () => void;
}

export function Canvas({ artifactId, title, inlineMode = false, onAddToCanvas }: CanvasProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { updateArtifact, getArtifact } = useArtifacts(projectId);
  
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isAddedToCanvas, setIsAddedToCanvas] = useState(false);

  // Get artifact data
  const artifact = getArtifact(artifactId);
  const canvasTitle = artifact?.title || title || "Collaboration Canvas";

  // Ensure component is mounted before using portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle ESC key to exit full-screen
  useEffect(() => {
    if (!isFullScreen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullScreen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    // Prevent body scroll when full-screen is active
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isFullScreen]);

  const handleExpand = () => {
    setIsFullScreen(true);
  };

  const handleClose = () => {
    setIsFullScreen(false);
  };

  const handleAddToCanvas = async () => {
    if (!projectId || !artifactId) return;
    
    setIsAddedToCanvas(true);
    
    // Dispatch event to add artifact shape to whiteboard (UI coordination event)
    window.dispatchEvent(new CustomEvent('addArtifactToCanvas', { 
      detail: { 
        artifactId: artifactId,
        artifactType: 'canvas',
        title: canvasTitle,
        projectId,
      } 
    }));
    
    // Notify parent component
    if (onAddToCanvas) {
      onAddToCanvas();
    }
  };

  // Handle title changes
  const handleTitleChange = async (newTitle: string) => {
    if (artifactId && projectId) {
      const canvasData: CanvasData = {
        title: newTitle,
        state: {},
      };
      await updateArtifact(artifactId, { title: newTitle, data: canvasData });
    }
  };

  // Use artifact ID as room ID for Liveblocks
  const roomId = artifactId;

  const canvasContent = (
    <div className="w-full h-full rounded-lg overflow-hidden border border-gray-200 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50">
        {canvasTitle && (
          <h3 className="text-gray-900 font-semibold">{canvasTitle}</h3>
        )}
        <div className="flex items-center gap-2 ml-auto">
          <AnimatePresence mode="wait">
            {inlineMode && !isAddedToCanvas && (
              <motion.button
                onClick={handleAddToCanvas}
                className="text-sm px-3 py-1.5 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-1.5"
                aria-label="Add to Canvas"
                title="Add to Canvas"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={springPresets.snappy}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add to Canvas
              </motion.button>
            )}
            {inlineMode && isAddedToCanvas && (
              <motion.span 
                className="text-sm text-green-600 font-medium flex items-center gap-1.5"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springPresets.smooth}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                Added to Canvas
              </motion.span>
            )}
          </AnimatePresence>
          {!isFullScreen && (
            <motion.button
              onClick={handleExpand}
              className="text-gray-600 hover:text-gray-900 p-1 rounded hover:bg-gray-200"
              aria-label="Expand to full screen"
              title="Expand to full screen"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={springPresets.snappy}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                />
              </svg>
            </motion.button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <RoomProvider
          id={roomId}
          initialPresence={{ selectedShape: null }}
          initialStorage={{ 
            shapes: new LiveMap(),
            layoutMode: 'freeform',
            layoutRegions: new LiveMap()
          }}
        >
          <ClientSideSuspense fallback={<LoadingSpinner className="h-full" />}>
            {() => <Whiteboard />}
          </ClientSideSuspense>
        </RoomProvider>
      </div>
    </div>
  );

  // Render full-screen overlay using portal
  if (isFullScreen && mounted) {
    return (
      <>
        {/* Inline placeholder to maintain layout */}
        <div className="w-full h-64 rounded-lg border border-gray-200 my-4 opacity-0 pointer-events-none" />
        {createPortal(
          <AnimatePresence>
            <motion.div
              className="fixed inset-0 z-[9999] flex flex-col bg-black/50 backdrop-blur-sm"
              onClick={handleClose}
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <motion.div
                className="flex-1 flex flex-col m-4 bg-white dark:bg-gray-900 rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
                variants={modalVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                {/* Header bar */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {canvasTitle || "Canvas"}
                  </h2>
                  <motion.button
                    onClick={handleClose}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                    aria-label="Close full screen"
                    title="Close full screen (ESC)"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={springPresets.snappy}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </motion.button>
                </div>
                {/* Full-screen canvas content */}
                <div className="flex-1 overflow-hidden">
                  <RoomProvider
                    id={roomId}
                    initialPresence={{ selectedShape: null }}
                    initialStorage={{ 
                      shapes: new LiveMap(),
                      layoutMode: 'freeform',
                      layoutRegions: new LiveMap()
                    }}
                  >
                    <ClientSideSuspense fallback={<LoadingSpinner className="h-full" />}>
                      {() => <Whiteboard />}
                    </ClientSideSuspense>
                  </RoomProvider>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}
      </>
    );
  }

  // Normal inline view
  return (
    <div className="w-full h-64 my-4 relative">
      {canvasContent}
    </div>
  );
}
