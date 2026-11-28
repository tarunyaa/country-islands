import type { WorldRoom } from './types';
import type { Room } from '../engine/controller';

/** Content uses source endpoints; the controller receives left-to-right surfaces. */
export function controllerRoom(room: WorldRoom): Room {
  return {
    width: room.width, height: room.height, groundY: room.baseGround, gravity: room.gravity,
    walls: room.walls, ropes: room.ropes,
    platforms: room.platforms.map(p => ({ id: p.id, kind: p.kind, bounds: p.bounds, polygon: p.polygon,
      x: Math.min(p.x1, p.x2), y: p.x1 <= p.x2 ? p.y1 : p.y2,
      y2: p.x1 <= p.x2 ? p.y2 : p.y1, width: Math.abs(p.x2 - p.x1), oneWay: true })),
  };
}
