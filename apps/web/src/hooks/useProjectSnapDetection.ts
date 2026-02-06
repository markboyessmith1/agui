"use client";

import { useMemo } from "react";
import { type LayoutPane } from "@/types/projects";
import { calculatePaneBounds, getAllArtifactPanes } from "@/lib/projectLayoutTransforms";

export interface ProjectSnapZone {
  id: string;
  type: 'viewport-left' | 'viewport-right' | 'viewport-top' | 'viewport-bottom' | 'pane-left' | 'pane-right' | 'pane-top' | 'pane-bottom';
  bounds: DOMRect; // Activation threshold area
  previewBounds: DOMRect; // Visual preview of resulting layout
  targetPaneId?: string; // For pane-relative snaps
}

const SNAP_THRESHOLD = 48; // Distance in pixels to activate snap zone
const EDGE_PREVIEW_RATIO = 0.5; // How much of the viewport the preview takes (50%)

interface UseProjectSnapDetectionProps {
  containerBounds: { width: number; height: number; top: number; left: number; right: number; bottom: number } | DOMRect | null;
  dragPosition: { x: number; y: number } | null;
  layoutPane: LayoutPane | null;
  isDragging: boolean;
}

export function useProjectSnapDetection({
  containerBounds,
  dragPosition,
  layoutPane,
  isDragging,
}: UseProjectSnapDetectionProps): ProjectSnapZone | null {
  return useMemo(() => {
    if (!isDragging || !containerBounds || !dragPosition) {
      return null;
    }

    const zones: ProjectSnapZone[] = [];
    const { left, top, right, bottom, width, height } = containerBounds;

    // Calculate viewport edge snap zones
    // Left edge
    if (dragPosition.x - left < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-viewport-left',
        type: 'viewport-left',
        bounds: new DOMRect(left, top, SNAP_THRESHOLD, height),
        previewBounds: new DOMRect(left, top, width * EDGE_PREVIEW_RATIO, height),
      });
    }

    // Right edge
    if (right - dragPosition.x < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-viewport-right',
        type: 'viewport-right',
        bounds: new DOMRect(right - SNAP_THRESHOLD, top, SNAP_THRESHOLD, height),
        previewBounds: new DOMRect(left + width * EDGE_PREVIEW_RATIO, top, width * EDGE_PREVIEW_RATIO, height),
      });
    }

    // Top edge
    if (dragPosition.y - top < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-viewport-top',
        type: 'viewport-top',
        bounds: new DOMRect(left, top, width, SNAP_THRESHOLD),
        previewBounds: new DOMRect(left, top, width, height * EDGE_PREVIEW_RATIO),
      });
    }

    // Bottom edge
    if (bottom - dragPosition.y < SNAP_THRESHOLD) {
      zones.push({
        id: 'snap-viewport-bottom',
        type: 'viewport-bottom',
        bounds: new DOMRect(left, bottom - SNAP_THRESHOLD, width, SNAP_THRESHOLD),
        previewBounds: new DOMRect(left, top + height * EDGE_PREVIEW_RATIO, width, height * EDGE_PREVIEW_RATIO),
      });
    }

    // Calculate pane edge snap zones (if layout exists)
    if (layoutPane) {
      const paneBounds = calculatePaneBounds(layoutPane, {
        x: left,
        y: top,
        width,
        height,
      });

      const artifactPanes = getAllArtifactPanes(layoutPane);

      artifactPanes.forEach((pane) => {
        const bounds = paneBounds.get(pane.id);
        if (!bounds) return;

        const paneLeft = bounds.left;
        const paneTop = bounds.top;
        const paneRight = bounds.right;
        const paneBottom = bounds.bottom;
        const paneWidth = bounds.width;
        const paneHeight = bounds.height;

        // Left edge of pane (snap zone is INSIDE the pane on the left side)
        if (dragPosition.x >= paneLeft && dragPosition.x <= paneLeft + SNAP_THRESHOLD &&
            dragPosition.y >= paneTop &&
            dragPosition.y <= paneBottom) {
          zones.push({
            id: `snap-pane-${pane.id}-left`,
            type: 'pane-left',
            bounds: new DOMRect(paneLeft, paneTop, SNAP_THRESHOLD, paneHeight),
            previewBounds: new DOMRect(paneLeft, paneTop, paneWidth * 0.5, paneHeight),
            targetPaneId: pane.id,
          });
        }

        // Right edge of pane (snap zone is INSIDE the pane on the right side)
        if (dragPosition.x >= paneRight - SNAP_THRESHOLD && dragPosition.x <= paneRight &&
            dragPosition.y >= paneTop &&
            dragPosition.y <= paneBottom) {
          zones.push({
            id: `snap-pane-${pane.id}-right`,
            type: 'pane-right',
            bounds: new DOMRect(paneRight - SNAP_THRESHOLD, paneTop, SNAP_THRESHOLD, paneHeight),
            previewBounds: new DOMRect(paneLeft + paneWidth * 0.5, paneTop, paneWidth * 0.5, paneHeight),
            targetPaneId: pane.id,
          });
        }

        // Top edge of pane (snap zone is INSIDE the pane on the top side)
        if (dragPosition.y >= paneTop && dragPosition.y <= paneTop + SNAP_THRESHOLD &&
            dragPosition.x >= paneLeft &&
            dragPosition.x <= paneRight) {
          zones.push({
            id: `snap-pane-${pane.id}-top`,
            type: 'pane-top',
            bounds: new DOMRect(paneLeft, paneTop, paneWidth, SNAP_THRESHOLD),
            previewBounds: new DOMRect(paneLeft, paneTop, paneWidth, paneHeight * 0.5),
            targetPaneId: pane.id,
          });
        }

        // Bottom edge of pane (snap zone is INSIDE the pane on the bottom side)
        if (dragPosition.y >= paneBottom - SNAP_THRESHOLD && dragPosition.y <= paneBottom &&
            dragPosition.x >= paneLeft &&
            dragPosition.x <= paneRight) {
          zones.push({
            id: `snap-pane-${pane.id}-bottom`,
            type: 'pane-bottom',
            bounds: new DOMRect(paneLeft, paneBottom - SNAP_THRESHOLD, paneWidth, SNAP_THRESHOLD),
            previewBounds: new DOMRect(paneLeft, paneTop + paneHeight * 0.5, paneWidth, paneHeight * 0.5),
            targetPaneId: pane.id,
          });
        }
      });
    }

    // Priority: viewport edges > pane edges
    // Return the first matching zone (viewport zones are added first)
    return zones.length > 0 ? zones[0] : null;
  }, [containerBounds, dragPosition, layoutPane, isDragging]);
}

/**
 * Convert snap zone type to split direction
 */
export function snapZoneToDirection(
  zoneType: ProjectSnapZone['type']
): 'left' | 'right' | 'top' | 'bottom' {
  if (zoneType.includes('left')) return 'left';
  if (zoneType.includes('right')) return 'right';
  if (zoneType.includes('top')) return 'top';
  return 'bottom';
}
