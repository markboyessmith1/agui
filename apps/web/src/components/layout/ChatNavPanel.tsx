"use client";

import { useRouter, usePathname } from "next/navigation";
import { useProjects } from "@/hooks/useProjects";
import { useState, useEffect } from "react";
import { type ArtifactType } from "@/types/projects";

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

export function ChatNavPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const { projects, loading, createProject, fetchProjects } = useProjects();
  const [isCreating, setIsCreating] = useState(false);

  // Refresh projects when pathname changes to ensure we have latest artifact data
  useEffect(() => {
    fetchProjects();
  }, [pathname, fetchProjects]);

  // Refresh on window focus to catch changes made in other tabs/windows
  useEffect(() => {
    const handleFocus = () => {
      fetchProjects();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchProjects]);

  // Poll for changes when viewing an active project (to catch artifact creation)
  useEffect(() => {
    const activeProjectId = pathname?.match(/\/projects\/([^/]+)/)?.[1];
    if (!activeProjectId) return;

    // Poll every 1.5 seconds when an active project is visible
    const intervalId = setInterval(() => {
      fetchProjects();
    }, 1500);

    return () => {
      clearInterval(intervalId);
    };
  }, [pathname, fetchProjects]);

  const handleNewProject = async () => {
    setIsCreating(true);
    const newProject = await createProject();
    if (newProject) {
      router.push(`/projects/${newProject.id}`);
    }
    setIsCreating(false);
  };

  const handleProjectClick = (projectId: string) => {
    router.push(`/projects/${projectId}`);
  };

  const handleArtifactClick = (artifactId: string, artifactType: ArtifactType) => {
    // Placeholder for future navigation to artifact
    // For now, we can log or prepare for future navigation
    console.log('Artifact clicked:', artifactId, artifactType);
    // TODO: Navigate to artifact view when routes are implemented
  };

  const isActive = (projectId: string) => {
    return pathname === `/projects/${projectId}`;
  };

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
    <div className="w-64 rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none flex flex-col h-[calc(100vh-2rem)] my-4 ml-4">
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">
          Projects
        </h2>
        <button
          onClick={handleNewProject}
          disabled={isCreating}
          className="w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isCreating ? "Creating..." : "+ New Project"}
        </button>
      </div>

      {/* Projects List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-gray-500">
            Loading...
          </div>
        ) : projects.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No projects yet. Create one to get started!
          </div>
        ) : (
          <div className="p-2">
            {projects.map((project) => {
              const projectIsActive = isActive(project.id);
              const artifacts = project.artifacts || [];
              const showArtifacts = projectIsActive;

              return (
                <div key={project.id} className="mb-1">
                  <button
                    onClick={() => handleProjectClick(project.id)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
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
                  {showArtifacts && (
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
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer - Settings link */}
      <div className="p-4 border-t border-gray-100">
        <button
          onClick={() => router.push("/settings")}
          className={`w-full text-left p-2 rounded-lg transition-colors ${
            pathname === "/settings"
              ? "bg-indigo-50 text-indigo-700"
              : "hover:bg-gray-100 text-gray-700"
          }`}
        >
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-sm font-medium">Settings</span>
          </div>
        </button>
      </div>
    </div>
  );
}
