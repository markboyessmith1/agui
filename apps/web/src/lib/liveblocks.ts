import { createClient, type LiveMap } from "@liveblocks/client";
import { createRoomContext } from "@liveblocks/react";
import { type ArtifactType } from "@/types/projects";

const client = createClient({
  publicApiKey: process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY || "pk_dev_SBDCv0nFaLLXSIobGG11803j7P7KT2DkNqhZHFLrNN8pZgZO6jPinSWuwlLvQfZP",
});

// Define shape types for the whiteboard
export type ShapeType = 'rectangle' | 'artifact';

export type BaseShape = {
  x: number;
  y: number;
  type: ShapeType;
};

export type RectangleShape = BaseShape & {
  type: 'rectangle';
  fill: string;
};

export type ArtifactShape = BaseShape & {
  type: 'artifact';
  artifactId: string;
  artifactType: ArtifactType;
  title: string;
  width: number;
  height: number;
};

export type Shape = RectangleShape | ArtifactShape;

// Layout region for docked artifacts
export type LayoutRegion = {
  id: string;
  bounds: { x: number; y: number; width: number; height: number };
  artifactId: string | null; // null = empty region
  split?: 'horizontal' | 'vertical';
  children?: [LayoutRegion, LayoutRegion]; // For recursive splits
};

export type CanvasLayoutMode = 'freeform' | 'docked' | 'mixed';

// Default sizes for different artifact types when placed on canvas
export const DEFAULT_ARTIFACT_SIZES: Record<ArtifactType, { width: number; height: number }> = {
  document: { width: 600, height: 400 },
  dashboard: { width: 800, height: 500 },
  data_table: { width: 700, height: 400 },
  canvas: { width: 600, height: 600 },
  kanban: { width: 900, height: 600 },
};

// Minimum sizes to prevent artifacts from becoming too small
export const MIN_ARTIFACT_SIZES: Record<ArtifactType, { width: number; height: number }> = {
  document: { width: 300, height: 200 },
  dashboard: { width: 400, height: 300 },
  data_table: { width: 350, height: 200 },
  canvas: { width: 300, height: 300 },
  kanban: { width: 600, height: 400 },
};

// Presence represents the properties that exist on every user in the Room
type Presence = {
  selectedShape: string | null;
};

// Storage represents the shared document that persists in the Room
type Storage = {
  shapes: LiveMap<string, Shape>;
  layoutMode: CanvasLayoutMode;
  layoutRegions: LiveMap<string, LayoutRegion>;
};

// Optionally, UserMeta represents static/readonly metadata on each user
type UserMeta = {
  id?: string;
  info?: {
    name?: string;
    color?: string;
  };
};

// Optionally, the type of custom events broadcast and listened to in this room
type RoomEvent = {};

export const {
  suspense: {
    RoomProvider,
    useRoom,
    useMyPresence,
    useUpdateMyPresence,
    useSelf,
    useOthers,
    useOthersMapped,
    useOthersConnectionIds,
    useOther,
    useBroadcastEvent,
    useEventListener,
    useErrorListener,
    useStorage,
    useHistory,
    useUndo,
    useRedo,
    useCanUndo,
    useCanRedo,
    useMutation,
    useStatus,
    useLostConnectionListener,
  },
} = createRoomContext<Presence, Storage, UserMeta, RoomEvent>(client);

// Helper functions for layout calculations
export function generateLayoutRegionId(): string {
  return `region-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function isArtifactShape(shape: Shape): shape is ArtifactShape {
  return shape.type === 'artifact';
}
