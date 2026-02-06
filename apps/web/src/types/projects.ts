export type ArtifactType = 'canvas' | 'document' | 'dashboard' | 'data_table' | 'kanban';

// Project-level layout pane types
export type LayoutPaneType = 'artifact' | 'split';

export interface LayoutPane {
  id: string;
  type: LayoutPaneType;
  
  // For artifact panes
  artifactId?: string;
  
  // For split panes
  split?: 'horizontal' | 'vertical';
  splitRatio?: number; // 0.0 to 1.0, default 0.5
  children?: [LayoutPane, LayoutPane];
}

// Legacy - kept for canvas-level docking (if needed)
export interface LayoutConfig {
  position?: { x: number; y: number }; // For free-form positioning
  size?: { width: number; height: number }; // For free-form sizing
  visible?: boolean;
  docked?: boolean; // Indicates if artifact is docked in a layout region
  regionId?: string; // Reference to layout region ID (when docked)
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
  description?: string | null;
  org_id: string;
  created_by: string;
  created_at: string;
  updated_at?: string;
  artifacts: Artifact[];
  artifact_order?: string[]; // Ordered list of artifact IDs for navigation/display
  layout?: LayoutPane; // Root layout pane for project-level split-pane system
}

// Saved layout configuration for persisting multi-pane workspace arrangements
export interface SavedLayout {
  id: string;
  projectId: string;
  name: string;
  layout: LayoutPane;
  created_at: string;
  updated_at?: string;
}

// Selection state for navigation panel
// Tracks whether user is viewing a single artifact (fullscreen) or a saved layout (multi-pane)
export type SelectedItem = 
  | { type: 'artifact'; artifactId: string }
  | { type: 'layout'; layoutId: string };
