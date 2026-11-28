import type { SceneDefinition, SceneId } from '../game/types.ts';

/** Original, fictional locations inspired by San Francisco's waterfront and North Beach. */
export const SCENES: Record<SceneId, SceneDefinition> = {
  waterfront: {
    id: 'waterfront',
    title: 'The Waterfront',
    subtitle: 'San Francisco · A very quiet radio hour',
    width: 2200,
    groundY: 585,
    spawnX: 200,
    platforms: [
      { x: 605, y: 510, width: 155, height: 24, kind: 'ledge' },
      { x: 815, y: 445, width: 220, height: 24, kind: 'ledge' },
      { x: 1105, y: 375, width: 200, height: 22, kind: 'roof' },
      { x: 1680, y: 485, width: 195, height: 24, kind: 'ledge' },
    ],
    exits: [
      { id: 'waterfront-workshop', x: 1595, y: 585, label: "June's workshop →", target: 'workshop', spawnX: 150 },
    ],
    interactables: [
      { id: 'spool', x: 900, y: 445, kind: 'item', label: 'Copper-wire spool' },
      { id: 'dev', x: 1400, y: 585, kind: 'npc', label: 'Dev · repair enthusiast' },
    ],
  },
  workshop: {
    id: 'workshop',
    title: "June's Workshop",
    subtitle: 'North Beach · Small room, enormous plans',
    width: 1280,
    groundY: 585,
    spawnX: 150,
    platforms: [
      { x: 820, y: 510, width: 135, height: 26, kind: 'ledge' },
      { x: 1010, y: 435, width: 145, height: 22, kind: 'ledge' },
      { x: 340, y: 465, width: 150, height: 24, kind: 'ledge' },
    ],
    exits: [
      { id: 'workshop-waterfront', x: 75, y: 585, label: '← Waterfront', target: 'waterfront', spawnX: 1490 },
      { id: 'workshop-rooftops', x: 1190, y: 585, label: 'Rooftop stairs →', target: 'rooftops', spawnX: 160 },
    ],
    interactables: [
      { id: 'june', x: 620, y: 585, kind: 'npc', label: 'June · neighborhood broadcaster' },
    ],
  },
  rooftops: {
    id: 'rooftops',
    title: 'Above North Beach',
    subtitle: 'The whole neighborhood is listening. Almost.',
    width: 1800,
    groundY: 585,
    spawnX: 160,
    platforms: [
      { x: 280, y: 510, width: 135, height: 26, kind: 'ledge' },
      { x: 465, y: 430, width: 150, height: 24, kind: 'roof' },
      { x: 650, y: 345, width: 200, height: 28, kind: 'roof' },
      { x: 920, y: 420, width: 180, height: 25, kind: 'roof' },
    ],
    exits: [
      { id: 'rooftops-workshop', x: 75, y: 585, label: '← Workshop stairs', target: 'workshop', spawnX: 1080 },
    ],
    interactables: [
      { id: 'radio', x: 1400, y: 585, kind: 'radio', label: 'Neighborhood radio' },
    ],
  },
};
