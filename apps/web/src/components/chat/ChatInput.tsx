"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { springPresets } from "@/lib/motion-config";

interface ChatInputProps {
  onSubmit: (prompt: string) => void | Promise<void>;
  placeholder?: string;
  isLoading?: boolean;
}

export function ChatInput({ 
  onSubmit, 
  placeholder = "Mark, ready to make the next big thing?",
  isLoading = false 
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Auto-resize textarea based on content
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [value]);

  const handleSubmit = async () => {
    const trimmedValue = value.trim();
    if (!trimmedValue || isLoading) return;
    
    await onSubmit(trimmedValue);
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const isDisabled = !value.trim() || isLoading;

  return (
    <div className="flex items-center justify-center w-full px-4">
      <motion.div
        className="w-full max-w-[700px]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springPresets.smooth}
      >
        <div
          className={`rounded-[24px] bg-white shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.05),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.045),0_3.5px_6px_hsla(0,0%,0%,0.09)] border-none transition-shadow duration-200 ${
            isFocused ? "shadow-[inset_0_0_0.5px_1px_hsla(0,0%,100%,0.075),0_0_0_1px_hsla(0,0%,0%,0.08),0_0.3px_0.4px_hsla(0,0%,0%,0.02),0_0.9px_1.5px_hsla(0,0%,0%,0.065),0_3.5px_6px_hsla(0,0%,0%,0.12)]" : ""
          }`}
        >
          <div className="flex items-end gap-3 p-4">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={placeholder}
              disabled={isLoading}
              rows={1}
              className="flex-1 resize-none bg-transparent text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none disabled:opacity-50 min-h-[28px] max-h-[200px] leading-7"
              style={{ fieldSizing: "content" } as any}
            />
            <motion.button
              onClick={handleSubmit}
              disabled={isDisabled}
              className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                isDisabled
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-gray-900 text-white hover:bg-gray-800"
              }`}
              whileHover={isDisabled ? {} : { scale: 1.05 }}
              whileTap={isDisabled ? {} : { scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              aria-label="Send message"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
        <div className="mt-3 text-center">
          <p className="text-xs text-gray-400">
            Press <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-600">Enter</kbd> to send, {" "}
            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-600">Shift + Enter</kbd> for new line
          </p>
        </div>
      </motion.div>
    </div>
  );
}
