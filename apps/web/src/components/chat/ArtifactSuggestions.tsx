"use client";

import { useState } from "react";
import { FileText, Layout, BarChart3, Table } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArtifactType } from "@/types/projects";

interface ArtifactSuggestion {
  id: string;
  type: ArtifactType;
  title: string;
  description?: string;
}

interface ArtifactSuggestionsProps {
  suggestions: ArtifactSuggestion[];
  onCreateArtifact: (type: ArtifactType, title: string) => Promise<void>;
}

const artifactIcons: Record<ArtifactType, React.ComponentType<{ className?: string }>> = {
  canvas: Layout,
  document: FileText,
  dashboard: BarChart3,
  data_table: Table,
  kanban: Table, // Using Table icon for Kanban
};

const artifactLabels: Record<ArtifactType, string> = {
  canvas: "Canvas",
  document: "Document",
  dashboard: "Dashboard",
  data_table: "Data Table",
  kanban: "Kanban",
};

export function ArtifactSuggestions({ suggestions, onCreateArtifact }: ArtifactSuggestionsProps) {
  // #region agent log
  fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ArtifactSuggestions.tsx:36',message:'ArtifactSuggestions component mounted',data:{suggestionsCount:suggestions.length,suggestions},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F4'})}).catch(()=>{});
  // #endregion
  
  const [creatingIds, setCreatingIds] = useState<Set<string>>(new Set());
  const [createdIds, setCreatedIds] = useState<Set<string>>(new Set());

  const handleCreate = async (suggestion: ArtifactSuggestion) => {
    setCreatingIds((prev) => new Set(prev).add(suggestion.id));
    
    try {
      await onCreateArtifact(suggestion.type, suggestion.title);
      setCreatedIds((prev) => new Set(prev).add(suggestion.id));
    } catch (error) {
      console.error("Failed to create artifact:", error);
    } finally {
      setCreatingIds((prev) => {
        const next = new Set(prev);
        next.delete(suggestion.id);
        return next;
      });
    }
  };

  return (
    <div className="w-full my-4">
      <div className="flex flex-col gap-2">
        {suggestions.map((suggestion) => {
          const Icon = artifactIcons[suggestion.type];
          const isCreating = creatingIds.has(suggestion.id);
          const isCreated = createdIds.has(suggestion.id);

          return (
            <div
              key={suggestion.id}
              className="rounded-[20px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none p-3 flex items-start justify-end gap-3"
            >
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                <Icon className="w-4 h-4 text-gray-700" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold text-gray-900">{suggestion.title}</span>
                  {/* <span className="text-xs text-gray-500 uppercase tracking-wide">{artifactLabels[suggestion.type]}</span> */}
                </div>
                {suggestion.description && (
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {suggestion.description}
                  </p>
                )}
              <Button
                onClick={() => handleCreate(suggestion)}
                disabled={isCreating || isCreated}
                size="xs"
                className="flex-shrink-0 mt-2"
                variant={isCreated ? "outline" : "default"}
              >
                {isCreating ? "Creating..." : isCreated ? "Created" : "Create"}
              </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
