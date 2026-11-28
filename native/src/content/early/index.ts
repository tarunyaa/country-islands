import { city2 } from '../../data/city2.ts';
import type { WorldRoom } from '../types';
import { adventureRooms } from './rooms.generated.ts';

const mainStreet: WorldRoom = {
  ...city2,
  id: 'City2', name: 'Main Street',
  exits: [
    { id: 'museum-door', label: 'Enter Museum', bounds: { x: 362.45073, y: 1106.66506, width: 135.99854, height: 148.93494 }, approach: { x: 430.45, y: 1255.6 }, destination: { roomId: 'Museum', spawn: { x: 615, y: 740 } } },
    { id: 'village-east', label: 'Go to the village', bounds: { x: 2996.95555, y: 1128.60055, width: 429.8889, height: 125.99945 }, approach: { x: 3211.9, y: 1254.6 }, destination: { roomId: 'Jamestown', spawn: { x: 30, y: 800 } } },
    { id: 'pit-down', label: 'Go down to the Pit', bounds: { x: 687.5, y: 1172.54946, width: 100, height: 308.05054 }, approach: { x: 737.5, y: 1480.6 }, destination: { roomId: 'Pit', spawn: { x: 810, y: 90 } } },
  ],
  npcs: [], pickups: [],
};
const localId = (id: string) => id.split('/').at(-1)!;
// Preserved source IDs include the island prefix; this adventure owns local room IDs.
export const earlyRooms: Readonly<Record<string, WorldRoom>> = {
  City2: mainStreet,
  ...Object.fromEntries(Object.entries(adventureRooms).map(([id, room]) => [localId(id), {
    ...room, id: localId(id), exits: room.exits.map(exit => ({ ...exit,
      destination: { ...exit.destination, roomId: localId(exit.destination.roomId) } })),
  }])),
};
