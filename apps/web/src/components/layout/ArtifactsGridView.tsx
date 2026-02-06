"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDraggable } from "@dnd-kit/core";
import { type Artifact, type ArtifactType, type Project, type SavedLayout, type LayoutPane, type SelectedItem } from "@/types/projects";
import { InlineEditableText } from "@/components/ui/InlineEditableText";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Search, Plus, Home } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { listContainerVariants, listItemVariants, fadeVariants, dragVariants } from "@/lib/motion-variants";
import { springPresets } from "@/lib/motion-config";
import { SavedLayoutsList } from "./SavedLayoutsList";

// Icon components for artifact types
function ArtifactIcon({ type }: { type: ArtifactType }) {
  const iconClass = "w-5 h-5 flex-shrink-0";
  
  switch (type) {
    case "canvas":
      return (
        <svg
          className={iconClass}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
          />
        </svg>
      );
    case "document":
      return (
        <svg
          className={iconClass}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      );
    case "dashboard":
      return (
        <svg
          className={iconClass}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      );
    case "data_table":
      return (
        <svg
          className={iconClass}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        </svg>
      );
    case "kanban":
      return (
        <svg
          className={iconClass}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
          />
        </svg>
      );
    default:
      return null;
  }
}


// Format date helper
function formatDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

interface ArtifactsGridViewProps {
  project: Project;
  artifacts: Artifact[];
  onArtifactClick: (artifact: Artifact) => void;
  onArtifactFullscreen: (artifactId: string) => void;
  onUpdateProject: (projectId: string, updates: Partial<Project>) => Promise<boolean>;
  onCreateArtifact: (type: ArtifactType) => Promise<void>;
  // Selection state
  selectedItem?: SelectedItem | null;
  // Saved layouts props
  savedLayouts: SavedLayout[];
  currentLayout: LayoutPane | null;
  isComplexLayout: boolean;
  onApplyLayout: (layoutId: string) => void;
  onSaveLayout: (name: string) => void;
  onRenameLayout: (layoutId: string, name: string) => void;
  onDeleteLayout: (layoutId: string) => void;
}

// Draggable artifact item component
// Click triggers fullscreen view, drag creates split layout
function DraggableArtifactItem({ 
  artifact, 
  onArtifactFullscreen,
  isSelected,
}: { 
  artifact: Artifact; 
  onArtifactFullscreen: (artifactId: string) => void;
  isSelected: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `artifact-${artifact.id}`,
    data: {
      source: 'sidebar',
      artifactId: artifact.id,
      artifactType: artifact.type,
      title: artifact.title,
    },
  });

  const handleClick = (e: React.MouseEvent) => {
    // Only trigger fullscreen if not clicking on drag handle
    if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
      return;
    }
    onArtifactFullscreen(artifact.id);
  };

  return (
    <motion.div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group ${
        isSelected 
          ? 'bg-indigo-50 ring-1 ring-indigo-200' 
          : 'hover:bg-gray-50'
      }`}
      variants={listItemVariants}
      animate={isDragging ? "dragging" : "initial"}
      style={{
        opacity: isDragging ? 0.5 : 1,
        cursor: isDragging ? 'grabbing' : 'pointer',
        touchAction: 'none',
      }}
    >
      {/* Clickable area */}
      <div className="flex items-center gap-3 flex-1">
        <div className={`p-2 rounded-lg transition-colors ${
          isSelected
            ? 'bg-indigo-100 text-indigo-600'
            : 'bg-gray-100 text-gray-600 group-hover:bg-indigo-100 group-hover:text-indigo-600'
        }`}>
          <ArtifactIcon type={artifact.type} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium text-sm truncate ${
            isSelected ? 'text-indigo-700' : 'text-gray-900'
          }`}>
            {artifact.title}
          </h3>
        </div>
      </div>
      {/* Drag handle indicator */}
      <div 
        data-drag-handle
        className="p-2 cursor-grab active:cursor-grabbing hover:bg-gray-100 rounded transition-colors"
        aria-label="Drag to reposition"
      >
        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{pointerEvents: 'none'}}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
        </svg>
      </div>
    </motion.div>
  );
}

const artifactTypeLabels: Record<ArtifactType, string> = {
  canvas: "Canvas",
  document: "Document",
  dashboard: "Dashboard",
  data_table: "Data Table",
  kanban: "Kanban",
};

