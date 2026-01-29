"use client";

import { useState, useEffect, useCallback } from 'react';
import { type Project } from '@/types/projects';
import { type AgentThread } from '@/types/conversations';

interface UseProjectsReturn {
  projects: Project[];
  loading: boolean;
  error: string | null;
  fetchProjects: () => Promise<void>;
  createProject: (title?: string) => Promise<Project | null>;
  updateProject: (projectId: string, updates: Partial<Project>) => Promise<boolean>;
  deleteProject: (projectId: string) => Promise<boolean>;
  getProject: (projectId: string) => Project | undefined;
}

// For now, we'll use a mock org_id. In production, this should come from auth context
const MOCK_ORG_ID = 'default-org';
const MOCK_USER_ID = 'default-user';

const STORAGE_KEY = 'projects';
const OLD_STORAGE_KEY = 'agent_threads'; // For migration

// Simple UUID v4 generator
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback UUID generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Migrate old AgentThread data to Project format
function migrateOldData(): Project[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const oldData = localStorage.getItem(OLD_STORAGE_KEY);
    if (!oldData) return [];
    
    const oldThreads: AgentThread[] = JSON.parse(oldData);
    const migratedProjects: Project[] = oldThreads.map((thread) => ({
      id: generateUUID(),
      threadId: thread.id, // Preserve thread ID
      title: thread.title,
      org_id: thread.org_id,
      created_by: thread.created_by,
      created_at: thread.created_at,
      updated_at: thread.updated_at,
      artifacts: [], // Initialize empty artifacts array
    }));
    
    // Save migrated data
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedProjects));
    // Optionally remove old data after migration
    localStorage.removeItem(OLD_STORAGE_KEY);
    
    return migratedProjects;
  } catch (error) {
    console.error('Error migrating old data:', error);
    return [];
  }
}

// LocalStorage helper functions
function getStoredProjects(): Project[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as Project[];
    }
    
    // Check for old data and migrate
    const oldData = localStorage.getItem(OLD_STORAGE_KEY);
    if (oldData) {
      return migrateOldData();
    }
    
    return [];
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return [];
  }
}

function saveProjects(projects: Project[]): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      console.error('LocalStorage quota exceeded');
      throw new Error('Storage quota exceeded. Please delete some projects.');
    }
    console.error('Error saving to localStorage:', error);
    throw error;
  }
}

function clearAllProjects(): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(OLD_STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing projects from localStorage:', error);
  }
}

export function useProjects(orgId?: string): UseProjectsReturn {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeOrgId = orgId || MOCK_ORG_ID;

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const allProjects = getStoredProjects();
      // Filter by org_id and sort by created_at descending
      const filtered = allProjects
        .filter((project) => project.org_id === activeOrgId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setProjects(filtered);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch projects';
      setError(errorMessage);
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId]);

  const createProject = useCallback(async (title?: string): Promise<Project | null> => {
    try {
      setError(null);

      const now = new Date().toISOString();
      const newProject: Project = {
        id: generateUUID(),
        threadId: generateUUID(), // Generate unique thread ID for LangGraph
        title: title || null,
        org_id: activeOrgId,
        created_by: MOCK_USER_ID,
        created_at: now,
        updated_at: now,
        artifacts: [], // Initialize empty artifacts array
      };

      const allProjects = getStoredProjects();
      const updatedProjects = [newProject, ...allProjects];
      saveProjects(updatedProjects);

      setProjects((prev) => [newProject, ...prev]);
      return newProject;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create project';
      setError(errorMessage);
      console.error('Error creating project:', err);
      return null;
    }
  }, [activeOrgId]);

  const updateProject = useCallback(async (
    projectId: string,
    updates: Partial<Project>
  ): Promise<boolean> => {
    try {
      setError(null);

      const allProjects = getStoredProjects();
      const updatedProjects = allProjects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            ...updates,
            updated_at: new Date().toISOString(),
          };
        }
        return project;
      });

      const updated = updatedProjects.find((project) => project.id === projectId);
      if (!updated) {
        throw new Error('Project not found');
      }

      saveProjects(updatedProjects);
      setProjects((prev) =>
        prev.map((project) => (project.id === projectId ? updated : project))
      );
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update project';
      setError(errorMessage);
      console.error('Error updating project:', err);
      return false;
    }
  }, []);

  const deleteProject = useCallback(async (projectId: string): Promise<boolean> => {
    try {
      setError(null);

      const allProjects = getStoredProjects();
      const updatedProjects = allProjects.filter((project) => project.id !== projectId);
      saveProjects(updatedProjects);

      setProjects((prev) => prev.filter((project) => project.id !== projectId));
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete project';
      setError(errorMessage);
      console.error('Error deleting project:', err);
      return false;
    }
  }, []);

  const getProject = useCallback((projectId: string): Project | undefined => {
    return projects.find((project) => project.id === projectId);
  }, [projects]);

  useEffect(() => {
    // NOTE: clearAllProjects() removed - it was clearing localStorage on every mount
    // This was causing projects and artifacts to disappear
    // If you need to clear projects for testing, do it manually via browser dev tools
    fetchProjects();
  }, [fetchProjects]);

  return {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    getProject,
  };
}
