"use client";

import { useRouter, usePathname } from "next/navigation";
import { useProjects } from "@/hooks/useProjects";
import { useArtifacts } from "@/hooks/useArtifacts";
import { useState, useEffect } from "react";
import { type ArtifactType, type Artifact, type SavedLayout, type LayoutPane, type SelectedItem } from "@/types/projects";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { ArtifactsGridView } from "@/components/layout/ArtifactsGridView";
import { ArtifactPreviewModal } from "@/components/modals/ArtifactPreviewModal";
import { PanelLeft, PanelLeftOpen, Plus } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { motion } from "motion/react";
import { springPresets } from "@/lib/motion-config";
import { isComplexLayout } from "@/lib/projectLayoutTransforms";

// Icon components for artifact types
function ArtifactIcon({ type }: { type: ArtifactType }) {
  const iconClass = "w-4 h-4 flex-shrink-0";
  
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
    default:
      return null;
  }
}

interface ChatNavPanelProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  variant?: 'homeview' | 'artifacts'; // New: determines which view mode
  // Selection state
  selectedItem?: SelectedItem | null;
  // Saved layouts props
  currentLayout?: LayoutPane | null;
  savedLayouts?: SavedLayout[];
  onArtifactFullscreen?: (artifactId: string) => void;
  onApplyLayout?: (layoutId: string) => void;
  onSaveLayout?: (name: string) => void;
  onRenameLayout?: (layoutId: string, name: string) => void;
  onDeleteLayout?: (layoutId: string) => void;
}

