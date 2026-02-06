"use client";

import { useStorage, useMutation } from "@/lib/liveblocks";
import { type Task, type TaskStatus } from "@/types/kanban";
import { KanbanColumn } from "./KanbanColumn";
import { AddTaskDialog } from "./AddTaskDialog";
import { useState, useEffect, useRef } from "react";

interface KanbanBoardProps {
  embedded?: boolean;
  /** Initial tasks to seed into Liveblocks storage when the board is first created */
  initialTasks?: Partial<Task>[];
}

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export function KanbanBoard({ embedded = false, initialTasks }: KanbanBoardProps) {
  const [isAddingTask, setIsAddingTask] = useState(false);
  const hasSeededRef = useRef(false);
  
  // Read all tasks from Liveblocks Storage
  const tasks = useStorage((root) => {
    if (!root.tasks) return [];
    return Array.from(root.tasks.values());
  });

  // Seed initial tasks into Liveblocks storage (only once when storage is empty)
  const seedInitialTasks = useMutation(({ storage }, tasksToSeed: Partial<Task>[]) => {
    const tasksMap = storage.get("tasks");
    // Only seed if storage is empty
    if (tasksMap.size === 0) {
      tasksToSeed.forEach((task) => {
        const fullTask: Task = {
          id: task.id || crypto.randomUUID(),
          title: task.title || "Untitled Task",
          description: task.description,
          status: task.status || 'todo',
          assignee: task.assignee,
          priority: task.priority,
          createdAt: task.createdAt || new Date().toISOString(),
          updatedAt: task.updatedAt || new Date().toISOString(),
        };
        tasksMap.set(fullTask.id, fullTask);
      });
    }
  }, []);

  // Seed initial tasks on mount (only if provided and not already seeded)
  useEffect(() => {
    if (initialTasks && initialTasks.length > 0 && !hasSeededRef.current) {
      hasSeededRef.current = true;
      seedInitialTasks(initialTasks);
    }
  }, [initialTasks, seedInitialTasks]);

  // Create task mutation
  const addTask = useMutation(({ storage }, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newTask: Task = {
      ...taskData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    storage.get("tasks").set(newTask.id, newTask);
  }, []);

  // Update task status mutation (for drag-and-drop)
  const updateTaskStatus = useMutation(({ storage }, taskId: string, newStatus: TaskStatus) => {
    const task = storage.get("tasks").get(taskId);
    if (task) {
      storage.get("tasks").set(taskId, {
        ...task,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
    }
  }, []);

  // Delete task mutation
  const deleteTask = useMutation(({ storage }, taskId: string) => {
    storage.get("tasks").delete(taskId);
  }, []);

  // Update task mutation
  const updateTask = useMutation(({ storage }, taskId: string, updates: Partial<Task>) => {
    const task = storage.get("tasks").get(taskId);
    if (task) {
      storage.get("tasks").set(taskId, {
        ...task,
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    }
  }, []);

  return (
    <div className="h-full flex flex-col p-4 overflow-hidden">
      {/* Action bar */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-medium text-gray-500">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </h2>
        <button
          onClick={() => setIsAddingTask(true)}
          className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          + Add Task
        </button>
      </div>

      {/* Columns */}
      <div className="flex-1 flex gap-4 overflow-x-auto">
        {COLUMNS.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column.id);
          return (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={columnTasks}
              onUpdateTaskStatus={updateTaskStatus}
              onDeleteTask={deleteTask}
              onUpdateTask={updateTask}
            />
          );
        })}
      </div>

      {/* Add Task Dialog */}
      {isAddingTask && (
        <AddTaskDialog
          onClose={() => setIsAddingTask(false)}
          onAdd={(taskData) => {
            addTask(taskData);
            setIsAddingTask(false);
          }}
        />
      )}
    </div>
  );
}
