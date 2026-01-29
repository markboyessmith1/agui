"use client";

import { useState, useEffect, useCallback } from 'react';
import { type AgentThread } from '@/types/conversations';

interface UseConversationsReturn {
  conversations: AgentThread[];
  loading: boolean;
  error: string | null;
  fetchConversations: () => Promise<void>;
  createConversation: (title?: string) => Promise<AgentThread | null>;
  updateConversation: (threadId: string, updates: Partial<AgentThread>) => Promise<boolean>;
  deleteConversation: (threadId: string) => Promise<boolean>;
  getConversation: (threadId: string) => AgentThread | undefined;
}

// For now, we'll use a mock org_id. In production, this should come from auth context
const MOCK_ORG_ID = 'default-org';
const MOCK_USER_ID = 'default-user';

const STORAGE_KEY = 'agent_threads';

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

// LocalStorage helper functions
function getStoredConversations(): AgentThread[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    return JSON.parse(stored) as AgentThread[];
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return [];
  }
}

function saveConversations(conversations: AgentThread[]): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      console.error('LocalStorage quota exceeded');
      throw new Error('Storage quota exceeded. Please delete some conversations.');
    }
    console.error('Error saving to localStorage:', error);
    throw error;
  }
}

export function useConversations(orgId?: string): UseConversationsReturn {
  const [conversations, setConversations] = useState<AgentThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeOrgId = orgId || MOCK_ORG_ID;

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const allConversations = getStoredConversations();
      // Filter by org_id and sort by created_at descending
      const filtered = allConversations
        .filter((conv) => conv.org_id === activeOrgId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setConversations(filtered);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch conversations';
      setError(errorMessage);
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId]);

  const createConversation = useCallback(async (title?: string): Promise<AgentThread | null> => {
    try {
      setError(null);

      const now = new Date().toISOString();
      const newThread: AgentThread = {
        id: generateUUID(),
        org_id: activeOrgId,
        created_by: MOCK_USER_ID,
        title: title || null,
        created_at: now,
        updated_at: now,
      };

      const allConversations = getStoredConversations();
      const updatedConversations = [newThread, ...allConversations];
      saveConversations(updatedConversations);

      setConversations((prev) => [newThread, ...prev]);
      return newThread;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create conversation';
      setError(errorMessage);
      console.error('Error creating conversation:', err);
      return null;
    }
  }, [activeOrgId]);

  const updateConversation = useCallback(async (
    threadId: string,
    updates: Partial<AgentThread>
  ): Promise<boolean> => {
    try {
      setError(null);

      const allConversations = getStoredConversations();
      const updatedConversations = allConversations.map((conv) => {
        if (conv.id === threadId) {
          return {
            ...conv,
            ...updates,
            updated_at: new Date().toISOString(),
          };
        }
        return conv;
      });

      const updated = updatedConversations.find((conv) => conv.id === threadId);
      if (!updated) {
        throw new Error('Conversation not found');
      }

      saveConversations(updatedConversations);
      setConversations((prev) =>
        prev.map((conv) => (conv.id === threadId ? updated : conv))
      );
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update conversation';
      setError(errorMessage);
      console.error('Error updating conversation:', err);
      return false;
    }
  }, []);

  const deleteConversation = useCallback(async (threadId: string): Promise<boolean> => {
    try {
      setError(null);

      const allConversations = getStoredConversations();
      const updatedConversations = allConversations.filter((conv) => conv.id !== threadId);
      saveConversations(updatedConversations);

      setConversations((prev) => prev.filter((conv) => conv.id !== threadId));
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete conversation';
      setError(errorMessage);
      console.error('Error deleting conversation:', err);
      return false;
    }
  }, []);

  const getConversation = useCallback((threadId: string): AgentThread | undefined => {
    return conversations.find((conv) => conv.id === threadId);
  }, [conversations]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return {
    conversations,
    loading,
    error,
    fetchConversations,
    createConversation,
    updateConversation,
    deleteConversation,
    getConversation,
  };
}
