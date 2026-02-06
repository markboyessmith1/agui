"use client";

import { type Artifact, type ArtifactType } from "@/types/projects";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// Icon components for artifact types
function ArtifactIcon({ type, className = "w-6 h-6" }: { type: ArtifactType; className?: string }) {
  switch (type) {
    case "canvas":
      return (
        <svg
          className={className}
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
          className={className}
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
          className={className}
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
          className={className}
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

// Type badge component
function TypeBadge({ type }: { type: ArtifactType }) {
  const badgeStyles = {
    canvas: "bg-purple-100 text-purple-700",
    document: "bg-blue-100 text-blue-700",
    dashboard: "bg-green-100 text-green-700",
    data_table: "bg-orange-100 text-orange-700",
  };

  const labels = {
    canvas: "Canvas",
    document: "Document",
    dashboard: "Dashboard",
    data_table: "Data Table",
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded ${badgeStyles[type]}`}>
      {labels[type]}
    </span>
  );
}

// Artifact content preview based on type
function ArtifactContent({ artifact }: { artifact: Artifact }) {
  switch (artifact.type) {
    case "canvas":
      return (
        <div className="border rounded-lg p-6 bg-gray-50 min-h-[300px] flex items-center justify-center">
          <div className="text-center text-gray-500">
            <ArtifactIcon type="canvas" className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p className="text-sm">Canvas preview</p>
            <p className="text-xs mt-1">Open in full view to interact</p>
          </div>
        </div>
      );
    
    case "document":
      const documentContent = artifact.data?.content || "No content available";
      return (
        <div className="border rounded-lg p-6 bg-white min-h-[300px] max-h-[500px] overflow-y-auto">
          <div className="prose prose-sm max-w-none">
            <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans">
              {documentContent}
            </pre>
          </div>
        </div>
      );
    
    case "dashboard":
      return (
        <div className="border rounded-lg p-6 bg-gray-50 min-h-[300px] flex items-center justify-center">
          <div className="text-center text-gray-500">
            <ArtifactIcon type="dashboard" className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p className="text-sm">Dashboard preview</p>
            <p className="text-xs mt-1">Open in full view to see all metrics</p>
          </div>
        </div>
      );
    
    case "data_table":
      return (
        <div className="border rounded-lg p-6 bg-white min-h-[300px] flex items-center justify-center">
          <div className="text-center text-gray-500">
            <ArtifactIcon type="data_table" className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p className="text-sm">Data table preview</p>
            <p className="text-xs mt-1">Open in full view to see all data</p>
          </div>
        </div>
      );
    
    default:
      return (
        <div className="border rounded-lg p-6 bg-gray-50 min-h-[300px] flex items-center justify-center">
          <p className="text-sm text-gray-500">No preview available</p>
        </div>
      );
  }
}

// Format date helper
function formatDate(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface ArtifactPreviewModalProps {
  artifact: Artifact;
  onClose: () => void;
  onOpenFull?: () => void;
}

export function ArtifactPreviewModal({ artifact, onClose, onOpenFull }: ArtifactPreviewModalProps) {
  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="text-gray-600">
              <ArtifactIcon type={artifact.type} />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-xl mb-2">{artifact.title}</DialogTitle>
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <TypeBadge type={artifact.type} />
                <span>
                  {artifact.updated_at
                    ? `Updated ${formatDate(artifact.updated_at)}`
                    : `Created ${formatDate(artifact.created_at)}`}
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-4">
          <ArtifactContent artifact={artifact} />
        </div>

        {onOpenFull && (
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button onClick={onOpenFull} className="bg-indigo-600 hover:bg-indigo-700">
              Open in Full View
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
