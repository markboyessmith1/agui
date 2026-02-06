"use client";

import { useState } from "react";
import { type SavedLayout, type LayoutPane } from "@/types/projects";
import { InlineEditableText } from "@/components/ui/InlineEditableText";
import { motion, AnimatePresence } from "motion/react";
import { listContainerVariants, listItemVariants, fadeVariants } from "@/lib/motion-variants";
import { springPresets } from "@/lib/motion-config";
import { Layout, Trash2, Plus, Save } from "lucide-react";
import { getAllArtifactPanes } from "@/lib/projectLayoutTransforms";

interface SavedLayoutsListProps {
  savedLayouts: SavedLayout[];
  currentLayout: LayoutPane | null;
  isComplexLayout: boolean;
  selectedLayoutId?: string | null;
  onApplyLayout: (layoutId: string) => void;
  onSaveLayout: (name: string) => void;
  onRenameLayout: (layoutId: string, name: string) => void;
  onDeleteLayout: (layoutId: string) => void;
}

// Format date helper
function formatDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

// Get artifact count from layout
function getArtifactCount(layout: LayoutPane): number {
  return getAllArtifactPanes(layout).length;
}

export function SavedLayoutsList({
  savedLayouts,
  currentLayout,
  isComplexLayout,
  selectedLayoutId = null,
  onApplyLayout,
  onSaveLayout,
  onRenameLayout,
  onDeleteLayout,
}: SavedLayoutsListProps) {
  const [isNaming, setIsNaming] = useState(false);
  const [newLayoutName, setNewLayoutName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSaveClick = () => {
    setIsNaming(true);
    setNewLayoutName("");
  };

  const handleSaveConfirm = () => {
    if (newLayoutName.trim()) {
      onSaveLayout(newLayoutName.trim());
      setIsNaming(false);
      setNewLayoutName("");
    }
  };

  const handleSaveCancel = () => {
    setIsNaming(false);
    setNewLayoutName("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSaveConfirm();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleSaveCancel();
    }
  };

  const handleDeleteClick = (layoutId: string) => {
    setDeletingId(layoutId);
  };

  const handleDeleteConfirm = (layoutId: string) => {
    onDeleteLayout(layoutId);
    setDeletingId(null);
  };

  const handleDeleteCancel = () => {
    setDeletingId(null);
  };

  return (
    <div className="mt-6">
      {/* Header */}
      <div className="flex items-center justify-between px-3 mb-2">
        <div className="flex items-center gap-2">
          <Layout className="w-4 h-4 text-gray-400" />
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Saved Layouts
          </span>
          {savedLayouts.length > 0 && (
            <span className="text-xs text-gray-400">({savedLayouts.length})</span>
          )}
        </div>
      </div>

      {/* Save Current Layout Button */}
      <AnimatePresence mode="wait">
        {isComplexLayout && !isNaming && (
          <motion.button
            key="save-button"
            onClick={handleSaveClick}
            className="w-full flex items-center gap-2 px-3 py-2.5 mb-2 rounded-lg border border-dashed border-gray-300 text-gray-600 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
            variants={fadeVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <Save className="w-4 h-4" />
            <span className="text-sm font-medium">Save Current Layout</span>
          </motion.button>
        )}

        {isNaming && (
          <motion.div
            key="naming-input"
            className="px-3 py-2 mb-2"
            variants={fadeVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <input
              type="text"
              value={newLayoutName}
              onChange={(e) => setNewLayoutName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Layout name..."
              autoFocus
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleSaveConfirm}
                disabled={!newLayoutName.trim()}
                className="flex-1 px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save
              </button>
              <button
                onClick={handleSaveCancel}
                className="flex-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Layouts List */}
      <AnimatePresence mode="wait">
        {savedLayouts.length === 0 ? (
          <motion.div
            key="empty"
            className="px-3 py-6 text-center"
            variants={fadeVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <Layout className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">
              {isComplexLayout
                ? "Save your current layout to access it later"
                : "Create a multi-pane layout by dragging artifacts"}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="layouts-list"
            className="space-y-1"
            variants={listContainerVariants}
            initial="hidden"
            animate="visible"
          >
            {savedLayouts.map((savedLayout) => {
              const isSelected = selectedLayoutId === savedLayout.id;
              const canDelete = !isSelected; // Can't delete currently selected layout
              
              return (
                <motion.div
                  key={savedLayout.id}
                  className="group relative"
                  variants={listItemVariants}
                >
                  {deletingId === savedLayout.id ? (
                    // Delete confirmation
                    <motion.div
                      className="px-3 py-2 rounded-lg bg-red-50 border border-red-200"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={springPresets.snappy}
                    >
                      <p className="text-sm text-red-700 mb-2">Delete "{savedLayout.name}"?</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDeleteConfirm(savedLayout.id)}
                          className="flex-1 px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                        >
                          Delete
                        </button>
                        <button
                          onClick={handleDeleteCancel}
                          className="flex-1 px-2 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    // Layout item
                    <div
                      onClick={() => onApplyLayout(savedLayout.id)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                        isSelected 
                          ? 'bg-indigo-50 ring-1 ring-indigo-200' 
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className={`p-2 rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-indigo-100 text-indigo-600'
                          : 'bg-gray-100 text-gray-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                      }`}>
                        <Layout className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div 
                          className="font-medium text-sm truncate"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <InlineEditableText
                            value={savedLayout.name}
                            onSave={(newName) => onRenameLayout(savedLayout.id, newName)}
                            placeholder="Untitled Layout"
                            className={`text-sm font-medium ${isSelected ? 'text-indigo-700' : 'text-gray-900'}`}
                            inputClassName="text-sm font-medium text-gray-900"
                            displayClassName={`text-sm font-medium ${isSelected ? 'text-indigo-700' : 'text-gray-900'}`}
                          />
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {getArtifactCount(savedLayout.layout)} artifacts · {formatDate(savedLayout.created_at)}
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteClick(savedLayout.id);
                          }}
                          className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                          aria-label="Delete layout"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
