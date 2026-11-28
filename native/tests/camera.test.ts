import test from 'node:test';
import assert from 'node:assert/strict';
import { positionCamera, stepCamera } from '../src/engine/camera.ts';
const room = { width: 3150, height: 1320, viewport: { width: 640, height: 480 }, camera: { panMax: 70, easeDivisor: 4, feetOffsetY: 90 } };
test('original camera framing places feet 90px below centre, within room edges', () => {
  assert.deepEqual(positionCamera({ x: 897, y: 560 }, room), { x: 577, y: 230 });
  assert.deepEqual(positionCamera({ x: 3150, y: 1320 }, room), { x: 2510, y: 840 });
});
test('camera source-tick movement is capped at panMax', () => {
  const camera = { x: 0, y: 0 }; stepCamera(camera, { x: 3000, y: 1200 }, room);
  assert.ok(Math.abs(Math.hypot(camera.x, camera.y) - 70) < 1e-9);
});
