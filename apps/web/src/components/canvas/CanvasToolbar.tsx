"use client";

import { type WhiteboardActions } from "./Whiteboard";

interface CanvasToolbarProps {
  actions: WhiteboardActions;
}

export function CanvasToolbar({ actions }: CanvasToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={actions.insertRectangle}
        className="px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors"
        aria-label="Add Rectangle"
      >
        Add Rectangle
      </button>
      <button
        onClick={actions.deleteShape}
        disabled={!actions.selectedShape}
        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 rounded-md border border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Delete"
      >
        Delete
      </button>
      <button
        onClick={actions.undo}
        disabled={!actions.canUndo}
        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 rounded-md border border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Undo"
      >
        Undo
      </button>
      <button
        onClick={actions.redo}
        disabled={!actions.canRedo}
        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 rounded-md border border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Redo"
      >
        Redo
      </button>
    </div>
  );
}
