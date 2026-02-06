import { type LayoutPane, type Artifact, type ArtifactType } from "@/types/projects";

/**
 * Generate a unique ID for a layout pane
 */
export function generatePaneId(): string {
  return `pane-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create initial single-pane layout for a project
 */
export function createInitialLayout(artifactId: string): LayoutPane {
  return {
    id: generatePaneId(),
    type: 'artifact',
    artifactId,
  };
}

/**
 * Create a fullscreen layout for a single artifact
 * Alias for createInitialLayout for semantic clarity
 */
export function createFullscreenLayout(artifactId: string): LayoutPane {
  return createInitialLayout(artifactId);
}

/**
 * Check if a layout is complex (multi-pane) and thus saveable
 * A complex layout has at least one split, meaning multiple artifacts are displayed
 */
export function isComplexLayout(layout: LayoutPane | null): boolean {
  return layout?.type === 'split';
}

/**
 * Split a pane to accommodate a new artifact
 * @param rootPane - The root pane of the layout tree
 * @param targetPaneId - The pane to split (or null for viewport-level split)
 * @param direction - Direction of the split
 * @param newArtifactId - ID of the artifact to add
 * @returns New layout tree with the split applied
 */
export function splitPane(
  rootPane: LayoutPane,
  targetPaneId: string | null,
  direction: 'left' | 'right' | 'top' | 'bottom',
  newArtifactId: string
): LayoutPane {
  // If no target pane, split at root level
  if (targetPaneId === null) {
    return splitPaneAtRoot(rootPane, direction, newArtifactId);
  }

  // Find and split the target pane
  return splitPaneRecursive(rootPane, targetPaneId, direction, newArtifactId);
}

/**
 * Split at the root level (viewport split)
 */
function splitPaneAtRoot(
  existingPane: LayoutPane,
  direction: 'left' | 'right' | 'top' | 'bottom',
  newArtifactId: string
): LayoutPane {
  const newPane: LayoutPane = {
    id: generatePaneId(),
    type: 'artifact',
    artifactId: newArtifactId,
  };

  const isHorizontal = direction === 'top' || direction === 'bottom';
  const isNewPaneFirst = direction === 'left' || direction === 'top';

  return {
    id: generatePaneId(),
    type: 'split',
    split: isHorizontal ? 'horizontal' : 'vertical',
    splitRatio: 0.5,
    children: isNewPaneFirst ? [newPane, existingPane] : [existingPane, newPane],
  };
}

/**
 * Recursively find and split a pane
 */
function splitPaneRecursive(
  pane: LayoutPane,
  targetPaneId: string,
  direction: 'left' | 'right' | 'top' | 'bottom',
  newArtifactId: string
): LayoutPane {
  // Found the target pane
  if (pane.id === targetPaneId) {
    return splitPaneAtRoot(pane, direction, newArtifactId);
  }

  // If this is a split pane, recurse into children
  if (pane.type === 'split' && pane.children) {
    const [child1, child2] = pane.children;
    
    // Check if target is in first child
    if (findPane(child1, targetPaneId)) {
      return {
        ...pane,
        children: [
          splitPaneRecursive(child1, targetPaneId, direction, newArtifactId),
          child2,
        ],
      };
    }
    
    // Check if target is in second child
    if (findPane(child2, targetPaneId)) {
      return {
        ...pane,
        children: [
          child1,
          splitPaneRecursive(child2, targetPaneId, direction, newArtifactId),
        ],
      };
    }
  }

  // Target not found in this branch, return unchanged
  return pane;
}

/**
 * Remove a pane from the layout tree
 * @param rootPane - The root pane of the layout tree
 * @param paneId - ID of the pane to remove
 * @returns New layout tree with the pane removed, or null if last pane
 */
export function removePane(
  rootPane: LayoutPane,
  paneId: string
): LayoutPane | null {
  // If removing the root pane and it's an artifact, return null (no panes left)
  if (rootPane.id === paneId && rootPane.type === 'artifact') {
    return null;
  }

  // If root is a split pane, check if we're removing one of its children
  if (rootPane.type === 'split' && rootPane.children) {
    const [child1, child2] = rootPane.children;

    // If removing first child, return second child as new root
    if (child1.id === paneId) {
      return child2;
    }

    // If removing second child, return first child as new root
    if (child2.id === paneId) {
      return child1;
    }

    // Recursively remove from children
    const newChild1 = findPane(child1, paneId) ? removePane(child1, paneId) : child1;
    const newChild2 = findPane(child2, paneId) ? removePane(child2, paneId) : child2;

    // If one child was removed (became null), return the other
    if (!newChild1) return newChild2;
    if (!newChild2) return newChild1;

    // Both children still exist, return updated split
    return {
      ...rootPane,
      children: [newChild1, newChild2],
    };
  }

  return rootPane;
}

/**
 * Find a pane by ID in the layout tree
 * @param rootPane - The root pane to search from
 * @param paneId - ID of the pane to find
 * @returns The pane if found, null otherwise
 */
export function findPane(
  rootPane: LayoutPane,
  paneId: string
): LayoutPane | null {
  if (rootPane.id === paneId) {
    return rootPane;
  }

  if (rootPane.type === 'split' && rootPane.children) {
    const foundInChild1 = findPane(rootPane.children[0], paneId);
    if (foundInChild1) return foundInChild1;

    const foundInChild2 = findPane(rootPane.children[1], paneId);
    if (foundInChild2) return foundInChild2;
  }

  return null;
}

/**
 * Calculate pixel bounds for all panes in the layout tree
 * @param rootPane - The root pane of the layout tree
 * @param containerBounds - The bounds of the container
 * @returns Map of pane IDs to their pixel bounds
 */
export function calculatePaneBounds(
  rootPane: LayoutPane,
  containerBounds: { x: number; y: number; width: number; height: number }
): Map<string, DOMRect> {
  const boundsMap = new Map<string, DOMRect>();
  
  function calculateRecursive(pane: LayoutPane, bounds: typeof containerBounds) {
    if (pane.type === 'artifact') {
      // Leaf pane - store its bounds
      boundsMap.set(
        pane.id,
        new DOMRect(bounds.x, bounds.y, bounds.width, bounds.height)
      );
    } else if (pane.type === 'split' && pane.children) {
      // Split pane - calculate child bounds
      const [child1, child2] = pane.children;
      const ratio = pane.splitRatio || 0.5;

      if (pane.split === 'horizontal') {
        // Horizontal split (top/bottom)
        const splitY = bounds.y + bounds.height * ratio;
        
        calculateRecursive(child1, {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height * ratio,
        });
        
        calculateRecursive(child2, {
          x: bounds.x,
          y: splitY,
          width: bounds.width,
          height: bounds.height * (1 - ratio),
        });
      } else {
        // Vertical split (left/right)
        const splitX = bounds.x + bounds.width * ratio;
        
        calculateRecursive(child1, {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width * ratio,
          height: bounds.height,
        });
        
        calculateRecursive(child2, {
          x: splitX,
          y: bounds.y,
          width: bounds.width * (1 - ratio),
          height: bounds.height,
        });
      }
    }
  }

  calculateRecursive(rootPane, containerBounds);
  return boundsMap;
}

/**
 * Get all artifact panes from the layout tree
 * @param rootPane - The root pane of the layout tree
 * @returns Array of artifact panes
 */
export function getAllArtifactPanes(rootPane: LayoutPane): LayoutPane[] {
  const panes: LayoutPane[] = [];

  function traverse(pane: LayoutPane) {
    if (pane.type === 'artifact') {
      panes.push(pane);
    } else if (pane.type === 'split' && pane.children) {
      traverse(pane.children[0]);
      traverse(pane.children[1]);
    }
  }

  traverse(rootPane);
  return panes;
}

/**
 * Update split ratio for a split pane
 * @param rootPane - The root pane of the layout tree
 * @param splitPaneId - ID of the split pane to update
 * @param newRatio - New split ratio (0.0 to 1.0)
 * @returns Updated layout tree
 */
export function updateSplitRatio(
  rootPane: LayoutPane,
  splitPaneId: string,
  newRatio: number
): LayoutPane {
  if (rootPane.id === splitPaneId && rootPane.type === 'split') {
    return {
      ...rootPane,
      splitRatio: Math.max(0.1, Math.min(0.9, newRatio)), // Clamp between 0.1 and 0.9
    };
  }

  if (rootPane.type === 'split' && rootPane.children) {
    return {
      ...rootPane,
      children: [
        updateSplitRatio(rootPane.children[0], splitPaneId, newRatio),
        updateSplitRatio(rootPane.children[1], splitPaneId, newRatio),
      ],
    };
  }

  return rootPane;
}

/**
 * Map artifact type to display label
 */
function getArtifactTypeLabel(type: ArtifactType): string {
  switch (type) {
    case 'canvas': return 'Canvas';
    case 'document': return 'Document';
    case 'dashboard': return 'Dashboard';
    case 'data_table': return 'Data Table';
    default: return 'Artifact';
  }
}

/**
 * Generate a human-readable name for a layout based on its artifact types
 * @param layout - The layout pane tree
 * @param artifacts - All artifacts to look up types
 * @returns A name like "Canvas + Document" or "Canvas + Canvas"
 */
export function generateLayoutName(layout: LayoutPane, artifacts: Artifact[]): string {
  const artifactPanes = getAllArtifactPanes(layout);
  const artifactIds = artifactPanes.map(p => p.artifactId).filter(Boolean) as string[];
  
  const typeLabels = artifactIds
    .map(id => artifacts.find(a => a.id === id))
    .filter(Boolean)
    .map(artifact => getArtifactTypeLabel(artifact!.type));
  
  if (typeLabels.length === 0) {
    return 'Untitled Layout';
  }
  
  return typeLabels.join(' + ');
}
