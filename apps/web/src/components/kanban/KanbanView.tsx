"use client";

import { memo, useState, useMemo } from "react";
import { type Artifact } from "@/types/projects";
import { type Task } from "@/types/kanban";
import { RoomProvider } from "@/lib/liveblocks";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap } from "@liveblocks/client";
import { KanbanBoard } from "./KanbanBoard";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useArtifacts } from "@/hooks/useArtifacts";
import { useParams } from "next/navigation";

interface KanbanViewProps {
  artifact: Artifact;
  embedded?: boolean;
}

function KanbanViewInner({ artifact, embedded = false }: KanbanViewProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { updateArtifact } = useArtifacts(projectId);
  const [title, setTitle] = useState(artifact.title);

  // Extract initial tasks from artifact data (memoized to prevent re-seeding)
  const initialTasks = useMemo(() => {
    const tasks = artifact.data?.tasks;
    return Array.isArray(tasks) ? tasks as Partial<Task>[] : undefined;
  }, [artifact.data?.tasks]);

  const handleTitleChange = async (newTitle: string) => {
    setTitle(newTitle);
    if (projectId) {
      await updateArtifact(artifact.id, { title: newTitle });
    }
  };

  const content = (
    <RoomProvider
      id={artifact.id}
      initialPresence={{ selectedTaskId: null, isDragging: false }}
      initialStorage={{ tasks: new LiveMap() }}
    >
      <ClientSideSuspense fallback={<LoadingSpinner className="h-full" />}>
        {() => <KanbanBoard embedded={embedded} initialTasks={initialTasks} />}
      </ClientSideSuspense>
    </RoomProvider>
  );

  if (embedded) {
    return <div className="h-full bg-white">{content}</div>;
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Title bar */}
      <div className="flex items-center px-6 py-3 border-b border-gray-100">
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="flex-1 bg-transparent text-gray-900 text-lg font-semibold border-none outline-none focus:outline-none px-2 py-1 rounded hover:bg-gray-50 transition-colors"
          placeholder="Kanban Board"
        />
      </div>
      
      {/* Board content */}
      <div className="flex-1 overflow-hidden">
        {content}
      </div>
    </div>
  );
}

export const KanbanView = memo(KanbanViewInner);