export function ArtifactsGridView({ 
  project, 
  artifacts, 
  onArtifactClick, 
  onArtifactFullscreen,
  onUpdateProject, 
  onCreateArtifact,
  // Selection state
  selectedItem = null,
  // Saved layouts props
  savedLayouts,
  currentLayout,
  isComplexLayout,
  onApplyLayout,
  onSaveLayout,
  onRenameLayout,
  onDeleteLayout,
}: ArtifactsGridViewProps) {
  const router = useRouter();
  
  // Derive selected artifact ID from selection state
  const selectedArtifactId = selectedItem?.type === 'artifact' ? selectedItem.artifactId : null;
  const selectedLayoutId = selectedItem?.type === 'layout' ? selectedItem.layoutId : null;
  const [searchQuery, setSearchQuery] = useState("");
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const handleTitleSave = async (newTitle: string) => {
    await onUpdateProject(project.id, { title: newTitle });
  };

  const handleDescriptionSave = async (newDescription: string) => {
    await onUpdateProject(project.id, { description: newDescription });
  };

  // Filter artifacts based on search query
  const filteredArtifacts = artifacts.filter((artifact) =>
    artifact.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateArtifact = async (type: ArtifactType) => {
    setIsPopoverOpen(false);
    await onCreateArtifact(type);
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      {/* Project Title */}
      <div className="mb-3">
        <InlineEditableText
          value={project.title || ""}
          onSave={handleTitleSave}
          placeholder="Untitled Project"
          className="text-xl font-bold text-gray-900"
          inputClassName="text-xl font-bold text-gray-900"
          displayClassName="text-xl font-bold text-gray-900"
        />
      </div>

      {/* Project Description */}
      <div className="mb-6">
        <InlineEditableText
          value={project.description || ""}
          onSave={handleDescriptionSave}
          placeholder="Add a description..."
          multiline
          className="text-base text-gray-600"
          inputClassName="text-base text-gray-600"
          displayClassName="text-base text-gray-600"
        />
      </div>

      {/* Artifacts Section */}
      <div>
        {/* Search/Filter Input with Add Button */}
        <div className="mb-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search artifacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-9"
            />
          </div>
          
          {/* Add Artifact Button with Popover */}
          <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
            <PopoverTrigger asChild>
              <button
                className="h-9 px-3 rounded-md border border-gray-300 bg-transparent text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors flex items-center gap-2 flex-shrink-0"
                aria-label="Add artifact"
              >
                <Plus className="h-4 w-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-56 p-2">
              <div className="space-y-1">
                <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Create New
                </div>
                {(["canvas", "document", "dashboard", "data_table"] as ArtifactType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => handleCreateArtifact(type)}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 transition-colors flex items-center gap-3"
                  >
                    <div className="text-indigo-600">
                      <ArtifactIcon type={type} />
                    </div>
                    <span className="font-medium text-sm text-gray-900">
                      {artifactTypeLabels[type]}
                    </span>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
        
        {/* Overview Button */}
        <motion.button
          onClick={() => {
            console.log('[Overview] Navigating to:', `/projects/${project.id}`);
            router.push(`/projects/${project.id}`);
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 mb-3 rounded-lg hover:bg-gray-50 transition-all group"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          transition={springPresets.snappy}
        >
          <div className="p-1.5 rounded-md bg-indigo-100 group-hover:bg-indigo-200 transition-colors">
            <Home className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="text-sm font-medium text-gray-900">Overview</span>
        </motion.button>
        
        <AnimatePresence mode="wait">
          {artifacts.length === 0 ? (
            <motion.div 
              key="empty"
              className="flex flex-col items-center justify-center py-12 text-center"
              variants={fadeVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <svg
                className="w-12 h-12 text-gray-300 mb-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
              <p className="text-sm text-gray-500 max-w-xs">
                Start a conversation in the Chat view to create your first artifact
              </p>
            </motion.div>
          ) : filteredArtifacts.length === 0 ? (
            <motion.div 
              key="no-results"
              className="flex flex-col items-center justify-center py-12 text-center"
              variants={fadeVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <svg
                className="w-12 h-12 text-gray-300 mb-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <p className="text-sm text-gray-500 max-w-xs mb-2">
                No artifacts match your search
              </p>
              <motion.button
                onClick={() => setSearchQuery("")}
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={springPresets.snappy}
              >
                Clear search
              </motion.button>
            </motion.div>
          ) : (
            <motion.div 
              key="artifacts-list"
              className="space-y-2"
              variants={listContainerVariants}
              initial="hidden"
              animate="visible"
            >
              {filteredArtifacts.map((artifact, index) => (
                <DraggableArtifactItem
                  key={artifact.id}
                  artifact={artifact}
                  onArtifactFullscreen={onArtifactFullscreen}
                  isSelected={selectedArtifactId === artifact.id}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Saved Layouts Section */}
      <SavedLayoutsList
        savedLayouts={savedLayouts}
        currentLayout={currentLayout}
        isComplexLayout={isComplexLayout}
        selectedLayoutId={selectedLayoutId}
        onApplyLayout={onApplyLayout}
        onSaveLayout={onSaveLayout}
        onRenameLayout={onRenameLayout}
        onDeleteLayout={onDeleteLayout}
      />
    </div>
  );
}
