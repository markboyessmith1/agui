"use client";

import { motion, AnimatePresence } from "motion/react";
import { type SnapZone } from "@/hooks/useSnapDetection";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown } from "lucide-react";

interface DropZoneOverlayProps {
  snapZone: SnapZone | null;
  canvasBounds: DOMRect | null;
}

export function DropZoneOverlay({ snapZone, canvasBounds }: DropZoneOverlayProps) {
  if (!snapZone || !canvasBounds) return null;

  // Calculate position relative to canvas
  const previewStyle = {
    left: snapZone.previewBounds.x - canvasBounds.left,
    top: snapZone.previewBounds.y - canvasBounds.top,
    width: snapZone.previewBounds.width,
    height: snapZone.previewBounds.height,
  };

  // Determine icon based on snap type
  const getDirectionIcon = () => {
    const iconClass = "w-8 h-8";
    switch (snapZone.type) {
      case 'edge-left':
      case 'region-left':
      case 'artifact-left':
        return <ArrowLeft className={iconClass} />;
      case 'edge-right':
      case 'region-right':
      case 'artifact-right':
        return <ArrowRight className={iconClass} />;
      case 'edge-top':
      case 'region-top':
      case 'artifact-top':
        return <ArrowUp className={iconClass} />;
      case 'edge-bottom':
      case 'region-bottom':
      case 'artifact-bottom':
        return <ArrowDown className={iconClass} />;
      default:
        return null;
    }
  };

  // Get label text
  const getLabel = () => {
    const width = Math.round(snapZone.previewBounds.width);
    const height = Math.round(snapZone.previewBounds.height);
    return `${width} × ${height}`;
  };

  return (
    <AnimatePresence>
      <motion.div
        key={snapZone.id}
        className="absolute pointer-events-none"
        style={previewStyle}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {/* Drop zone preview */}
        <div className="w-full h-full rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-50/20 backdrop-blur-sm flex items-center justify-center">
          {/* Directional indicator and label */}
          <div className="flex flex-col items-center gap-2 text-indigo-600">
            {getDirectionIcon()}
            <div className="text-sm font-medium bg-white/90 px-3 py-1 rounded-full shadow-sm">
              {getLabel()}
            </div>
          </div>
        </div>

        {/* Corner indicators */}
        <div className="absolute top-2 left-2 w-3 h-3 border-l-2 border-t-2 border-indigo-500 rounded-tl" />
        <div className="absolute top-2 right-2 w-3 h-3 border-r-2 border-t-2 border-indigo-500 rounded-tr" />
        <div className="absolute bottom-2 left-2 w-3 h-3 border-l-2 border-b-2 border-indigo-500 rounded-bl" />
        <div className="absolute bottom-2 right-2 w-3 h-3 border-r-2 border-b-2 border-indigo-500 rounded-br" />
      </motion.div>
    </AnimatePresence>
  );
}
