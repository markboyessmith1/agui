"use client";

import { useState, useEffect, useCallback } from 'react';
import { type Artifact, type ArtifactType } from '@/types/projects';
import { useProjects } from './useProjects';

interface UseArtifactsReturn {
  artifacts: Artifact[];
  loading: boolean;
  error: string | null;
  createArtifact: (type: ArtifactType, title: string, data?: any) => Promise<Artifact | null>;
  updateArtifact: (artifactId: string, updates: Partial<Artifact>) => Promise<boolean>;
  deleteArtifact: (artifactId: string) => Promise<boolean>;
  getArtifact: (artifactId: string) => Artifact | undefined;
}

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

export function useArtifacts(projectId: string): UseArtifactsReturn {
  const { getProject, updateProject } = useProjects();
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load artifacts from project
  useEffect(() => {
    const project = getProject(projectId);
    if (project) {
      setArtifacts(project.artifacts || []);
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [projectId, getProject]);

  const saveArtifacts = useCallback((newArtifacts: Artifact[]) => {
    // Read directly from localStorage to avoid race condition with hook state
    let project = getProject(projectId);
    if (!project && typeof window !== 'undefined') {
      // Fallback: read directly from localStorage if hook state hasn't loaded yet
      try {
        const stored = localStorage.getItem('projects');
        if (stored) {
          const allProjects = JSON.parse(stored);
          project = allProjects.find((p: any) => p.id === projectId);
        }
      } catch (err) {
        console.error('Error reading from localStorage:', err);
      }
    }
    if (!project) {
      throw new Error('Project not found');
    }
    updateProject(projectId, { artifacts: newArtifacts });
    setArtifacts(newArtifacts);
  }, [projectId, getProject, updateProject]);

  const createArtifact = useCallback(async (
    type: ArtifactType,
    title: string,
    data?: any
  ): Promise<Artifact | null> => {
    try {
      setError(null);

      const now = new Date().toISOString();
      const newArtifact: Artifact = {
        id: generateUUID(),
        projectId,
        type,
        title,
        data: data || {},
        created_at: now,
        updated_at: now,
      };

      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useArtifacts.ts:88',message:'createArtifact - before merge',data:{projectId,currentArtifactsCount:artifacts.length,newArtifactId:newArtifact.id,newArtifactTitle:title},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      
      // Get current artifacts from project to avoid stale state
      let currentArtifacts = artifacts;
      let project = getProject(projectId);
      if (!project && typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('projects');
          if (stored) {
            const allProjects = JSON.parse(stored);
            project = allProjects.find((p: any) => p.id === projectId);
            if (project) {
              currentArtifacts = project.artifacts || [];
            }
          }
        } catch (err) {
          console.error('Error reading from localStorage:', err);
        }
      } else if (project) {
        currentArtifacts = project.artifacts || [];
      }

      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useArtifacts.ts:107',message:'createArtifact - after reading project',data:{projectId,currentArtifactsCount:currentArtifacts.length,artifactIds:currentArtifacts.map((a:any)=>a.id)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion

      const updatedArtifacts = [...currentArtifacts, newArtifact];
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/08a37e15-b31e-41bb-90e4-9cda9f8796c5',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useArtifacts.ts:111',message:'createArtifact - after merge',data:{projectId,updatedArtifactsCount:updatedArtifacts.length,allArtifactIds:updatedArtifacts.map((a:any)=>a.id)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      
      saveArtifacts(updatedArtifacts);

      return newArtifact;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create artifact';
      setError(errorMessage);
      console.error('Error creating artifact:', err);
      return null;
    }
  }, [artifacts, projectId, saveArtifacts, getProject]);

  const updateArtifact = useCallback(async (
    artifactId: string,
    updates: Partial<Artifact>
  ): Promise<boolean> => {
    try {
      setError(null);

      // Get current artifacts from project to avoid stale state
      let currentArtifacts = artifacts;
      let project = getProject(projectId);
      if (!project && typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('projects');
          if (stored) {
            const allProjects = JSON.parse(stored);
            project = allProjects.find((p: any) => p.id === projectId);
            if (project) {
              currentArtifacts = project.artifacts || [];
            }
          }
        } catch (err) {
          console.error('Error reading from localStorage:', err);
        }
      } else if (project) {
        currentArtifacts = project.artifacts || [];
      }

      const updatedArtifacts = currentArtifacts.map((artifact) => {
        if (artifact.id === artifactId) {
          return {
            ...artifact,
            ...updates,
            updated_at: new Date().toISOString(),
          };
        }
        return artifact;
      });

      const updated = updatedArtifacts.find((artifact) => artifact.id === artifactId);
      if (!updated) {
        throw new Error('Artifact not found');
      }

      saveArtifacts(updatedArtifacts);
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update artifact';
      setError(errorMessage);
      console.error('Error updating artifact:', err);
      return false;
    }
  }, [artifacts, projectId, saveArtifacts, getProject]);

  const deleteArtifact = useCallback(async (artifactId: string): Promise<boolean> => {
    try {
      setError(null);

      // Get current artifacts from project to avoid stale state
      let currentArtifacts = artifacts;
      let project = getProject(projectId);
      if (!project && typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('projects');
          if (stored) {
            const allProjects = JSON.parse(stored);
            project = allProjects.find((p: any) => p.id === projectId);
            if (project) {
              currentArtifacts = project.artifacts || [];
            }
          }
        } catch (err) {
          console.error('Error reading from localStorage:', err);
        }
      } else if (project) {
        currentArtifacts = project.artifacts || [];
      }

      const updatedArtifacts = currentArtifacts.filter((artifact) => artifact.id !== artifactId);
      saveArtifacts(updatedArtifacts);

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete artifact';
      setError(errorMessage);
      console.error('Error deleting artifact:', err);
      return false;
    }
  }, [artifacts, projectId, saveArtifacts, getProject]);

  const getArtifact = useCallback((artifactId: string): Artifact | undefined => {
    return artifacts.find((artifact) => artifact.id === artifactId);
  }, [artifacts]);

  return {
    artifacts,
    loading,
    error,
    createArtifact,
    updateArtifact,
    deleteArtifact,
    getArtifact,
  };
}
