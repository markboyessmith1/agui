"use client";

import { useParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { useProjects } from "@/hooks/useProjects";
import { useArtifacts } from "@/hooks/useArtifacts";
import { motion } from "motion/react";
import { springPresets } from "@/lib/motion-config";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function ProjectHomeView() {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { getProject } = useProjects();
  const { artifacts, loading } = useArtifacts(projectId);
  const project = getProject(projectId);
  
  // State to hold initial prompt - starts as null (not checked yet), becomes string or undefined after check
  const [initialPrompt, setInitialPrompt] = useState<string | undefined | null>(null);
  const [chatReady, setChatReady] = useState(false);
  
  // Ref to track which projectIds we've already read from sessionStorage
  // This prevents React StrictMode's double-run from clearing the prompt
  const hasReadPromptRef = useRef<Set<string>>(new Set());

  // Extract initial prompt from sessionStorage when project changes
  useEffect(() => {
    if (projectId && !hasReadPromptRef.current.has(projectId)) {
      // Mark this projectId as read to prevent duplicate reads
      hasReadPromptRef.current.add(projectId);
      
      const promptKey = `project-${projectId}-prompt`;
      const storedPrompt = sessionStorage.getItem(promptKey);
      
      if (storedPrompt) {
        console.log('[ProjectHomeView] Found initial prompt in sessionStorage:', storedPrompt);
        setInitialPrompt(storedPrompt);
        // Clear from sessionStorage after extracting (only used once)
        sessionStorage.removeItem(promptKey);
      } else {
        // No prompt for this project - explicitly set to undefined (not null)
        setInitialPrompt(undefined);
      }
      
      // Reset chatReady when project changes
      setChatReady(false);
    }
  }, [projectId]);

  // Clear initial prompt once chat is ready (after first auto-submit)
  useEffect(() => {
    if (chatReady && initialPrompt) {
      console.log('[ProjectHomeView] Chat ready, clearing initial prompt');
      setInitialPrompt(undefined);
    }
  }, [chatReady, initialPrompt]);

  // Don't render ChatInterface until we've checked for initialPrompt (null means not checked yet)
  const promptIsReady = initialPrompt !== null;

  return (
    <motion.div 
      className="py-4 h-full flex flex-col content-region"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={springPresets.smooth}
    >
      {loading || !promptIsReady ? (
        <div className="flex items-center justify-center h-full">
          <LoadingSpinner className="h-full" />
        </div>
      ) : !project ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-gray-500">
            <p className="mb-2">Project not found</p>
            <p className="text-sm">Try refreshing the page or creating a new project.</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden flex flex-col items-center">
          <div className="w-full max-w-[800px] h-full flex flex-col">
            <ChatInterface 
              projectId={projectId}
              initialPrompt={initialPrompt === null ? undefined : initialPrompt}
              onReady={() => setChatReady(true)}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}
