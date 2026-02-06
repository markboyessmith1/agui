"use client";

import { type LayoutPane } from "@/types/projects";
import { type Artifact } from "@/types/projects";
import { ArtifactPaneView } from "./ArtifactPaneView";
import { ResizableDivider } from "./ResizableDivider";
import { updateSplitRatio, getAllArtifactPanes } from "@/lib/projectLayoutTransforms";

interface LayoutPaneRendererProps {
  pane: LayoutPane;
  allArtifacts: Artifact[];
  onClose: (paneId: string) => void;
  onUpdateLayout: (updater: (layout: LayoutPane) => LayoutPane) => void;
  containerBounds?: { width: number; height: number };
  rootLayout?: LayoutPane; // The root layout to determine total pane count
}

export function LayoutPaneRenderer({
  pane,
  allArtifacts,
  onClose,
  onUpdateLayout,
  containerBounds,
  rootLayout,
}: LayoutPaneRendererProps) {
  // Calculate if this pane can be closed (only if there's more than 1 artifact pane)
  const effectiveRoot = rootLayout || pane;
  const totalPanes = getAllArtifactPanes(effectiveRoot).length;
  const canClose = totalPanes > 1;

  // If this is an artifact pane, render it
  if (pane.type === 'artifact') {
    const artifact = allArtifacts.find(a => a.id === pane.artifactId);
    
    return (
      <ArtifactPaneView
        paneId={pane.id}
        artifact={artifact}
        allArtifacts={allArtifacts}
        onClose={() => onClose(pane.id)}
        canClose={canClose}
      />
    );
  }

  // If this is a split pane, render children with divider
  if (pane.type === 'split' && pane.children) {
    const [child1, child2] = pane.children;
    const ratio = pane.splitRatio || 0.5;

    const handleResize = (delta: number) => {
      if (!containerBounds) return;

      const totalSize = pane.split === 'horizontal' ? containerBounds.height : containerBounds.width;
      const deltaRatio = delta / totalSize;
      const newRatio = Math.max(0.1, Math.min(0.9, ratio + deltaRatio));

      onUpdateLayout((layout) => updateSplitRatio(layout, pane.id, newRatio));
    };

    if (pane.split === 'horizontal') {
      // Horizontal split (top/bottom)
      return (
        <div className="flex flex-col gap-4 h-full w-full">
          <div style={{ flex: ratio }}>
            <LayoutPaneRenderer
              pane={child1}
              allArtifacts={allArtifacts}
              onClose={onClose}
              onUpdateLayout={onUpdateLayout}
              containerBounds={containerBounds}
              rootLayout={effectiveRoot}
            />
          </div>
          <ResizableDivider direction="horizontal" onResize={handleResize} />
          <div style={{ flex: 1 - ratio }}>
            <LayoutPaneRenderer
              pane={child2}
              allArtifacts={allArtifacts}
              onClose={onClose}
              onUpdateLayout={onUpdateLayout}
              containerBounds={containerBounds}
              rootLayout={effectiveRoot}
            />
          </div>
        </div>
      );
    } else {
      // Vertical split (left/right)
      return (
        <div className="flex flex-row gap-1 h-full w-full">
          <div style={{ flex: ratio }}>
            <LayoutPaneRenderer
              pane={child1}
              allArtifacts={allArtifacts}
              onClose={onClose}
              onUpdateLayout={onUpdateLayout}
              containerBounds={containerBounds}
              rootLayout={effectiveRoot}
            />
          </div>
          <ResizableDivider direction="vertical" onResize={handleResize} />
          <div style={{ flex: 1 - ratio }}>
            <LayoutPaneRenderer
              pane={child2}
              allArtifacts={allArtifacts}
              onClose={onClose}
              onUpdateLayout={onUpdateLayout}
              containerBounds={containerBounds}
              rootLayout={effectiveRoot}
            />
          </div>
        </div>
      );
    }
  }

  // Fallback for invalid pane
  return (
    <div className="flex items-center justify-center h-full bg-white">
      <div className="text-gray-500">Invalid pane configuration</div>
    </div>
  );
}
