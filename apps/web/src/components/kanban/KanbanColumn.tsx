"use client";

import { type Task, type TaskStatus } from "@/types/kanban";
import { TaskCard } from "./TaskCard";
import { useState } from "react";

interface KanbanColumnProps {
  column: { id: TaskStatus; title: string };
  tasks: Task[];
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
  onUpdateTask: (taskId: string, updates: Partial<Task>) => void;
}

export function KanbanColumn({
  column,
  tasks,
  onUpdateTaskStatus,
  onDeleteTask,
  onUpdateTask,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      onUpdateTaskStatus(taskId, column.id);
    }
  };

  return (
    <div 
      className={`flex-1 min-w-[300px] rounded-lg p-3 flex flex-col transition-colors ${
        isDragOver ? 'bg-indigo-50 border-2 border-indigo-300' : 'bg-gray-50 border-2 border-transparent'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Column header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900">{column.title}</h3>
        <span className="text-xs text-gray-500 bg-white px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>

      {/* Task list */}
      <div className="flex-1 space-y-2 overflow-y-auto">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onDelete={() => onDeleteTask(task.id)}
            onUpdate={(updates) => onUpdateTask(task.id, updates)}
            onStatusChange={(status) => onUpdateTaskStatus(task.id, status)}
          />
        ))}
        {tasks.length === 0 && (
          <div className="text-center text-gray-400 text-sm py-8">
            No tasks yet
          </div>
        )}
      </div>
    </div>
  );
}
