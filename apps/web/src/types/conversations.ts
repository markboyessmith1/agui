/**
 * @deprecated This type is deprecated. Use Project from '@/types/projects' instead.
 * This file is kept for migration purposes only.
 * 
 * The old AgentThread structure has been migrated to Project structure:
 * - AgentThread.id → Project.threadId
 * - Project now contains both threadId and artifacts array
 */
export interface AgentThread {
  id: string;
  org_id: string;
  created_by: string;
  title: string | null;
  created_at: string;
  updated_at?: string;
}