export function ChatNavPanel({ 
  isCollapsed = false, 
  onToggleCollapse,
  variant = 'artifacts', // Default to artifacts for backward compatibility
  // Selection state
  selectedItem = null,
  // Saved layouts props with defaults
  currentLayout = null,
  savedLayouts = [],
  onArtifactFullscreen,
  onApplyLayout,
  onSaveLayout,
  onRenameLayout,
  onDeleteLayout,
}: ChatNavPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { projects, loading, createProject, fetchProjects, getProject, updateProject } = useProjects();
  const [isCreating, setIsCreating] = useState(false);
  
  // View state management
  const [currentView, setCurrentView] = useState<'projects' | 'chat'>('projects');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  
  // Chat sub-view: conversation or artifacts grid
  // Default to 'artifacts' (Outline) for both homeview and artifacts view
  const [chatSubView, setChatSubView] = useState<'chat' | 'artifacts'>('artifacts');
  
  // Artifact preview modal state
  const [previewArtifact, setPreviewArtifact] = useState<any>(null);

  // Artifacts management for selected project
  const { createArtifact } = useArtifacts(selectedProjectId || "");

  // Sync view state with URL pathname
  useEffect(() => {
    const projectIdFromPath = pathname?.match(/\/projects\/([^/]+)/)?.[1];
    
    if (projectIdFromPath) {
      const project = getProject(projectIdFromPath);
      if (project) {
        // Only update if projectId actually changed
        if (selectedProjectId !== projectIdFromPath) {
          setSelectedProjectId(projectIdFromPath);
          setCurrentView('chat');
        } else {
          // ProjectId hasn't changed, just ensure view is set correctly
          if (currentView !== 'chat') {
            setCurrentView('chat');
          }
        }
      } else {
      // Project doesn't exist, stay on projects view
      setCurrentView('projects');
      setSelectedProjectId(null);
      }
    } else {
      // No project in path, show projects view
      if (currentView !== 'projects' || selectedProjectId !== null) {
        setCurrentView('projects');
        setSelectedProjectId(null);
      }
    }
  }, [pathname, projects]); // Re-run when projects load to sync with URL on initial page load/refresh

  // Note: Polling and window focus listeners removed.
  // React Query handles refetching automatically via:
  // - refetchOnWindowFocus: true (in QueryProvider)
  // - Cache invalidation after mutations
  // - staleTime: 30s (data considered stale after 30 seconds)


  const handleNewProject = async () => {
    setIsCreating(true);
    const newProject = await createProject();
    if (newProject) {
      setSelectedProjectId(newProject.id);
      // Don't set currentView here - let pathname sync effect handle it
      router.push(`/projects/${newProject.id}`);
    }
    setIsCreating(false);
  };

  const handleProjectClick = (projectId: string) => {
    setSelectedProjectId(projectId);
    setCurrentView('chat'); // Set immediately to avoid race condition
    router.push(`/projects/${projectId}`);
  };

  const handleBackClick = () => {
    setCurrentView('projects');
    setSelectedProjectId(null);
    router.push('/');
  };

  const handleArtifactClick = (artifactId: string, artifactType: ArtifactType) => {
    // Placeholder for future navigation to artifact
    // For now, we can log or prepare for future navigation
    console.log('Artifact clicked:', artifactId, artifactType);
    // TODO: Navigate to artifact view when routes are implemented
  };

  const handleArtifactPreviewClick = (artifact: Artifact) => {
    setPreviewArtifact(artifact);
  };

  const handleOpenArtifactFull = () => {
    // TODO: Navigate to full artifact view or trigger artifact display in main content area
    console.log('Open artifact in full view:', previewArtifact?.id);
    setPreviewArtifact(null);
  };

  const handleCreateArtifact = async (type: ArtifactType) => {
    const typeLabels: Record<ArtifactType, string> = {
      canvas: "New Canvas",
      document: "New Document",
      dashboard: "New Dashboard",
      data_table: "New Data Table",
      kanban: "New Kanban",
    };
    
    await createArtifact(type, typeLabels[type], {});
  };

  const isActive = (projectId: string) => {
    return selectedProjectId === projectId && currentView === 'chat';
  };

  const selectedProject = selectedProjectId ? getProject(selectedProjectId) : null;

  const formatDate = (dateString: string) => {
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
  };

  return (
    <motion.div 
      className={`${isCollapsed ? '' : 'ml-4'} ${currentView === 'chat' ? 'w-80' : 'w-64'} rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none flex flex-col h-[calc(100vh-2rem)] my-4 overflow-hidden relative z-[9998] transition-[width] duration-300`}
      animate={{
        opacity: isCollapsed ? 0 : 1,
      }}
      transition={springPresets.smooth}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 flex-shrink-0 h-15">
        {currentView === 'projects' ? (
          <div className="flex items-center justify-between">
            <svg className="w-6 h-6" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" fillRule="evenodd" clipRule="evenodd" strokeLinejoin="round" strokeMiterlimit="2">
              <g fillRule="nonzero">
                <path d="M6 131C6 61.965 61.965 6 131 6h249.998c69.035 0 125 55.965 125 125v249.998c0 69.035-55.965 125-125 125H131c-69.035 0-125-55.965-125-125V131z" fill="#fd3"/>
                <path d="M338.41 101.312h-45.388l37.824 66.457-83.212-66.457h-45.389l41.607 81.226-86.995-81.226h-45.389l45.389 103.392-45.389 206.763h45.389l86.995-221.534-41.607 221.534h45.389l83.212-236.304-37.824 236.304h45.389l83.212-258.47-83.212-51.685z"/>
              </g>
            </svg>
            <div className="flex items-center gap-2">
              <button
                onClick={handleNewProject}
                disabled={isCreating}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-transform hover:scale-105 active:scale-95"
                aria-label="New project"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                onClick={onToggleCollapse}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-transform hover:scale-105 active:scale-95"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ) : (
          // Both homeview and artifacts view get the same header with Outline/Agents toggle
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackClick}
              className="p-1 hover:bg-gray-100 rounded-md flex-shrink-0 transition-transform hover:scale-105 active:scale-95"
              aria-label="Back to projects"
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 flex-1 relative">
              <div
                className="absolute inset-1 bg-white rounded-md shadow-sm transition-transform duration-300"
                style={{ 
                  width: 'calc(50% - 2px)',
                  transform: chatSubView === 'artifacts' ? 'translateX(0)' : 'translateX(calc(100% + 4px))'
                }}
              />
              <button
                onClick={() => setChatSubView('artifacts')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex-1 relative z-10 ${
                  chatSubView === 'artifacts'
                    ? 'text-indigo-700'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                Outline
              </button>
              <button
                onClick={() => setChatSubView('chat')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex-1 relative z-10 ${
                  chatSubView === 'chat'
                    ? 'text-indigo-700'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                Agents
              </button>
            </div>

            <button
              onClick={onToggleCollapse}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md flex-shrink-0 transition-transform hover:scale-105 active:scale-95"
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
            </button>
          </div>
        )}
      </div>

      {/* View Container with Slide Transitions */}
      <div className="flex-1 relative overflow-hidden">
        {/* Projects List View */}
        <motion.div
          className="absolute inset-0 flex flex-col"
          animate={{
            x: currentView === 'projects' ? 0 : '-100%',
          }}
          transition={springPresets.smooth}
        >
          <div className="flex-1 overflow-y-auto">
        {loading ? (
          <LoadingSpinner size="sm" className="p-4" />
        ) : projects.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No projects yet. Create one to get started!
          </div>
        ) : (
          <div className="p-2">
            {projects.map((project, index) => {
              const projectIsActive = isActive(project.id);
              const artifacts = project.artifacts || [];
              // Show artifacts when project is active (only visible in projects view anyway)
              const showArtifacts = projectIsActive;

              return (
                <motion.div 
                  key={project.id} 
                  className="mb-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, ...springPresets.smooth }}
                >
                  <button
                    onClick={() => handleProjectClick(project.id)}
                    className={`w-full text-left p-3 rounded-lg transition-transform hover:scale-[1.01] active:scale-[0.99] ${
                      projectIsActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "hover:bg-gray-100 text-gray-900"
                    }`}
                  >
                    <div className="font-medium text-sm truncate">
                      {project.title || "New Project"}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {formatDate(project.created_at)}
                    </div>
                  </button>
                  
                  {/* Artifacts list - show when project is active */}
                  {/*showArtifacts && (
                    <div className="pl-8 pr-2 pt-1 pb-2">
                      {artifacts.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-gray-500 italic">
                          No artifacts yet
                        </div>
                      ) : (
                        artifacts.map((artifact) => (
                          <button
                            key={artifact.id}
                            onClick={() => handleArtifactClick(artifact.id, artifact.type)}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-gray-100 active:bg-gray-200 transition-colors text-sm text-gray-700 cursor-pointer"
                          >
                            <ArtifactIcon type={artifact.type} />
                            <span className="truncate flex-1 text-left">{artifact.title}</span>
                          </button>
                        ))
                      )}
                    </div>
                  */}
                </motion.div>
              );
            })}
          </div>
        )}
          </div>
        </motion.div>

        {/* Chat Interface View */}
        {selectedProjectId && (
          <motion.div
            className="absolute inset-0 flex flex-col"
            animate={{
              x: currentView === 'chat' ? 0 : '100%',
            }}
            transition={springPresets.smooth}
          >
            {chatSubView === 'chat' ? (
              // Show chat when 'Agents' tab is selected (both homeview and artifacts view)
              <div className="flex-1 overflow-y-auto">
                <ChatInterface 
                  projectId={selectedProjectId}
                />
              </div>
            ) : (
              // Show artifacts grid when 'Outline' tab is selected (both homeview and artifacts view)
              selectedProject && (
                <ArtifactsGridView
                  project={selectedProject}
                  artifacts={selectedProject.artifacts || []}
                  onArtifactClick={handleArtifactPreviewClick}
                  onArtifactFullscreen={onArtifactFullscreen || (() => {})}
                  onUpdateProject={updateProject}
                  onCreateArtifact={handleCreateArtifact}
                  // Selection state
                  selectedItem={selectedItem}
                  // Saved layouts props
                  savedLayouts={savedLayouts}
                  currentLayout={currentLayout}
                  isComplexLayout={isComplexLayout(currentLayout)}
                  onApplyLayout={onApplyLayout || (() => {})}
                  onSaveLayout={onSaveLayout || (() => {})}
                  onRenameLayout={onRenameLayout || (() => {})}
                  onDeleteLayout={onDeleteLayout || (() => {})}
                />
              )
            )}
          </motion.div>
        )}
      </div>

      {/* Artifact Preview Modal */}
      {previewArtifact && (
        <ArtifactPreviewModal
          artifact={previewArtifact}
          onClose={() => setPreviewArtifact(null)}
          onOpenFull={handleOpenArtifactFull}
        />
      )}
    </motion.div>
  );
}
