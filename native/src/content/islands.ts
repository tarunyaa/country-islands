import type { Bounds, Point } from '../engine/controller.ts';
import {
  moveProfile, validateProfile, type AdventureDefinition, type GuestProfile,
} from '../saves/adventure-state.ts';
import { earlyRooms } from './early/index.ts';
import { earlyAdventure } from './early/adventure.ts';
import { sfRooms } from './san-francisco/index.ts';
import { sfAdventure } from './san-francisco/adventure.ts';
import type { WorldRoom } from './types.ts';

export interface IslandDefinition {
  id: string;
  name: string;
  subtitle: string;
  /** Logical coordinates on the shared 640 × 480 island map. */
  mapPosition: Point;
  /** Native shell artwork; adding an island needs no shell-specific branch. */
  mapImage: string;
  adventure: AdventureDefinition;
  rooms: Readonly<Record<string, WorldRoom>>;
  arrival: { roomId: string; spawn: Point; facing: -1 | 1 };
  /** The application approaches this point before opening blimp travel. */
  blimp: { roomId: string; bounds: Bounds; approach: Point };
}

const sfWaterfront = sfRooms['sf-waterfront'];
const sfBlimp = sfWaterfront.props?.find(prop => prop.id === 'sf-blimp');
const sfLanding = sfBlimp?.approach ?? sfWaterfront.start;

/** Islands share one runtime, character, map and profile; IDs remain content-owned. */
export const islands: Readonly<Record<string, IslandDefinition>> = {
  early: {
    id: 'early', name: 'Early Poptropica', subtitle: 'The original island',
    mapPosition: { x: 175, y: 265 }, mapImage: '/assets/classic-shell/early-island.svg', adventure: earlyAdventure, rooms: earlyRooms,
    // Source platform depth-1243 spans x738.7831–850.9169 at feet y758.
    arrival: { roomId: 'City2', spawn: { x: 800, y: 758 }, facing: 1 },
    // Source sprite184 is placed at (795.2,756.05); its basket surrounds this deck.
    blimp: { roomId: 'City2', bounds: { x: 715, y: 690, width: 165, height: 80 }, approach: { x: 800, y: 758 } },
  },
  'san-francisco': {
    id: 'san-francisco', name: 'San Francisco', subtitle: 'Out of Memory',
    mapPosition: { x: 455, y: 170 }, mapImage: '/assets/islands/san-francisco/map-island.svg', adventure: sfAdventure, rooms: sfRooms,
    arrival: { roomId: sfWaterfront.id, spawn: { ...sfLanding }, facing: 1 },
    blimp: { roomId: sfWaterfront.id, approach: { ...sfLanding }, bounds: sfBlimp ? {
      x: sfBlimp.x - sfBlimp.sprite.originX, y: sfBlimp.y - sfBlimp.sprite.originY,
      width: sfBlimp.sprite.width, height: sfBlimp.sprite.height,
    } : { x: sfLanding.x - 80, y: sfLanding.y - 160, width: 160, height: 160 } },
  },
};

function mergeRecords<T>(label: string, records: readonly Readonly<Record<string, T>>[]): Record<string, T> {
  const result: Record<string, T> = {};
  for (const entries of records) for (const [id, value] of Object.entries(entries)) {
    if (Object.hasOwn(result, id)) throw new Error(`Duplicate ${label} ID ${id} in the island registry.`);
    Object.defineProperty(result, id, { value, enumerable: true, configurable: true, writable: true });
  }
  return result;
}

const registered = Object.values(islands);
const adventures = registered.map(island => island.adventure);

export const worldRooms: Readonly<Record<string, WorldRoom>> = mergeRecords('room', registered.map(island => island.rooms));

/** Union content lets strict v1 profiles retain both islands' independent progress. */
export const worldAdventure: AdventureDefinition = {
  id: 'classic-islands',
  rooms: Object.keys(worldRooms),
  initial: { ...earlyAdventure.initial, spawn: { ...earlyAdventure.initial.spawn } },
  items: mergeRecords('item', adventures.map(adventure => adventure.items)),
  pickups: mergeRecords('pickup', adventures.map(adventure => adventure.pickups)),
  npcs: mergeRecords('NPC', adventures.map(adventure => adventure.npcs)),
  props: mergeRecords('prop', adventures.map(adventure => adventure.props ?? {})),
  itemUses: adventures.flatMap(adventure => adventure.itemUses),
  quests: mergeRecords('quest', adventures.map(adventure => adventure.quests)),
};

export function islandForRoom(roomId: string): IslandDefinition | undefined {
  return registered.find(island => Object.hasOwn(island.rooms, roomId));
}

/** Pure arrival transition; callers load the destination before committing it. */
export function travelToIsland(profile: GuestProfile, islandId: string): GuestProfile {
  if (!Object.hasOwn(islands, islandId)) throw new Error(`Unknown island ${islandId}.`);
  return moveProfile(profile, islands[islandId].arrival, worldAdventure);
}

/**
 * Explicitly import a known single-island save without resetting any progress.
 * Storage remains responsible for its atomic revision-checked migration write.
 */
export function migrateProfileToWorld(value: unknown): GuestProfile {
  const original = validateProfile(value);
  if (original.adventureId === worldAdventure.id) return validateProfile(original, worldAdventure);
  const source = adventures.find(adventure => adventure.id === original.adventureId);
  if (!source) throw new Error(`Cannot import unknown adventure ${original.adventureId}. Existing progress was preserved.`);
  const legacy = validateProfile(original, source);
  const quests = Object.fromEntries(Object.keys(worldAdventure.quests).map(id => [id, legacy.quests[id] ?? 'active']));
  return validateProfile({
    ...legacy, adventureId: worldAdventure.id, revision: legacy.revision + 1, quests,
  }, worldAdventure);
}
