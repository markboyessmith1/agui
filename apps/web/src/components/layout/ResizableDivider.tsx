"use client";

import { useCallback, useState } from "react";

interface ResizableDividerProps {
  direction: 'horizontal' | 'vertical';
  onResize: (delta: number) => void;
}

export function ResizableDivider({ direction, onResize }: ResizableDividerProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);

    const startPos = direction === 'horizontal' ? e.clientY : e.clientX;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const currentPos = direction === 'horizontal' ? moveEvent.clientY : moveEvent.clientX;
      const delta = currentPos - startPos;
      onResize(delta);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [direction, onResize]);

  return (
    <div
      className={`
        ${direction === 'horizontal' ? 'h-1 w-full cursor-row-resize' : 'w-1 h-full cursor-col-resize'}
        ${isDragging ? 'bg-indigo-500' : 'bg-transparent hover:bg-indigo-400'}
        transition-colors flex-shrink-0
      `}
      onMouseDown={handleMouseDown}
    />
  );
}
