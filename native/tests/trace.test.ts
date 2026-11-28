import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer, stepPlayerMovement, advancePlayerTimeline } from '../src/engine/controller.ts';
import { positionCamera, stepCamera } from '../src/engine/camera.ts';
import { createTrace, recordFrame, replayTrace } from '../src/dev/trace.ts';

const room = { width: 3150, height: 1320, groundY: 1255.6, platforms: [] };
const cameraRoom = { ...room, viewport: { width: 640, height: 480 }, camera: { panMax: 70, easeDivisor: 4, feetOffsetY: 90 } };
test('recorded world inputs reproduce a run, jump, release and camera trace from a nonzero state', () => {
  const player = createPlayer({ x: 897, y: 1255.6 });
  const camera = positionCamera(player, cameraRoom);
  const trace = createTrace(player, camera, 'Early/City2', []);
  for (let index = 0; index < 140; index++) {
    const input = { x: player.x + (index < 60 ? 300 : -250), y: player.y - (index >= 30 && index < 35 ? 250 : 65), held: index < 100 };
    stepPlayerMovement(player, input, room); stepCamera(camera, player, cameraRoom); advancePlayerTimeline(player);
    recordFrame(trace, input, player, camera);
  }
  assert.equal(trace.initial.player.x, 897);
  assert.equal(trace.schemaVersion, 2);
  assert.equal(trace.boundary, 'post-avatar-timeline');
  assert.equal(trace.frames.length, 140);
  assert.ok(trace.frames.some(frame => !frame.player.grounded));
  assert.deepEqual(replayTrace(trace, room, cameraRoom), { matched: true, frames: 140, mismatchAt: null });
  trace.frames[12].player.x += 1;
  assert.deepEqual(replayTrace(trace, room, cameraRoom), { matched: false, frames: 12, mismatchAt: 13 });
  assert.throws(() => replayTrace({ ...trace, boundary: 'post-movement' } as unknown as typeof trace, room, cameraRoom), /different simulation boundary/);
});
