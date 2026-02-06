"use client";

import { type Task, type TaskStatus } from "@/types/kanban";
import { useState } from "react";
import { MoreVertical, Trash2, Edit2, GripVertical } from "lucide-react";

interface TaskCardProps {
  task: Task;
  onDelete: () => void;
  onUpdate: (updates: Partial<Task>) => void;
  onStatusChange: (status: TaskStatus) => void;
}

export function TaskCard({ task, onDelete, onUpdate }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || "");

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleSaveEdit = () => {
    if (editTitle.trim()) {
      onUpdate({
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
      });
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditTitle(task.title);
    setEditDescription(task.description || "");
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="bg-white rounded-lg p-3 shadow-sm border border-indigo-300">
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="w-full text-sm font-medium text-gray-900 mb-2 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:border-indigo-500"
          placeholder="Task title"
          autoFocus
        />
        <textarea
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          className="w-full text-xs text-gray-600 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:border-indigo-500 resize-none"
          placeholder="Description (optional)"
          rows={2}
        />
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleSaveEdit}
            className="flex-1 px-2 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Save
          </button>
          <button
            onClick={handleCancelEdit}
            className="flex-1 px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-move"
      draggable
      onDragStart={handleDragStart}
    >
      {/* Task content */}
      <div className="flex items-start gap-2">
        <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 mb-1 break-words">{task.title}</h4>
          {task.description && (
            <p className="text-xs text-gray-600 line-clamp-2 break-words">{task.description}</p>
          )}
        </div>
        
        {/* Menu button */}
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="text-gray-400 hover:text-gray-600 flex-shrink-0"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Priority badge */}
      {task.priority && (
        <div className={`mt-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
          task.priority === 'high' ? 'bg-red-100 text-red-800' :
          task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {task.priority}
        </div>
      )}

      {/* Action menu */}
      {showMenu && (
        <div className="mt-2 flex gap-2 pt-2 border-t border-gray-100">
          <button
            onClick={() => {
              setIsEditing(true);
              setShowMenu(false);
            }}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700"
          >
            <Edit2 className="w-3 h-3" />
            Edit
          </button>
          <button
            onClick={() => {
              onDelete();
              setShowMenu(false);
            }}
            className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
          >
            <Trash2 className="w-3 h-3" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
