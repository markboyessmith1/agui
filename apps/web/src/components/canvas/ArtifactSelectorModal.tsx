"use client";

import { useState, type ReactNode } from "react";
import { type ArtifactType, type Artifact } from "@/types/projects";

interface ArtifactSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingArtifacts: Artifact[];
  onCreateNew: (type: ArtifactType) => void;
  onOpenExisting: (artifactId: string) => void;
}

const artifactTypeLabels: Record<ArtifactType, string> = {
  canvas: "Canvas",
  document: "Document",
  dashboard: "Dashboard",
  data_table: "Data Table",
  kanban: "Kanban Board",
};

const artifactTypeIcons: Record<ArtifactType, ReactNode> = {
  canvas: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z" />
    </svg>
  ),
  document: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  dashboard: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  data_table: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  kanban: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
};

export function ArtifactSelectorModal({
  isOpen,
  onClose,
  existingArtifacts,
  onCreateNew,
  onOpenExisting,
}: ArtifactSelectorModalProps) {
  const [activeTab, setActiveTab] = useState<"create" | "existing">("create");

  if (!isOpen) return null;

  const artifactTypes: ArtifactType[] = ["canvas", "document", "dashboard", "data_table", "kanban"];

  // Group artifacts by type
  const artifactsByType = existingArtifacts.reduce((acc, artifact) => {
    if (!acc[artifact.type]) {
      acc[artifact.type] = [];
    }
    acc[artifact.type].push(artifact);
    return acc;
  }, {} as Record<ArtifactType, Artifact[]>);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Add Artifact</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab("create")}
            className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === "create"
                ? "text-indigo-600 border-b-2 border-indigo-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Create New
          </button>
          <button
            onClick={() => setActiveTab("existing")}
            className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === "existing"
                ? "text-indigo-600 border-b-2 border-indigo-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Open Existing ({existingArtifacts.length})
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-12rem)]">
          {activeTab === "create" ? (
            <div className="grid grid-cols-2 gap-4">
              {artifactTypes.map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    onCreateNew(type);
                    onClose();
                  }}
                  className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                >
                  <div className="text-indigo-600">{artifactTypeIcons[type]}</div>
                  <div className="text-left">
                    <div className="font-medium text-gray-900">{artifactTypeLabels[type]}</div>
                    <div className="text-xs text-gray-500">Create new {type}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {existingArtifacts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No existing artifacts found.</p>
                  <p className="text-sm mt-2">Create a new artifact to get started.</p>
                </div>
              ) : (
                artifactTypes.map((type) => {
                  const artifacts = artifactsByType[type] || [];
                  if (artifacts.length === 0) return null;

                  return (
                    <div key={type}>
                      <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <span className="text-indigo-600">{artifactTypeIcons[type]}</span>
                        {artifactTypeLabels[type]}
                      </h3>
                      <div className="space-y-2">
                        {artifacts.map((artifact) => (
                          <button
                            key={artifact.id}
                            onClick={() => {
                              onOpenExisting(artifact.id);
                              onClose();
                            }}
                            className="w-full text-left px-4 py-3 border border-gray-200 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                          >
                            <div className="font-medium text-gray-900">{artifact.title}</div>
                            <div className="text-xs text-gray-500">
                              Created {new Date(artifact.created_at).toLocaleDateString()}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
