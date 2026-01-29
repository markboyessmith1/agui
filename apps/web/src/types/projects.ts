export type ArtifactType = 'canvas' | 'document' | 'dashboard' | 'data_table';

export interface LayoutConfig {
  position?: { x: number; y: number };
  size?: { width: number; height: number };
  visible?: boolean;
  docked?: boolean;
}

export interface Artifact {
  id: string;
  projectId: string;
  type: ArtifactType;
  title: string;
  data: any; // Type-specific data
  layout?: LayoutConfig;
  created_at: string;
  updated_at?: string;
}

export interface Project {
  id: string;
  threadId: string; // Unique chat thread ID
  title: string | null;
  org_id: string;
  created_by: string;
  created_at: string;
  updated_at?: string;
  artifacts: Artifact[];
}
