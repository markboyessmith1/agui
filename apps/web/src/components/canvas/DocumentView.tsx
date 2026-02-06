"use client";

import { useState, memo } from "react";
import { type Artifact } from "@/types/projects";
import { type DocumentData } from "@/types/documents";
import { useArtifacts } from "@/hooks/useArtifacts";
import { useParams } from "next/navigation";
import { LiveblocksDocumentEditor } from "@/components/document/LiveblocksDocumentEditor";
import { EmbeddedDocumentEditor } from "@/components/document/EmbeddedDocumentEditor";

interface DocumentViewProps {
  artifact: Artifact;
  /** When true, renders in a compact mode suitable for canvas embedding */
  embedded?: boolean;
}

function DocumentViewInner({ artifact, embedded = false }: DocumentViewProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { updateArtifact } = useArtifacts(projectId);
  const [title, setTitle] = useState(artifact.title);

  const documentData = artifact.data as DocumentData | undefined;
  const initialContent = documentData?.content || "";

  const handleTitleChange = async (newTitle: string) => {
    setTitle(newTitle);
    if (projectId) {
      await updateArtifact(artifact.id, { title: newTitle });
    }
  };

  // Embedded mode: use separate Liveblocks client to avoid nesting providers
  if (embedded) {
    return (
      <div className="h-full flex flex-col bg-white br">
        <div className="flex-1 overflow-auto">
          <EmbeddedDocumentEditor
            roomId={artifact.id}
            initialContent={initialContent}
            placeholder="Start writing..."
          />
        </div>
      </div>
    );
  }

  // Full mode: standard layout with title bar
  return (
    <div className="h-full flex flex-col bg-white">
      {/* Document header with editable title */}
      <div className="flex items-center px-6 py-3 border-b border-gray-100">
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="flex-1 bg-transparent text-gray-900 text-lg font-semibold border-none outline-none focus:outline-none px-2 py-1 rounded hover:bg-gray-50 transition-colors"
          placeholder="Document Title"
        />
      </div>

      {/* Full document editor */}
      <div className="flex-1 overflow-hidden">
        <LiveblocksDocumentEditor
          roomId={artifact.id}
          mode="full"
          initialContent={initialContent}
          placeholder="Start writing your document..."
        />
      </div>
    </div>
  );
}

export const DocumentView = memo(DocumentViewInner);
