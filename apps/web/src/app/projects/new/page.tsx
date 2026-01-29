"use client";

import { ChatNavPanel } from "@/components/layout/ChatNavPanel";
import { EmptyConversationState } from "@/components/chat/EmptyConversationState";
import { useRouter } from "next/navigation";
import { useProjects } from "@/hooks/useProjects";

export default function NewProjectPage() {
  const router = useRouter();
  const { createProject } = useProjects();

  const handleNewProject = async () => {
    const newProject = await createProject();
    if (newProject) {
      router.push(`/projects/${newProject.id}`);
    }
  };

  return (
    <div className="flex h-screen">
      <ChatNavPanel />
      <div className="flex-1 flex flex-col my-4 mr-4">
        <EmptyConversationState onNewConversation={handleNewProject} />
      </div>
    </div>
  );
}
