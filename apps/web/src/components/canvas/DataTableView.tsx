"use client";

import { memo, useState, useCallback, useEffect } from "react";
import { type Artifact } from "@/types/projects";
import { type DataTableColumn, type DataTableRow } from "@/types/artifact-data";
import { useArtifacts } from "@/hooks/useArtifacts";
import { useParams } from "next/navigation";

interface DataTableViewProps {
  artifact: Artifact;
  /** When true, renders in a compact mode suitable for canvas embedding */
  embedded?: boolean;
}

// Internal column type with optional width
interface TableColumn extends DataTableColumn {
  width?: number;
}

function DataTableViewInner({ artifact, embedded = false }: DataTableViewProps) {
  const params = useParams();
  const projectId = params?.projectId as string;
  const { updateArtifact } = useArtifacts(projectId);

  // Initialize columns from artifact.data, or use empty array
  const [columns, setColumns] = useState<TableColumn[]>(() => {
    const savedColumns = artifact.data?.columns;
    return Array.isArray(savedColumns) && savedColumns.length > 0 
      ? savedColumns 
      : [];
  });

  // Initialize rows from artifact.data, or use empty array
  const [rows, setRows] = useState<DataTableRow[]>(() => {
    const savedRows = artifact.data?.rows;
    return Array.isArray(savedRows) && savedRows.length > 0 
      ? savedRows 
      : [];
  });

  // Sync with artifact.data when it changes externally
  useEffect(() => {
    const savedColumns = artifact.data?.columns;
    const savedRows = artifact.data?.rows;
    
    if (Array.isArray(savedColumns) && savedColumns.length > 0) {
      setColumns(savedColumns);
    }
    if (Array.isArray(savedRows) && savedRows.length > 0) {
      setRows(savedRows);
    }
  }, [artifact.data]);

  const [editingCell, setEditingCell] = useState<{ rowId: string; columnKey: string } | null>(null);
  const [editValue, setEditValue] = useState("");

  const handleCellClick = useCallback((rowId: string, columnKey: string, value: string | number) => {
    setEditingCell({ rowId, columnKey });
    setEditValue(String(value));
  }, []);

  const handleCellBlur = useCallback(() => {
    if (editingCell) {
      setRows(prev => {
        const newRows = prev.map(row => 
          row.id === editingCell.rowId 
            ? { ...row, [editingCell.columnKey]: editValue }
            : row
        );
        // Persist to artifact
        if (projectId) {
          updateArtifact(artifact.id, { data: { ...artifact.data, rows: newRows } });
        }
        return newRows;
      });
      setEditingCell(null);
    }
  }, [editingCell, editValue, projectId, artifact.id, artifact.data, updateArtifact]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCellBlur();
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  }, [handleCellBlur]);

  // Check if a column should render as a status badge
  const isStatusColumn = (column: TableColumn) => {
    return column.type === 'status' || column.key === 'status';
  };

  const getStatusColor = (status: string) => {
    const statusLower = String(status).toLowerCase();
    // Active/Done/Complete states
    if (['active', 'done', 'complete', 'completed', 'success', 'approved'].includes(statusLower)) {
      return "bg-green-100 text-green-700";
    }
    // Inactive/Cancelled states
    if (['inactive', 'cancelled', 'canceled', 'rejected', 'failed'].includes(statusLower)) {
      return "bg-gray-100 text-gray-700";
    }
    // Pending/In Progress states
    if (['pending', 'in_progress', 'in progress', 'review', 'waiting'].includes(statusLower)) {
      return "bg-yellow-100 text-yellow-700";
    }
    // Todo states
    if (['todo', 'to do', 'new', 'open'].includes(statusLower)) {
      return "bg-blue-100 text-blue-700";
    }
    return "bg-gray-100 text-gray-700";
  };

  // Embedded mode: compact layout for canvas
  const displayColumns = embedded ? columns.slice(0, 3) : columns;
  const displayRows = embedded ? rows.slice(0, 5) : rows;

  // Empty state when no columns defined
  if (columns.length === 0) {
    return (
      <div className="h-full flex flex-col bg-white overflow-hidden border">
        <div className="flex-1 flex items-center justify-center text-gray-400">
          <div className="text-center p-6">
            <svg className="mx-auto h-12 w-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <p className="text-sm font-medium">No data yet</p>
            <p className="text-xs mt-1">Ask AI to populate this table with data</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden">
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-gray-50 z-10">
            <tr>
              {displayColumns.map((column) => (
                <th
                  key={column.key}
                  className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200"
                  style={{ minWidth: embedded ? 80 : column.width }}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {displayRows.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                {displayColumns.map((column) => {
                  const isEditing = editingCell?.rowId === row.id && editingCell?.columnKey === column.key;
                  const value = row[column.key];
                  
                  return (
                    <td
                      key={column.key}
                      className="px-3 py-2 text-sm text-gray-900 cursor-pointer"
                      onClick={() => handleCellClick(row.id, column.key, value)}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={handleCellBlur}
                          onKeyDown={handleKeyDown}
                          className="w-full px-1 py-0.5 border border-blue-500 rounded outline-none text-sm"
                          autoFocus
                        />
                      ) : isStatusColumn(column) ? (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(String(value))}`}>
                          {value}
                        </span>
                      ) : (
                        <span className="truncate block">{value}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Footer with row count */}
      <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 text-xs text-gray-500">
        {rows.length} rows {embedded && rows.length > displayRows.length && `(showing ${displayRows.length})`}
      </div>
    </div>
  );
}

export const DataTableView = memo(DataTableViewInner);
