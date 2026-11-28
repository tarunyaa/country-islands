import { containsHitShape, type Bounds, type Point } from './collision.ts';

export interface Rope {
  id: string;
  /** Original climbHit MovieClip registration, displayed size and rotation. */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  base?: boolean;
  bounds?: Bounds;
  polygon?: readonly Point[];
}

export const SOURCE_CLIMB_SPEED = 8;

/** Source hitTest(x,y,true) uses the filled clip shape and character feet point. */
export function ropeAtFoot(ropes: readonly Rope[], x: number, y: number): Rope | undefined {
  return ropes.find(rope => containsHitShape(rope.bounds ?? {
    x: rope.x - rope.width / 2, y: rope.y - rope.height / 2, width: rope.width, height: rope.height,
  }, rope.polygon, x, y));
}

export function ropeXAtY(rope: Rope, y: number): number {
  return rope.x - (y - rope.y) * Math.tan((rope.rotation ?? 0) * Math.PI / 180);
}

/** Preserve the strict source top guard; do not invent a snap-to-roof action. */
export function canClimbUp(rope: Rope, y: number): boolean {
  return y - SOURCE_CLIMB_SPEED > rope.y - rope.height / 2 || Boolean(rope.base);
}
