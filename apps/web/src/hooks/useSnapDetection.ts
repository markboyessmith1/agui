"use client";

import { useMemo } from "react";
import { type Shape, type LayoutRegion, isArtifactShape } from "@/lib/liveblocks";

export interface SnapZone {
  id: string;
  type: 'edge-left' | 'edge-right' | 'edge-top' | 'edge-bottom' | 'artifact-left' | 'artifact-right' | 'artifact-top' | 'artifact-bottom' | 'region-left' | 'region-right' | 'region-top' | 'region-bottom';
  bounds: DOMRect; // Activation area (threshold zone)
  previewBounds: DOMRect; // Visual preview of resulting layout
  targetId?: string; // For artifact/region-relative snaps
}

const SNAP_THRESHOLD = 48; // Distance in pixels to activate snap zone
const EDGE_PREVIEW_RATIO = 0.5; // How much of the canvas the preview takes (50%)

interface UseSnapDetectionProps {
  canvasBounds: DOMRect | null;
  dragPosition: { x: number; y: number } | null;
  existingShapes: Shape[];
  layoutRegions: Map<string, LayoutRegion>;
  isDragging: boolean;
}

export function useSnapDetection({
  canvasBounds,
  dragPosition,
  existingShapes,
  layoutRegions,
  isDragging,
}: UseSnapDetectionProps): SnapZone | null {
  return useMemo(() => {
    if (!isDragging || !canvasBounds || !dragPosition) {
      return null;
    }

    const zones: SnapZone[] = [];

    // Calculate edge snap zones
    const { left, top, right, bottom, width, height } = canvasBounds;

    // Left edge
    if (dragPosition.x - left < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-edge-left',
        type: 'edge-left',
        bounds: new DOMRect(left, top, SNAP_THRESHOLD, height),
        previewBounds: new DOMRect(left, top, width * EDGE_PREVIEW_RATIO, height),
      });
    }

    // Right edge
    if (right - dragPosition.x < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-edge-right',
        type: 'edge-right',
        bounds: new DOMRect(right - SNAP_THRESHOLD, top, SNAP_THRESHOLD, height),
        previewBounds: new DOMRect(left + width * EDGE_PREVIEW_RATIO, top, width * EDGE_PREVIEW_RATIO, height),
      });
    }

    // Top edge
    if (dragPosition.y - top < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-edge-top',
        type: 'edge-top',
        bounds: new DOMRect(left, top, width, SNAP_THRESHOLD),
        previewBounds: new DOMRect(left, top, width, height * EDGE_PREVIEW_RATIO),
      });
    }

    // Bottom edge
    if (bottom - dragPosition.y < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-edge-bottom',
        type: 'edge-bottom',
        bounds: new DOMRect(left, bottom - SNAP_THRESHOLD, width, SNAP_THRESHOLD),
        previewBounds: new DOMRect(left, top + height * EDGE_PREVIEW_RATIO, width, height * EDGE_PREVIEW_RATIO),
      });
    }

    // Calculate snap zones for existing docked regions
    layoutRegions.forEach((region, regionId) => {
      if (!region.artifactId) return; // Skip empty regions

      const regionBounds = region.bounds;
      const regionLeft = left + regionBounds.x;
      const regionTop = top + regionBounds.y;
      const regionRight = regionLeft + regionBounds.width;
      const regionBottom = regionTop + regionBounds.height;

      // Left edge of region
      if (Math.abs(dragPosition.x - regionLeft) < SNAP_THRESHOLD &&
          dragPosition.y >= regionTop - SNAP_THRESHOLD &&
          dragPosition.y <= regionBottom + SNAP_THRESHOLD) {
        zones.push({
          id: `snap-region-${regionId}-left`,
          type: 'region-left',
          bounds: new DOMRect(regionLeft - SNAP_THRESHOLD, regionTop, SNAP_THRESHOLD, regionBounds.height),
          previewBounds: new DOMRect(regionLeft - regionBounds.width * 0.5, regionTop, regionBounds.width * 0.5, regionBounds.height),
          targetId: regionId,
        });
      }

      // Right edge of region
      if (Math.abs(dragPosition.x - regionRight) < SNAP_THRESHOLD &&
          dragPosition.y >= regionTop - SNAP_THRESHOLD &&
          dragPosition.y <= regionBottom + SNAP_THRESHOLD) {
        zones.push({
          id: `snap-region-${regionId}-right`,
          type: 'region-right',
          bounds: new DOMRect(regionRight, regionTop, SNAP_THRESHOLD, regionBounds.height),
          previewBounds: new DOMRect(regionRight, regionTop, regionBounds.width * 0.5, regionBounds.height),
          targetId: regionId,
        });
      }

      // Top edge of region
      if (Math.abs(dragPosition.y - regionTop) < SNAP_THRESHOLD &&
          dragPosition.x >= regionLeft - SNAP_THRESHOLD &&
          dragPosition.x <= regionRight + SNAP_THRESHOLD) {
        zones.push({
          id: `snap-region-${regionId}-top`,
          type: 'region-top',
          bounds: new DOMRect(regionLeft, regionTop - SNAP_THRESHOLD, regionBounds.width, SNAP_THRESHOLD),
          previewBounds: new DOMRect(regionLeft, regionTop - regionBounds.height * 0.5, regionBounds.width, regionBounds.height * 0.5),
          targetId: regionId,
        });
      }

      // Bottom edge of region
      if (Math.abs(dragPosition.y - regionBottom) < SNAP_THRESHOLD &&
          dragPosition.x >= regionLeft - SNAP_THRESHOLD &&
          dragPosition.x <= regionRight + SNAP_THRESHOLD) {
        zones.push({
          id: `snap-region-${regionId}-bottom`,
          type: 'region-bottom',
          bounds: new DOMRect(regionLeft, regionBottom, regionBounds.width, SNAP_THRESHOLD),
          previewBounds: new DOMRect(regionLeft, regionBottom, regionBounds.width, regionBounds.height * 0.5),
          targetId: regionId,
        });
      }
    });

    // Priority: canvas edges > region edges
    // Return the first matching zone (edges are added first)
    return zones.length > 0 ? zones[0] : null;
  }, [canvasBounds, dragPosition, existingShapes, layoutRegions, isDragging]);
}

// Helper function to apply magnetic effect when in snap zone
export function applyMagneticEffect(
  currentPos: { x: number; y: number },
  targetZone: SnapZone,
  magnetStrength: number = 0.2
): { x: number; y: number } {
  const zoneCenterX = targetZone.previewBounds.x + targetZone.previewBounds.width / 2;
  const zoneCenterY = targetZone.previewBounds.y + targetZone.previewBounds.height / 2;
  
  // Pull toward zone center
  return {
    x: currentPos.x + (zoneCenterX - currentPos.x) * magnetStrength,
    y: currentPos.y + (zoneCenterY - currentPos.y) * magnetStrength,
  };
}
