"use client";

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { type SavedLayout, type LayoutPane } from '@/types/projects';
import { supabase } from '@/lib/supabase';

interface UseSavedLayoutsReturn {
  savedLayouts: SavedLayout[];
  loading: boolean;
  error: string | null;
  createSavedLayout: (name: string, layout: LayoutPane) => Promise<SavedLayout | null>;
  updateSavedLayout: (layoutId: string, layout: LayoutPane) => Promise<boolean>;
  deleteSavedLayout: (layoutId: string) => Promise<boolean>;
  renameSavedLayout: (layoutId: string, name: string) => Promise<boolean>;
  getSavedLayout: (layoutId: string) => SavedLayout | undefined;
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

// Transform Supabase response to SavedLayout interface
function transformSavedLayout(dbLayout: any): SavedLayout {
  return {
    id: dbLayout.id,
    projectId: dbLayout.project_id,
    name: dbLayout.name,
    layout: dbLayout.layout,
    created_at: dbLayout.created_at,
    updated_at: dbLayout.updated_at,
  };
}

export function useSavedLayouts(projectId: string): UseSavedLayoutsReturn {
  const queryClient = useQueryClient();

  // Fetch saved layouts for the project
  const { data: savedLayouts = [], isLoading, error: queryError } = useQuery({
    queryKey: ['savedLayouts', projectId],
    queryFn: async () => {
      if (!projectId) return [];
      
      const { data, error } = await supabase
        .from('saved_layouts')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return (data || []).map(transformSavedLayout);
    },
    enabled: !!projectId,
  });

  // Convert error to string for API compatibility
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Failed to fetch saved layouts') : null;

  // Create saved layout mutation
  const createSavedLayoutMutation = useMutation({
    mutationFn: async ({ name, layout }: { name: string; layout: LayoutPane }): Promise<SavedLayout> => {
      const layoutId = generateUUID();
      const now = new Date().toISOString();

      const { data, error } = await supabase
        .from('saved_layouts')
        .insert({
          id: layoutId,
          project_id: projectId,
          name,
          layout,
        })
        .select()
        .single();
      
      if (error) {
        // Special handling for schema cache errors
        if (error.code === 'PGRST204') {
          console.error('⚠️ Supabase schema cache error: The "saved_layouts" table is not recognized.');
          console.error('💡 Solution: Run the migration and reload your Supabase schema cache.');
        }
        throw error;
      }

      return transformSavedLayout(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedLayouts', projectId] });
    },
  });

  // Wrapper to maintain API compatibility (returns SavedLayout | null)
  const createSavedLayout = useCallback(async (name: string, layout: LayoutPane): Promise<SavedLayout | null> => {
    try {
      return await createSavedLayoutMutation.mutateAsync({ name, layout });
    } catch (err) {
      console.error('Error creating saved layout:', err);
      return null;
    }
  }, [createSavedLayoutMutation]);

  // Update saved layout mutation (for modifying the layout JSON)
  const updateSavedLayoutMutation = useMutation({
    mutationFn: async ({ layoutId, layout }: { layoutId: string; layout: LayoutPane }) => {
      const { error } = await supabase
        .from('saved_layouts')
        .update({ layout })
        .eq('id', layoutId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedLayouts', projectId] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const updateSavedLayout = useCallback(async (layoutId: string, layout: LayoutPane): Promise<boolean> => {
    try {
      await updateSavedLayoutMutation.mutateAsync({ layoutId, layout });
      return true;
    } catch (err) {
      console.error('Error updating saved layout:', err);
      return false;
    }
  }, [updateSavedLayoutMutation]);

  // Delete saved layout mutation
  const deleteSavedLayoutMutation = useMutation({
    mutationFn: async (layoutId: string) => {
      const { error } = await supabase
        .from('saved_layouts')
        .delete()
        .eq('id', layoutId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedLayouts', projectId] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const deleteSavedLayout = useCallback(async (layoutId: string): Promise<boolean> => {
    try {
      await deleteSavedLayoutMutation.mutateAsync(layoutId);
      return true;
    } catch (err) {
      console.error('Error deleting saved layout:', err);
      return false;
    }
  }, [deleteSavedLayoutMutation]);

  // Rename saved layout mutation
  const renameSavedLayoutMutation = useMutation({
    mutationFn: async ({ layoutId, name }: { layoutId: string; name: string }) => {
      const { error } = await supabase
        .from('saved_layouts')
        .update({ name })
        .eq('id', layoutId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedLayouts', projectId] });
    },
  });

  // Wrapper to maintain API compatibility (returns boolean)
  const renameSavedLayout = useCallback(async (layoutId: string, name: string): Promise<boolean> => {
    try {
      await renameSavedLayoutMutation.mutateAsync({ layoutId, name });
      return true;
    } catch (err) {
      console.error('Error renaming saved layout:', err);
      return false;
    }
  }, [renameSavedLayoutMutation]);

  // Get saved layout by ID from cached data
  const getSavedLayout = useCallback((layoutId: string): SavedLayout | undefined => {
    return savedLayouts.find((layout) => layout.id === layoutId);
  }, [savedLayouts]);

  return {
    savedLayouts,
    loading: isLoading,
    error,
    createSavedLayout,
    updateSavedLayout,
    deleteSavedLayout,
    renameSavedLayout,
    getSavedLayout,
  };
}
