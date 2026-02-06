import { type LayoutRegion, generateLayoutRegionId } from "./liveblocks";
import { type SnapZone } from "@/hooks/useSnapDetection";

/**
 * Calculate pixel bounds for all regions in a layout tree
 */
export function calculateRegionBounds(
  canvasBounds: { width: number; height: number },
  layoutRegions: Map<string, LayoutRegion>
): Map<string, LayoutRegion> {
  const updatedRegions = new Map<string, LayoutRegion>();

  layoutRegions.forEach((region, id) => {
    if (region.children) {
      // This is a split region - calculate child bounds
      const [child1, child2] = region.children;
      const { x, y, width, height } = region.bounds;

      if (region.split === 'horizontal') {
        // Split horizontally (top/bottom)
        const child1Height = height / 2;
        const child2Height = height / 2;

        updatedRegions.set(child1.id, {
          ...child1,
          bounds: { x, y, width, height: child1Height },
        });

        updatedRegions.set(child2.id, {
          ...child2,
          bounds: { x, y: y + child1Height, width, height: child2Height },
        });
      } else if (region.split === 'vertical') {
        // Split vertically (left/right)
        const child1Width = width / 2;
        const child2Width = width / 2;

        updatedRegions.set(child1.id, {
          ...child1,
          bounds: { x, y, width: child1Width, height },
        });

        updatedRegions.set(child2.id, {
          ...child2,
          bounds: { x: x + child1Width, y, width: child2Width, height },
        });
      }
    } else {
      // Leaf region - keep as is
      updatedRegions.set(id, region);
    }
  });

  return updatedRegions;
}

/**
 * Create a new layout region from a snap zone
 */
export function createRegionFromSnapZone(
  snapZone: SnapZone,
  artifactId: string,
  canvasBounds: { width: number; height: number }
): LayoutRegion {
  const { previewBounds } = snapZone;

  return {
    id: generateLayoutRegionId(),
    bounds: {
      x: previewBounds.x,
      y: previewBounds.y,
      width: previewBounds.width,
      height: previewBounds.height,
    },
    artifactId,
  };
}

/**
 * Split an existing region to accommodate a new artifact
 */
export function splitRegion(
  existingRegion: LayoutRegion,
  snapZone: SnapZone,
  newArtifactId: string
): LayoutRegion {
  const splitDirection = snapZone.type.includes('left') || snapZone.type.includes('right') 
    ? 'vertical' 
    : 'horizontal';

  const newRegionId = generateLayoutRegionId();
  const existingRegionId = existingRegion.id;

  // Create new region for the new artifact
  const newRegion: LayoutRegion = {
    id: newRegionId,
    bounds: { ...existingRegion.bounds }, // Will be recalculated
    artifactId: newArtifactId,
  };

  // Determine order based on snap direction
  const isNewRegionFirst = 
    snapZone.type.includes('left') || snapZone.type.includes('top');

  // Create parent split region
  const splitRegion: LayoutRegion = {
    id: generateLayoutRegionId(),
    bounds: { ...existingRegion.bounds },
    artifactId: null,
    split: splitDirection,
    children: isNewRegionFirst 
      ? [newRegion, existingRegion]
      : [existingRegion, newRegion],
  };

  return splitRegion;
}

/**
 * Apply snap transformation to layout regions
 */
export function applySnapTransform(
  layoutRegions: Map<string, LayoutRegion>,
  snapZone: SnapZone,
  artifactId: string,
  canvasBounds: { width: number; height: number }
): Map<string, LayoutRegion> {
  const newRegions = new Map(layoutRegions);

  // Check if this is an edge snap (creating first docked region)
  if (snapZone.type.startsWith('edge-')) {
    const newRegion = createRegionFromSnapZone(snapZone, artifactId, canvasBounds);
    newRegions.set(newRegion.id, newRegion);
    return newRegions;
  }

  // This is a region snap (splitting existing region)
  if (snapZone.targetId) {
    const targetRegion = layoutRegions.get(snapZone.targetId);
    if (targetRegion) {
      const splitResult = splitRegion(targetRegion, snapZone, artifactId);
      
      // Remove old region and add split result
      newRegions.delete(snapZone.targetId);
      newRegions.set(splitResult.id, splitResult);
      
      // Add children
      if (splitResult.children) {
        splitResult.children.forEach(child => {
          newRegions.set(child.id, child);
        });
      }
    }
  }

  // Recalculate bounds for all regions
  return calculateRegionBounds(canvasBounds, newRegions);
}

/**
 * Convert a docked artifact back to free-form
 */
export function undockArtifact(
  layoutRegions: Map<string, LayoutRegion>,
  regionId: string,
  canvasBounds: { width: number; height: number }
): { 
  updatedRegions: Map<string, LayoutRegion>; 
  freeformPosition: { x: number; y: number } 
} {
  const region = layoutRegions.get(regionId);
  if (!region) {
    return { updatedRegions: layoutRegions, freeformPosition: { x: 0, y: 0 } };
  }

  // Calculate center position for free-form placement
  const freeformPosition = {
    x: region.bounds.x + region.bounds.width / 2,
    y: region.bounds.y + region.bounds.height / 2,
  };

  // Remove the region
  const updatedRegions = new Map(layoutRegions);
  updatedRegions.delete(regionId);

  // TODO: Handle parent region cleanup if this was part of a split
  // For now, just remove the region

  return { updatedRegions, freeformPosition };
}

/**
 * Find region containing an artifact
 */
export function findRegionByArtifactId(
  layoutRegions: Map<string, LayoutRegion>,
  artifactId: string
): LayoutRegion | null {
  for (const region of layoutRegions.values()) {
    if (region.artifactId === artifactId) {
      return region;
    }
  }
  return null;
}

/**
 * Check if canvas is in docked mode (has any docked regions)
 */
export function hasDockedRegions(layoutRegions: Map<string, LayoutRegion>): boolean {
  return layoutRegions.size > 0;
}
