// Centralized type definitions for artifact data shapes
// Used by AI tools and artifact views to ensure consistent data structures

// =============================================================================
// Data Table Types
// =============================================================================

export interface DataTableColumn {
  key: string;
  label: string;
  type?: 'string' | 'number' | 'date' | 'status' | 'email';
  width?: number;
}

export interface DataTableRow {
  id: string;
  [key: string]: string | number;
}

export interface DataTableData {
  columns: DataTableColumn[];
  rows: DataTableRow[];
}

// =============================================================================
// Kanban Types (re-export from existing)
// =============================================================================

export type { Task, TaskStatus, KanbanColumn, KanbanData } from './kanban';

// =============================================================================
// Document Types (re-export from existing)
// =============================================================================

export type { DocumentData } from './documents';
