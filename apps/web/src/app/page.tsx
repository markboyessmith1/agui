"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useProjects } from "@/hooks/useProjects";

export default function HomePage() {
  const router = useRouter();
  const { projects, loading } = useProjects();

  useEffect(() => {
    if (!loading) {
      // Redirect to first project if available, otherwise show empty state
      if (projects.length > 0) {
        router.push(`/projects/${projects[0].id}`);
      } else {
        router.push("/projects/new");
      }
    }
  }, [projects, loading, router]);

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-gray-500">Redirecting...</div>
    </div>
  );
}
