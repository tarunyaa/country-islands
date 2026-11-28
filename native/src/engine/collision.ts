/** Display bounds are in the original room coordinate system. */
export interface Bounds { x: number; y: number; width: number; height: number }
export interface Point { x: number; y: number }

export interface Wall {
  id?: string;
  /** Original clip registration, used by char.wallHit(). */
  x: number;
  y: number;
  width: number;
  height: number;
  bounds?: Bounds;
}

// char.swf root hit at (0,-4.05), sprite9 shape8 transform(.1000061,1.300003,0,-32.5).
// This is the collision MovieClip, independently of the much wider artwork.
export const SOURCE_BODY = {
  width: 5.000305,
  height: 65.00015,
  offsetX: -2.5001525,
  offsetY: -69.050075,
} as const;

export function containsPoint(bounds: Bounds, x: number, y: number): boolean {
  return x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height;
}

/** Filled hit rectangles become parallelograms under the source matrix. */
export function containsPolygon(polygon: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j], b = polygon[i];
    const cross = (x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x);
    if (Math.abs(cross) < 1e-7 && x >= Math.min(a.x, b.x) && x <= Math.max(a.x, b.x)
      && y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y)) return true;
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function containsHitShape(bounds: Bounds, polygon: readonly Point[] | undefined, x: number, y: number): boolean {
  return containsPoint(bounds, x, y) && (!polygon || containsPolygon(polygon, x, y));
}

export function overlaps(a: Bounds, b: Bounds): boolean {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
}

/** Source wallHit(): body bounds overlap, then resolve only inward velocity. */
export function wallContact(wall: Wall, x: number, y: number, vx: number, bodyScaleY = 1) {
  const bounds = wall.bounds ?? { x: wall.x - wall.width / 2, y: wall.y - wall.height / 2, width: wall.width, height: wall.height };
  // root hit MovieClip registration stays at y=-4.05 when its _yscale changes.
  const body = { x: x + SOURCE_BODY.offsetX, y: y - 4.05 + (SOURCE_BODY.offsetY + 4.05) * bodyScaleY,
    width: SOURCE_BODY.width, height: SOURCE_BODY.height * bodyScaleY };
  if (!overlaps(bounds, body)) return null;
  const distance = wall.width / 2 - 1 + SOURCE_BODY.width / 2 - 1;
  if (x > wall.x && vx < 0) return { x: wall.x + distance, direction: -1 as const };
  if (x <= wall.x && vx > 0) return { x: wall.x - distance, direction: 1 as const };
  return { x, direction: 0 as const };
}
