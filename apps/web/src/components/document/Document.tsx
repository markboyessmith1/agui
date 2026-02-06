"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import { useArtifacts } from "@/hooks/useArtifacts";
import { LiveblocksDocumentEditor } from "./LiveblocksDocumentEditor";
import { Maximize2, X, Plus, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { modalVariants, backdropVariants } from "@/lib/motion-variants";
import { springPresets } from "@/lib/motion-config";

// Design language container styling
const containerStyles = "rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none";

interface DocumentProps {
  artifactId: string;  // Required - artifact must be created before rendering
  title?: string;
  initialContent?: string;
  inlineMode?: boolean;
  onAddToCanvas?: () => void;
}

export function Document({ artifactId, title, initialContent, inlineMode = false, onAddToCanvas }: DocumentProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { updateArtifact, getArtifact } = useArtifacts(projectId);
  
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isAddedToCanvas, setIsAddedToCanvas] = useState(false);
  const [localTitle, setLocalTitle] = useState<string>(title || "Document");

  // Get artifact data
  const artifact = getArtifact(artifactId);
  const documentTitle = artifact?.title || localTitle;

  // Use artifact ID as room ID for Liveblocks
  const roomId = artifactId;

  // Ensure component is mounted before using portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync local title with artifact title
  useEffect(() => {
    if (artifact?.title) {
      setLocalTitle(artifact.title);
    }
  }, [artifact?.title]);

  // Handle title changes
  const handleTitleChange = async (newTitle: string) => {
    setLocalTitle(newTitle);
    if (artifactId && projectId) {
      await updateArtifact(artifactId, { title: newTitle });
    }
  };

  // Handle ESC key to exit full-screen
  useEffect(() => {
    if (!isFullScreen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullScreen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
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
        artifactType: 'document',
        title: documentTitle,
        projectId,
      } 
    }));
    
    if (onAddToCanvas) {
      onAddToCanvas();
    }
  };

  // Compact inline document content with Tiptap editor
  const documentContent = (
    <div className={`w-full h-full flex flex-col overflow-hidden ${containerStyles}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
        <input
          type="text"
          value={localTitle}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="flex-1 bg-transparent text-gray-900 font-semibold text-sm border-none outline-none focus:outline-none px-1 py-0.5 rounded hover:bg-gray-50 transition-colors"
          placeholder="Document Title"
        />
        <div className="flex items-center gap-1.5">
          <AnimatePresence mode="wait">
            {inlineMode && !isAddedToCanvas && (
              <motion.button
                onClick={handleAddToCanvas}
                className="text-xs px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-1.5 font-medium"
                aria-label="Add to Canvas"
                title="Add to Canvas"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={springPresets.snappy}
              >
                <Plus size={14} />
                Add to Canvas
              </motion.button>
            )}
            {inlineMode && isAddedToCanvas && (
              <motion.span 
                className="text-xs text-green-600 font-medium flex items-center gap-1 px-2"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springPresets.smooth}
              >
                <Check size={14} />
                Added
              </motion.span>
            )}
          </AnimatePresence>
          <motion.button
            onClick={handleExpand}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100"
            aria-label="Expand to full screen"
            title="Expand to full screen"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            transition={springPresets.snappy}
          >
            <Maximize2 size={16} />
          </motion.button>
        </div>
      </div>
      
      {/* Editor */}
      <div className="flex-1 overflow-hidden">
        <LiveblocksDocumentEditor
          roomId={roomId}
          mode="compact"
          initialContent={initialContent}
          placeholder="Start writing..."
        />
      </div>
    </div>
  );

  // Render full-screen overlay using portal
  if (isFullScreen && mounted) {
    return (
      <>
        {/* Inline placeholder to maintain layout */}
        <div className={`w-full h-[200px] my-3 opacity-0 pointer-events-none ${containerStyles}`} />
        {createPortal(
          <div
            className="document-fullscreen-backdrop fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={handleClose}
          >
            <div
              className={`w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden ${containerStyles}`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header bar */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <input
                  type="text"
                  value={localTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="flex-1 bg-transparent text-gray-900 text-lg font-semibold border-none outline-none focus:outline-none px-2 py-1 rounded hover:bg-gray-50 transition-colors"
                  placeholder="Document Title"
                />
                <button
                  onClick={handleClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-lg hover:bg-gray-100"
                  aria-label="Close full screen"
                  title="Close full screen (ESC)"
                >
                  <X size={20} />
                </button>
              </div>
              
              {/* Full-screen editor */}
              <div className="flex-1 overflow-hidden">
                <LiveblocksDocumentEditor
                  roomId={roomId}
                  mode="full"
                  initialContent={initialContent}
                  placeholder="Start writing your document..."
                />
              </div>
            </div>
          </div>,
          document.body
        )}
      </>
    );
  }

  // Normal inline view - more compact height
  return (
    <div className="w-full h-[200px] my-3">
      {documentContent}
    </div>
  );
}
