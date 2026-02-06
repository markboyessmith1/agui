"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, X } from "lucide-react";
import { type Artifact, type ArtifactType } from "@/types/projects";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { springPresets } from "@/lib/motion-config";
import { listContainerVariants, listItemVariants } from "@/lib/motion-variants";

const artifactTypeIcons: Record<ArtifactType, React.ReactElement> = {
  canvas: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z" />
    </svg>
  ),
  document: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  dashboard: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  data_table: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
};

const artifactTypeLabels: Record<ArtifactType, string> = {
  canvas: "Canvas",
  document: "Document",
  dashboard: "Dashboard",
  data_table: "Data Table",
};

interface ArtifactTabsProps {
  openArtifacts: Artifact[];
  allArtifacts: Artifact[];
  currentArtifact: Artifact | null;
  onTabChange: (artifactId: string) => void;
  onAddTabForArtifact: (artifactId: string) => void;
  onCloseTab: (artifactId: string) => void;
  onCreateArtifact: (type: ArtifactType) => void;
  onDeleteArtifact: (artifactId: string) => void;
}

export function ArtifactTabs({
  openArtifacts,
  allArtifacts,
  currentArtifact,
  onTabChange,
  onAddTabForArtifact,
  onCloseTab,
  onCreateArtifact,
  onDeleteArtifact,
}: ArtifactTabsProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [newlyAddedTabId, setNewlyAddedTabId] = useState<string | null>(null);
  const prevOpenArtifactsRef = useRef<Artifact[]>(openArtifacts);
  
  // Get artifacts that aren't currently open as tabs
  const unpinnedArtifacts = allArtifacts.filter(
    (artifact) => !openArtifacts.some((open) => open.id === artifact.id)
  );

  // Detect newly added tabs
  useEffect(() => {
    const prevIds = prevOpenArtifactsRef.current.map((a) => a.id);
    const currentIds = openArtifacts.map((a) => a.id);
    const addedId = currentIds.find((id) => !prevIds.includes(id));
    
    if (addedId) {
      setNewlyAddedTabId(addedId);
      // Remove animation class after animation completes
      setTimeout(() => setNewlyAddedTabId(null), 250);
    }
    
    prevOpenArtifactsRef.current = openArtifacts;
  }, [openArtifacts]);

  const handleCloseTab = (artifactId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onCloseTab(artifactId);
  };

  return (
    <>
      <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
        <LayoutGroup>
          <AnimatePresence mode="popLayout">
            {openArtifacts.map((artifact) => {
              const isActive = currentArtifact?.id === artifact.id;
              const isNewlyAdded = newlyAddedTabId === artifact.id;
              return (
                <motion.div 
                  key={artifact.id} 
                  className="relative group"
                  layout
                  initial={{ opacity: 0, scale: 0.8, x: -20 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.8, x: -20 }}
                  transition={springPresets.smooth}
                >
                  <motion.button
                    onClick={() => onTabChange(artifact.id)}
                    className={`px-3 py-2 text-sm font-medium rounded-md flex items-center justify-center gap-2 ${
                      isActive
                        ? 'bg-white shadow-sm'
                        : 'text-gray-700 hover:text-gray-900'
                    } ${openArtifacts.length > 1 ? 'pr-8' : ''}`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={springPresets.snappy}
                  >
                    <span className="truncate">{artifact.title}</span>
                  </motion.button>
                  {openArtifacts.length > 1 && (
                    <motion.button
                      onClick={(e) => handleCloseTab(artifact.id, e)}
                      className={`absolute right-1 top-1/2 -translate-y-1/2 p-1 hover:text-red-600 flex-shrink-0 ${
                        isActive ? 'text-indigo-500' : 'text-gray-500'
                      }`}
                      aria-label="Close tab"
                      initial={{ opacity: 0 }}
                      whileHover={{ opacity: 1, scale: 1.1 }}
                      animate={{ opacity: 0 }}
                      transition={springPresets.snappy}
                    >
                      <X className="h-3 w-3" />
                    </motion.button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </LayoutGroup>
        
        {/* Plus button with popover */}
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <motion.button
              className="px-2 py-1.5 text-sm font-medium text-gray-600 hover:text-indigo-600 rounded-md flex-shrink-0"
              aria-label="Add artifact tab"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={springPresets.snappy}
            >
              <Plus className="h-4 w-4" />
            </motion.button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-80 p-2">
            <div className="max-h-80 overflow-y-auto">
              {unpinnedArtifacts.length === 0 ? (
                <motion.div 
                  className="text-center py-4 text-sm text-gray-500"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={springPresets.smooth}
                >
                  All artifacts are open
                </motion.div>
              ) : (
                <motion.div 
                  className="space-y-1"
                  variants={listContainerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  {unpinnedArtifacts.map((artifact, index) => (
                    <motion.button
                      key={artifact.id}
                      onClick={() => {
                        onAddTabForArtifact(artifact.id);
                        setIsPopoverOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 flex items-center gap-3"
                      variants={listItemVariants}
                      custom={index}
                      whileHover={{ scale: 1.02, backgroundColor: "rgba(243, 244, 246, 1)" }}
                      whileTap={{ scale: 0.98 }}
                      transition={springPresets.snappy}
                    >
                      <div className="text-indigo-600 flex-shrink-0">
                        {artifactTypeIcons[artifact.type]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 truncate">
                          {artifact.title}
                        </div>
                        <div className="text-xs text-gray-500">
                          {artifactTypeLabels[artifact.type]}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
}
