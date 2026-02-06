"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChatNavPanel } from "@/components/layout/ChatNavPanel";
import { ChatInput } from "@/components/chat/ChatInput";
import { useProjects } from "@/hooks/useProjects";

export default function HomePage() {
  const router = useRouter();
  const { createProject } = useProjects();
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (prompt: string) => {
    setIsCreating(true);
    try {
      // Create project with null title (title set by user later)
      const project = await createProject(null);
      if (!project) {
        throw new Error("Failed to create project");
      }

      // Store prompt in sessionStorage for initial auto-submit
      // This is transient - will be cleared after first submission
      sessionStorage.setItem(`project-${project.id}-prompt`, prompt);

      // Navigate to project - ChatInterface will auto-submit the prompt
      router.push(`/projects/${project.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex h-screen">
      <ChatNavPanel />
      {/* Main content area - centered chat input */}
      <div className="flex-1 flex flex-col h-full my-4 mr-4 content-region items-center justify-center">
        <ChatInput onSubmit={handleSubmit} isLoading={isCreating} />
      </div>
    </div>
  );
}
