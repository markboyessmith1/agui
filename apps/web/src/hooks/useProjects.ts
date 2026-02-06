"use client";

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { type Project, type Artifact, type LayoutPane } from '@/types/projects';
import { supabase } from '@/lib/supabase';

interface UseProjectsReturn {
  projects: Project[];
  loading: boolean;
  error: string | null;
  fetchProjects: () => Promise<void>;
  createProject: (title?: string | null) => Promise<Project | null>;
  updateProject: (projectId: string, updates: Partial<Project>) => Promise<boolean>;
  updateProjectLayout: (projectId: string, layout: LayoutPane | null) => Promise<boolean>;
  deleteProject: (projectId: string) => Promise<boolean>;
  getProject: (projectId: string) => Project | undefined;
}

// For now, we'll use a mock org_id. In production, this should come from auth context
const MOCK_ORG_ID = 'default-org';
const MOCK_USER_ID = 'default-user';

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

// Transform Supabase response to Project interface
function transformProject(dbProject: any): Project {
  return {
    id: dbProject.id,
    threadId: dbProject.thread_id,
    title: dbProject.title,
    description: dbProject.description,
    artifact_order: dbProject.artifact_order,
    org_id: dbProject.org_id,
    created_by: dbProject.created_by,
    created_at: dbProject.created_at,
    updated_at: dbProject.updated_at,
    layout: dbProject.layout,
    artifacts: (dbProject.artifacts || []).map((a: any) => ({
      id: a.id,
      projectId: a.project_id,
      type: a.type,
      title: a.title,
      data: a.data,
      layout: a.layout,
      created_at: a.created_at,
      updated_at: a.updated_at,
    })),
  };
}

export function useProjects(orgId?: string): UseProjectsReturn {
  const queryClient = useQueryClient();
  const activeOrgId = orgId || MOCK_ORG_ID;

  // Fetch projects with their artifacts
  const { data: projects = [], isLoading, error: queryError, refetch } = useQuery({
    queryKey: ['projects', activeOrgId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*, artifacts(*)')
        .eq('org_id', activeOrgId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return (data || []).map(transformProject);
    },
  });

  // Convert error to string for API compatibility
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch projects') : null;

  // Fetch projects - for API compatibility, wraps refetch
  const fetchProjects = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // Create project mutation
  const createProjectMutation = useMutation({
    mutationFn: async (title?: string | null): Promise<Project> => {
      const projectId = generateUUID();
      const threadId = generateUUID();
      const canvasId = generateUUID();
      const now = new Date().toISOString();

      // Insert project
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .insert({
          id: projectId,
          thread_id: threadId,
          title: title || null,
          org_id: activeOrgId,
          created_by: MOCK_USER_ID,
        })
        .select()
        .single();
      
      if (projectError) throw projectError;

      // Insert default canvas artifact
      const canvasTitle = title ? `${title} - Canvas` : 'Default Canvas';
      const { error: artifactError } = await supabase
        .from('artifacts')
        .insert({
          id: canvasId,
          project_id: projectId,
          type: 'canvas',
          title: canvasTitle,
          data: { title: canvasTitle, state: {} },
        });
      
      if (artifactError) {
        console.error('Error creating default canvas:', artifactError);
        // Don't fail the project creation if canvas fails
      }

      // Construct the return value matching Project interface
      const newProject: Project = {
        id: projectData.id,
        threadId: projectData.thread_id,
        title: projectData.title,
        org_id: projectData.org_id,
        created_by: projectData.created_by,
        created_at: projectData.created_at,
        updated_at: projectData.updated_at,
        artifacts: [{
          id: canvasId,
          projectId: projectId,
          type: 'canvas',
          title: canvasTitle,
          data: { title: canvasTitle, state: {} },
          created_at: now,
          updated_at: now,
        }],
      };

      return newProject;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeOrgId] });
    },
  });

  // Wrapper to maintain API compatibility (returns Project | null)
  const createProject = useCallback(async (title?: string): Promise<Project | null> => {
    try {
      return await createProjectMutation.mutateAsync(title);
    } catch (err) {
      console.error('Error creating project:', err);
      return null;
    }
  }, [createProjectMutation]);

  // Update project mutation
  const updateProjectMutation = useMutation({
    mutationFn: async ({ projectId, updates }: { projectId: string; updates: Partial<Project> }) => {
      // Transform updates to match database column names
      const dbUpdates: any = {};
      if (updates.title !== undefined) dbUpdates.title = updates.title;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.artifact_order !== undefined) dbUpdates.artifact_order = updates.artifact_order;
      if (updates.threadId !== undefined) dbUpdates.thread_id = updates.threadId;
      if (updates.org_id !== undefined) dbUpdates.org_id = updates.org_id;
      if (updates.created_by !== undefined) dbUpdates.created_by = updates.created_by;
      // Note: artifacts are updated separately via useArtifacts hook

      const { error } = await supabase
        .from('projects')
        .update(dbUpdates)
        .eq('id', projectId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeOrgId] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const updateProject = useCallback(async (projectId: string, updates: Partial<Project>): Promise<boolean> => {
    try {
      await updateProjectMutation.mutateAsync({ projectId, updates });
      return true;
    } catch (err) {
      console.error('Error updating project:', err);
      return false;
    }
  }, [updateProjectMutation]);

  // Delete project mutation
  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      // Artifacts will be cascade deleted due to FK constraint
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeOrgId] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const deleteProject = useCallback(async (projectId: string): Promise<boolean> => {
    try {
      await deleteProjectMutation.mutateAsync(projectId);
      return true;
    } catch (err) {
      console.error('Error deleting project:', err);
      return false;
    }
  }, [deleteProjectMutation]);

  // Update project layout mutation
  const updateProjectLayoutMutation = useMutation({
    mutationFn: async ({ projectId, layout }: { projectId: string; layout: LayoutPane | null }) => {
      const { data, error } = await supabase
        .from('projects')
        .update({ layout })
        .eq('id', projectId)
        .select();
      
      if (error) {
        // Special handling for schema cache errors
        if (error.code === 'PGRST204') {
          console.error('⚠️ Supabase schema cache error: The "layout" column is not recognized.');
          console.error('💡 Solution: Reload your Supabase schema cache in the dashboard or run: NOTIFY pgrst, \'reload schema\';');
        }
        console.error('Supabase error updating layout:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        throw error;
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeOrgId] });
    },
    onError: (error: any) => {
      console.error('Mutation error:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
      });
    },
  });

  // Wrapper to update project layout
  const updateProjectLayout = useCallback(async (projectId: string, layout: LayoutPane | null): Promise<boolean> => {
    try {
      await updateProjectLayoutMutation.mutateAsync({ projectId, layout });
      return true;
    } catch (err) {
      console.error('Error updating project layout:', err);
      return false;
    }
  }, [updateProjectLayoutMutation]);

  // Get project by ID from cached data
  const getProject = useCallback((projectId: string): Project | undefined => {
    return projects.find((project) => project.id === projectId);
  }, [projects]);

  return {
    projects,
    loading: isLoading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    updateProjectLayout,
    deleteProject,
    getProject,
  };
}
