import test from 'node:test';
import assert from 'node:assert/strict';
import { createFaceState, stepFace, pupilTracking, eyelidPose, invertPoint, multiplyMatrix,
  type Matrix } from '../src/render/character-face.ts';

const noBlink = () => 1;
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('source idle blink uses strict 1/120 probability and plays eye frames4..8 then restores appearance', () => {
  const face = createFaceState();
  stepFace(face, 'stand', () => 1 / 120);
  assert.equal(face.eyeFrame, 3);
  stepFace(face, 'stand', () => 0);
  assert.equal(face.eyeFrame, 4);
  assert.equal(eyelidPose(face, pupilTracking({ x: 0, y: 0 }, { x: 38.2, y: 0 }, { x: -21, y: .5 })).y, -48.5);
  const frames = [face.eyeFrame];
  for (let tick = 0; tick < 5; tick++) {
    stepFace(face, 'stand', noBlink); frames.push(face.eyeFrame);
  }
  assert.deepEqual(frames, [4, 5, 6, 7, 8, 3]);
  assert.equal(face.blinkAge, null);
});

test('running does not blink and a face reset restores the original mouth', () => {
  const face = createFaceState();
  stepFace(face, 'jump2', noBlink);
  assert.equal(face.mouthFrame, 20);
  stepFace(face, 'run', () => 0);
  assert.equal(face.eyeFrame, 1);
  assert.equal(face.mouthFrame, 1);
  assert.equal(face.pupilMode, 'track');
  for (let tick = 0; tick < 40; tick++) stepFace(face, 'run', () => 0);
  assert.equal(face.eyeFrame, 1);
});

test('laugh/ooh mouth timelines stop at original frames26/33 and persist through landing', () => {
  const face = createFaceState();
  stepFace(face, 'jump2', noBlink);
  for (let tick = 0; tick < 20; tick++) stepFace(face, 'jump2', noBlink);
  assert.equal(face.mouthFrame, 26);
  stepFace(face, 'land2', noBlink);
  assert.equal(face.mouthFrame, 26);
  assert.equal(face.pupilMode, 'down');
  stepFace(face, 'falling', noBlink);
  assert.equal(face.mouthFrame, 27);
  for (let tick = 0; tick < 20; tick++) stepFace(face, 'land1', noBlink);
  assert.equal(face.mouthFrame, 33);
  stepFace(face, 'stand', noBlink);
  assert.equal(face.mouthFrame, 1);
  assert.equal(face.pupilMode, 'track');
});

test('source climb, down, push and skid entry actions select their specific faces', () => {
  const face = createFaceState();
  stepFace(face, 'climb', noBlink);
  assert.equal(face.eyeFrame, 3); assert.equal(face.pupilMode, 'up'); assert.equal(face.mouthFrame, 27);
  stepFace(face, 'climbdown', noBlink);
  assert.equal(face.eyeFrame, 2); assert.equal(face.pupilMode, 'down');
  stepFace(face, 'push', noBlink);
  assert.equal(face.eyeFrame, 19); assert.equal(face.mouthFrame, 61);
  stepFace(face, 'skid', noBlink);
  assert.equal(face.eyeFrame, 1); assert.equal(face.pupilMode, 'track');
  assert.equal(face.mouthFrame, 61); // skid does not call resetFace().
  stepFace(face, 'push', noBlink);
  assert.equal(face.eyeFrame, 19); assert.equal(face.mouthFrame, 61);
  stepFace(face, 'skid', noBlink);
  assert.equal(face.eyeFrame, 1); assert.equal(face.pupilMode, 'track');
  assert.equal(face.mouthFrame, 61); // skid does not call resetFace().
});

test('source pupils rotate their offset shapes toward the pointer and couple eyelid height to gaze', () => {
  const pupil = { x: 0, y: 0 };
  const right = pupilTracking({ x: 100, y: 0 }, pupil, pupil);
  assert.deepEqual(right.rotations, [180, 180]);
  const left = pupilTracking({ x: -100, y: 0 }, pupil, pupil);
  left.rotations.forEach(rotation => near(rotation, 0));
  const up = pupilTracking({ x: 0, y: -100 }, pupil, pupil);
  assert.deepEqual(up.rotations, [90, 90]);
  near(up.eyelidY, -75); near(up.eyelidRotation, -4);
  const down = pupilTracking({ x: 0, y: 100 }, pupil, pupil);
  assert.deepEqual(down.rotations, [270, 270]);
  near(down.eyelidY, -55); near(down.eyelidRotation, 0);
  assert.deepEqual(pupilTracking(pupil, pupil, pupil, [25, -15]).rotations, [25, -15]);
});

test('world-to-pupil conversion includes facing, rotated jump, nested origins and original avatar scale', () => {
  const player: Matrix = [-1, 0, 0, 1, 897, 1255.6];
  const avatar: Matrix = [0, .35998535, -.35998535, 0, .55, -38.1];
  const head: Matrix = [1, 0, 0, 1, -18.75, -114.55];
  const eyes: Matrix = [1, 0, 0, 1, -1, -18.6];
  const pupils: Matrix = [1, 0, 0, 1, -15.65, 5.05];
  const transform = [avatar, head, eyes, pupils].reduce(multiplyMatrix, player);
  const point = { x: 100, y: -60 };
  const world = { x: transform[0] * point.x + transform[2] * point.y + transform[4],
    y: transform[1] * point.x + transform[3] * point.y + transform[5] };
  const restored = invertPoint(transform, world);
  near(restored.x, point.x); near(restored.y, point.y);
  assert.throws(() => invertPoint([0, 0, 0, 0, 0, 0], point), /Singular/);
});

test('blink frame scripts preserve the earlier gaze tilt, and static climb pupils keep authored lid height', () => {
  const face = createFaceState();
  const tracked = pupilTracking({ x: 0, y: -100 }, { x: 0, y: 0 }, { x: 0, y: 0 });
  stepFace(face, 'stand', () => 0);
  assert.deepEqual(eyelidPose(face, tracked, -3), { y: -48.5, rotation: -3 });
  stepFace(face, 'climbdown', noBlink);
  assert.deepEqual(eyelidPose(face, tracked, -3), { y: -71.7, rotation: 0 });
});

test('duck/duckroll use source up/down pupils, hold ooh and open eyes at duckroll frame457', () => {
  const face = createFaceState();
  stepFace(face, 'duck', noBlink, 592);
  assert.equal(face.eyeFrame, 3); assert.equal(face.pupilMode, 'up');
  assert.equal(face.mouthFrame, 27);
  for (let tick = 0; tick < 12; tick++) stepFace(face, 'duck', noBlink, 596);
  assert.equal(face.mouthFrame, 33);
  stepFace(face, 'duck', noBlink, 601);
  assert.equal(face.mouthFrame, 33);
  stepFace(face, 'stand', noBlink, 3);
  assert.equal(face.mouthFrame, 1);
  stepFace(face, 'duckroll', noBlink, 443);
  assert.equal(face.eyeFrame, 15); assert.equal(face.pupilMode, 'down');
  for (let frame = 444; frame <= 457; frame++) stepFace(face, 'duckroll', noBlink, frame);
  assert.equal(face.eyeFrame, 3); assert.equal(face.mouthFrame, 33);
  stepFace(face, 'duckroll', noBlink, 457);
  assert.equal(face.eyeFrame, 3); assert.equal(face.pupilMode, 'down');
});
