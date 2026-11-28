import { city2 } from '../../data/city2.ts';
import type { WorldRoom } from '../types.ts';
export { sfAdventure } from './adventure.ts';

const surface = (id: string, x1: number, x2: number, y: number) => ({
  id, kind: 'platform' as const, x1, x2, y1: y, y2: y,
  bounds: { x: x1, y: y - 12, width: x2 - x1, height: 24 },
  polygon: [{ x: x1, y: y - 12 }, { x: x2, y: y - 12 }, { x: x2, y: y + 12 }, { x: x1, y: y + 12 }],
});

/** A single new island street authored for the same native Early room contract. */
export const sfRooms: Readonly<Record<string, WorldRoom>> = {
  'sf-waterfront': {
    id: 'sf-waterfront', name: 'San Francisco — Main Street', width: 1280, height: 640,
    groundY: 560, baseGround: 560, gravity: city2.gravity,
    start: { x: 220, y: 560 }, viewport: city2.viewport, camera: city2.camera,
    layers: [{ id: 'sf-street', src: '/assets/islands/san-francisco/waterfront.svg',
      x: 0, y: 0, width: 1280, height: 640, parallax: 1, foreground: false }],
    platforms: [{ ...surface('sf-street-floor', 0, 1280, 560), kind: 'ground' },
      surface('sf-ferry-roof', 250, 840, 405), surface('sf-kiosk-roof', 25, 218, 345)],
    walls: [], ropes: [], exits: [], pickups: [],
    npcs: [{ id: 'sf-sam', name: 'Sam', x: 585, y: 560, approach: { x: 510, y: 560 },
      avatar: 'sf-sam', dialogueId: 'sf-sam',
      sprite: { src: '/assets/character/head-skin.svg', width: 72, height: 112, originX: 36, originY: 112 } }],
    props: [{ id: 'sf-blimp', name: 'Blimp', x: 180, y: 520, approach: { x: 220, y: 560 }, interactionId: 'sf-blimp',
      sprite: { src: '/assets/classic-shell/blimp.svg', width: 260, height: 198.5, originX: 130, originY: 198.5 } }],
    sources: city2.sources,
  },
};
