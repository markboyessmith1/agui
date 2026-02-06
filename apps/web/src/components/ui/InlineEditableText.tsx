"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { springPresets } from "@/lib/motion-config";

interface InlineEditableTextProps {
  value: string;
  onSave: (newValue: string) => void;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
  inputClassName?: string;
  displayClassName?: string;
}

export function InlineEditableText({
  value,
  onSave,
  placeholder = "Click to edit",
  multiline = false,
  className = "",
  inputClassName = "",
  displayClassName = "",
}: InlineEditableTextProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      // Move cursor to end
      if (inputRef.current instanceof HTMLTextAreaElement) {
        inputRef.current.setSelectionRange(editValue.length, editValue.length);
      } else {
        inputRef.current.setSelectionRange(editValue.length, editValue.length);
      }
    }
  }, [isEditing, editValue.length]);

  const handleSave = () => {
    const trimmedValue = editValue.trim();
    if (trimmedValue !== value) {
      onSave(trimmedValue);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(value);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !multiline) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Enter" && multiline && e.metaKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  };

  return (
    <AnimatePresence mode="wait">
      {isEditing ? (
        multiline ? (
          <motion.textarea
            key="textarea"
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className={`w-full resize-none bg-transparent border-none outline-none focus:ring-2 focus:ring-indigo-500 rounded px-1 -mx-1 ${inputClassName}`}
            rows={3}
            placeholder={placeholder}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={springPresets.snappy}
          />
        ) : (
          <motion.input
            key="input"
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className={`w-full bg-transparent border-none outline-none focus:ring-2 focus:ring-indigo-500 rounded px-1 -mx-1 ${inputClassName}`}
            placeholder={placeholder}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={springPresets.snappy}
          />
        )
      ) : (
        <motion.div
          key="display"
          onClick={() => setIsEditing(true)}
          className={`cursor-text hover:bg-gray-50 rounded px-1 -mx-1 ${className} ${displayClassName}`}
          whileHover={{ backgroundColor: "rgba(249, 250, 251, 1)" }}
          transition={springPresets.snappy}
        >
          {value || <span className="text-gray-400">{placeholder}</span>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
