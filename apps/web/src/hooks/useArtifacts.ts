"use client";

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { type Artifact, type ArtifactType } from '@/types/projects';
import { supabase } from '@/lib/supabase';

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

// Transform database artifact to Artifact interface
function transformArtifact(dbArtifact: any): Artifact {
  return {
    id: dbArtifact.id,
    projectId: dbArtifact.project_id,
    type: dbArtifact.type,
    title: dbArtifact.title,
    data: dbArtifact.data,
    layout: dbArtifact.layout,
    created_at: dbArtifact.created_at,
    updated_at: dbArtifact.updated_at,
  };
}

export function useArtifacts(projectId: string): UseArtifactsReturn {
  const queryClient = useQueryClient();

  // Fetch artifacts for this project
  const { data: artifacts = [], isLoading, error: queryError } = useQuery({
    queryKey: ['artifacts', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('artifacts')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return (data || []).map(transformArtifact);
    },
    enabled: !!projectId,
  });

  // Convert error to string for API compatibility
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch artifacts') : null;

  // Create artifact mutation with idempotent upsert
  const createArtifactMutation = useMutation({
    mutationFn: async ({ type, title, data: artifactData }: { type: ArtifactType; title: string; data?: any }): Promise<Artifact> => {
      const artifactId = generateUUID();
      
      // Use upsert to handle potential duplicates (idempotent operation)
      const { data, error } = await supabase
        .from('artifacts')
        .upsert({
          id: artifactId,
          project_id: projectId,
          type,
          title,
          data: artifactData || {},
        }, { onConflict: 'id' })
        .select()
        .single();
      
      if (error) throw error;
      return transformArtifact(data);
    },
    onSuccess: () => {
      // Invalidate both artifacts and projects queries to keep everything in sync
      queryClient.invalidateQueries({ queryKey: ['artifacts', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  // Wrapper to maintain API compatibility (returns Artifact | null)
  const createArtifact = useCallback(async (
    type: ArtifactType,
    title: string,
    data?: any
  ): Promise<Artifact | null> => {
    try {
      return await createArtifactMutation.mutateAsync({ type, title, data });
    } catch (err) {
      console.error('Error creating artifact:', err);
      return null;
    }
  }, [createArtifactMutation]);

  // Update artifact mutation
  const updateArtifactMutation = useMutation({
    mutationFn: async ({ artifactId, updates }: { artifactId: string; updates: Partial<Artifact> }) => {
      // Transform updates to match database column names
      const dbUpdates: any = {};
      if (updates.title !== undefined) dbUpdates.title = updates.title;
      if (updates.data !== undefined) dbUpdates.data = updates.data;
      if (updates.layout !== undefined) dbUpdates.layout = updates.layout;
      if (updates.type !== undefined) dbUpdates.type = updates.type;
      // Note: projectId should not be updated

      const { error } = await supabase
        .from('artifacts')
        .update(dbUpdates)
        .eq('id', artifactId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artifacts', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const updateArtifact = useCallback(async (
    artifactId: string,
    updates: Partial<Artifact>
  ): Promise<boolean> => {
    try {
      await updateArtifactMutation.mutateAsync({ artifactId, updates });
      return true;
    } catch (err) {
      console.error('Error updating artifact:', err);
      return false;
    }
  }, [updateArtifactMutation]);

  // Delete artifact mutation
  const deleteArtifactMutation = useMutation({
    mutationFn: async (artifactId: string) => {
      const { error } = await supabase
        .from('artifacts')
        .delete()
        .eq('id', artifactId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artifacts', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const deleteArtifact = useCallback(async (artifactId: string): Promise<boolean> => {
    try {
      await deleteArtifactMutation.mutateAsync(artifactId);
      return true;
    } catch (err) {
      console.error('Error deleting artifact:', err);
      return false;
    }
  }, [deleteArtifactMutation]);

  // Get artifact by ID from cached data
  const getArtifact = useCallback((artifactId: string): Artifact | undefined => {
    return artifacts.find((artifact) => artifact.id === artifactId);
  }, [artifacts]);

  return {
    artifacts,
    loading: isLoading,
    error,
    createArtifact,
    updateArtifact,
    deleteArtifact,
    getArtifact,
  };
}
