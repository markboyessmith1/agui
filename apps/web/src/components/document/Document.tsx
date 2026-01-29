"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import { useArtifacts } from "@/hooks/useArtifacts";
import { type DocumentData } from "@/types/documents";

interface DocumentProps {
  documentId?: string;
  title?: string;
  initialContent?: string;
}

export function Document({ documentId, title, initialContent }: DocumentProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { createArtifact, updateArtifact, getArtifact } = useArtifacts(projectId);
  
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [content, setContent] = useState<string>(initialContent || "");
  const [documentTitle, setDocumentTitle] = useState<string>(title || "Document");
  const [artifactId, setArtifactId] = useState<string | null>(documentId || null);
  const [isSaving, setIsSaving] = useState(false);
  
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const initializedRef = useRef(false);

  // Ensure component is mounted before using portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize artifact on mount
  useEffect(() => {
    if (!projectId || initializedRef.current) return;
    initializedRef.current = true;
    
    // Try to load existing artifact if documentId is provided
    if (documentId) {
      const artifact = getArtifact(documentId);
      if (artifact && artifact.data) {
        const docData = artifact.data as DocumentData;
        setContent(docData.content || "");
        setDocumentTitle(artifact.title || title || "Document");
        setArtifactId(documentId);
        return;
      }
    }
    
    // Create new artifact
    const docData: DocumentData = {
      content: initialContent || "",
      format: "markdown",
    };
    
    createArtifact("document", documentTitle, docData).then((artifact) => {
      if (artifact) {
        setArtifactId(artifact.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  // Debounced save function
  const saveContent = useCallback(async (newContent: string) => {
    if (!artifactId || !projectId) return;
    
    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    setIsSaving(true);
    
    // Debounce save by 500ms
    saveTimeoutRef.current = setTimeout(async () => {
      const docData: DocumentData = {
        content: newContent,
        format: "markdown",
      };
      
      await updateArtifact(artifactId, {
        data: docData,
      });
      
      setIsSaving(false);
    }, 500);
  }, [artifactId, projectId, updateArtifact]);

  // Handle content changes
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
    saveContent(newContent);
  };

  // Handle title changes
  const handleTitleChange = async (newTitle: string) => {
    setDocumentTitle(newTitle);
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
    // Prevent body scroll when full-screen is active
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isFullScreen]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const handleExpand = () => {
    setIsFullScreen(true);
  };

  const handleClose = () => {
    setIsFullScreen(false);
  };

  const documentContent = (
    <div className="w-full h-full bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
        <input
          type="text"
          value={documentTitle}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="flex-1 bg-transparent text-gray-900 dark:text-white font-semibold border-none outline-none focus:outline-none px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
          placeholder="Document Title"
        />
        <div className="flex items-center gap-2">
          {isSaving && (
            <span className="text-xs text-gray-500 dark:text-gray-400">Saving...</span>
          )}
          {!isFullScreen && (
            <button
              onClick={handleExpand}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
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
      </div>
      <div className="flex-1 overflow-auto p-4">
        <textarea
          value={content}
          onChange={handleContentChange}
          placeholder="Start writing your document... (Markdown supported)"
          className="w-full h-full bg-transparent text-gray-900 dark:text-white border-none outline-none resize-none font-mono text-sm leading-relaxed"
          style={{ minHeight: "100%" }}
        />
      </div>
    </div>
  );

  // Render full-screen overlay using portal
  if (isFullScreen && mounted) {
    return (
      <>
        {/* Inline placeholder to maintain layout */}
        <div className="w-full h-64 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 my-4 opacity-0 pointer-events-none" />
        {createPortal(
          <div
            className="document-fullscreen-backdrop fixed inset-0 z-[9999] flex flex-col bg-black/50 backdrop-blur-sm"
            onClick={handleClose}
          >
            <div
              className="document-fullscreen-content flex-1 flex flex-col m-4 bg-white dark:bg-gray-900 rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header bar */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <input
                  type="text"
                  value={documentTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="flex-1 bg-transparent text-gray-900 dark:text-white text-xl font-semibold border-none outline-none focus:outline-none px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                  placeholder="Document Title"
                />
                <div className="flex items-center gap-3">
                  {isSaving && (
                    <span className="text-sm text-gray-500 dark:text-gray-400">Saving...</span>
                  )}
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
              </div>
              {/* Full-screen document content */}
              <div className="flex-1 overflow-auto p-6">
                <textarea
                  value={content}
                  onChange={handleContentChange}
                  placeholder="Start writing your document... (Markdown supported)"
                  className="w-full h-full bg-transparent text-gray-900 dark:text-white border-none outline-none resize-none font-mono text-base leading-relaxed"
                  style={{ minHeight: "100%" }}
                />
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
      {documentContent}
    </div>
  );
}
