import type { Bounds, Point, Rope, Wall } from '../engine/controller';
import type { Condition } from '../saves/adventure-state';

export interface SpriteAsset {
  src: string;
  width: number;
  height: number;
  originX: number;
  originY: number;
}
export interface SurfaceDefinition {
  id: string;
  kind: 'ground' | 'platform';
  x1: number; y1: number; x2: number; y2: number;
  bounds: Bounds;
  polygon: readonly Point[];
}
export interface RoomExit {
  id: string;
  label: string;
  bounds: Bounds;
  approach: Point;
  destination: { roomId: string; spawn: Point };
  when?: Condition;
  lockedMessage?: string;
}
export interface WorldNpc {
  id: string;
  name: string;
  x: number; y: number;
  /** Reachable player feet position when the sprite registration is unsuitable. */
  approach?: Point;
  sprite: SpriteAsset;
  /** Named appearance drawn by the shared classic character rig. */
  avatar?: string;
  dialogueId: string;
  when?: Condition;
}
export interface WorldProp {
  id: string;
  name: string;
  x: number; y: number;
  /** Reachable player feet position, independent of the artwork registration. */
  approach?: Point;
  sprite: SpriteAsset;
  interactionId: string;
  when?: Condition;
  puzzleId?: string;
  puzzleWhen?: Condition;
}
export interface WorldPickup {
  id: string;
  itemId: string;
  x: number; y: number;
  sprite: SpriteAsset;
  when?: Condition;
}
export interface WorldRoom {
  id: string;
  name: string;
  width: number; height: number;
  groundY: number;
  baseGround: number;
  gravity: number;
  start: Point;
  viewport: { width: number; height: number };
  camera: { panMax: number; easeDivisor: number; feetOffsetY: number; backdropScale: number };
  layers: readonly { id: string; src: string; x: number; y: number; width: number; height: number; parallax: number; foreground: boolean; when?: Condition }[];
  platforms: readonly SurfaceDefinition[];
  walls: readonly (Wall & { polygon?: readonly Point[]; rotation?: number })[];
  ropes: readonly Rope[];
  exits: readonly RoomExit[];
  npcs: readonly WorldNpc[];
  props?: readonly WorldProp[];
  pickups: readonly WorldPickup[];
  sources: readonly { path: string; sha256: string }[];
}
