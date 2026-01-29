"use client";

import { useParams } from "next/navigation";
import { ChatNavPanel } from "@/components/layout/ChatNavPanel";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { EmptyConversationState } from "@/components/chat/EmptyConversationState";
import { useRouter } from "next/navigation";
import { useProjects } from "@/hooks/useProjects";
import { useEffect, useState } from "react";

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.projectId as string;
  const { getProject, createProject } = useProjects();
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    if (projectId) {
      const project = getProject(projectId);
      if (!project) {
        // Project doesn't exist, could redirect or show error
        // For now, we'll allow it to proceed (might be created on first message)
        setIsValidating(false);
      } else {
        setIsValidating(false);
      }
    } else {
      setIsValidating(false);
    }
  }, [projectId, getProject]);

  const handleNewProject = async () => {
    const newProject = await createProject();
    if (newProject) {
      router.push(`/projects/${newProject.id}`);
    }
  };

  if (isValidating) {
    return (
      <div className="flex h-screen">
        <ChatNavPanel />
        <div className="flex-1 flex items-center justify-center my-4 mr-4">
          <div className="text-gray-500">Loading...</div>
        </div>
      </div>
    );
  }

  // Get threadId for key prop to force remount when thread changes
  const project = projectId ? getProject(projectId) : undefined;
  const threadId = project?.threadId || projectId;

  return (
    <div className="flex h-screen">
      <ChatNavPanel />
      <div className="flex-1 flex flex-col h-full my-4 mr-4 content-region">
        {projectId ? (
          <ChatInterface key={threadId} projectId={projectId} />
        ) : (
          // <EmptyConversationState onNewConversation={handleNewProject} />
          <div>
            <h1>No project selected</h1>
          </div>
        )}
      </div>
    </div>
  );
}
