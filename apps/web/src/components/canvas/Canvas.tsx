"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import { useArtifacts } from "@/hooks/useArtifacts";
import { type CanvasData } from "@/types/canvas";

interface CanvasProps {
  canvasId?: string;
  title?: string;
}

export function Canvas({ canvasId, title }: CanvasProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { createArtifact, updateArtifact, getArtifact } = useArtifacts(projectId);
  
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [canvasTitle, setCanvasTitle] = useState<string>(title || "Collaboration Canvas");
  const [artifactId, setArtifactId] = useState<string | null>(canvasId || null);
  
  const initializedRef = useRef(false);

  // Ensure component is mounted before using portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize artifact on mount
  useEffect(() => {
    if (!projectId || initializedRef.current) return;
    initializedRef.current = true;
    
    // Try to load existing artifact if canvasId is provided
    if (canvasId) {
      const artifact = getArtifact(canvasId);
      if (artifact && artifact.data) {
        const canvasData = artifact.data as CanvasData;
        setCanvasTitle(artifact.title || title || "Collaboration Canvas");
        setArtifactId(canvasId);
        return;
      }
    }
    
    // Create new artifact
    const canvasData: CanvasData = {
      title: canvasTitle,
      state: {}, // Placeholder for future canvas state
    };
    
    createArtifact("canvas", canvasTitle, canvasData).then((artifact) => {
      if (artifact) {
        setArtifactId(artifact.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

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

  // Handle title changes
  const handleTitleChange = async (newTitle: string) => {
    setCanvasTitle(newTitle);
    if (artifactId && projectId) {
      const canvasData: CanvasData = {
        title: newTitle,
        state: {},
      };
      await updateArtifact(artifactId, { title: newTitle, data: canvasData });
    }
  };

  const canvasContent = (
    <div className="w-full h-full bg-blue-500 rounded-lg p-4 flex flex-col">
      <div className="flex items-center justify-between mb-2">
        {canvasTitle && (
          <h3 className="text-white font-semibold">{canvasTitle}</h3>
        )}
        {!isFullScreen && (
          <button
            onClick={handleExpand}
            className="ml-auto text-white hover:text-gray-200 transition-colors p-1 rounded hover:bg-blue-600"
            aria-label="Expand to full screen"
            title="Expand to full screen"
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
          </button>
        )}
      </div>
      <div className="flex-1">
        {/* Canvas content - placeholder for future workshop/collaboration features */}
      </div>
    </div>
  );

  // Render full-screen overlay using portal
  if (isFullScreen && mounted) {
    return (
      <>
        {/* Inline placeholder to maintain layout */}
        <div className="w-full h-64 bg-blue-500 rounded-lg p-4 my-4 opacity-0 pointer-events-none" />
        {createPortal(
          <div
            className="canvas-fullscreen-backdrop fixed inset-0 z-[9999] flex flex-col bg-black/50 backdrop-blur-sm"
            onClick={handleClose}
          >
            <div
              className="canvas-fullscreen-content flex-1 flex flex-col m-4 bg-white dark:bg-gray-900 rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header bar */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {canvasTitle || "Canvas"}
                </h2>
                <button
                  onClick={handleClose}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                  aria-label="Close full screen"
                  title="Close full screen (ESC)"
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
                </button>
              </div>
              {/* Full-screen canvas content */}
              <div className="flex-1 overflow-auto p-4">
                <div className="w-full h-full bg-blue-500 rounded-lg p-4 flex flex-col">
                  {canvasTitle && (
                    <h3 className="text-white font-semibold mb-2">{canvasTitle}</h3>
                  )}
                  <div className="flex-1">
                    {/* Canvas content - placeholder for future workshop/collaboration features */}
                  </div>
                </div>
              </div>
            </div>
          </div>,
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
