import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSourceTrace } from '../tools/compare-source-trace.ts';
import { city2 } from '../src/data/city2.ts';
import { createPlayer, stepPlayerMovement, advancePlayerTimeline, type PlayerState, type Room } from '../src/engine/controller.ts';

/** This is a SYNTHETIC harness fixture, generated from native rules. Its matching
 * result cannot establish source/native parity. The tests validate diagnostics,
 * deliberate mismatch detection, state seeding and conservative exclusions.
 */
function fixture(ticks = 3) {
  const index = city2.platforms.findIndex(p => p.id === 'depth-1175');
  const support = city2.platforms[index];
  const room: Room = { width: city2.width, height: city2.height, groundY: city2.baseGround, gravity: city2.gravity,
    walls: city2.walls, ropes: city2.ropes,
    platforms: city2.platforms.map(p => ({ id: p.id, kind: p.kind, bounds: p.bounds, polygon: p.polygon,
      x: Math.min(p.x1, p.x2), y: p.x1 <= p.x2 ? p.y1 : p.y2,
      y2: p.x1 <= p.x2 ? p.y2 : p.y1, width: Math.abs(p.x2 - p.x1), oneWay: true })) };
  const player = createPlayer({ x: 897, y: city2.groundY });
  player.initialized = true; player.supportIndex = index;
  let sequence = 0;
  const sample = (state: PlayerState, phase: string, tick: number, pointer: { x: number; y: number }) => ({
    schema: 'classic-source-tick/v1', phase, tick, sequence: sequence++,
    x: state.x, y: state.y, speed: state.vx, vSpeed: state.vy, accel: state.acceleration,
    maxSpeed: state.maxSpeed, drag: state.drag, ground: city2.groundY,
    avatarRotation: state.rotation, spin: state.spin, xScale: -state.facing * 100,
    charState: state.animation === 'idle' ? 'stand' : state.animation,
    avatarFrame: ({ stand: 3, walk: 45, run: 79, skid: 205 }[state.animationLabel] ?? 3) + state.animationTick,
    mouseWorldX: pointer.x, mouseWorldY: pointer.y, mouseFollow: true,
    leftIsDown: state.moveDirection === -1, rightIsDown: state.moveDirection === 1,
    upIsDown: state.upHeld, downIsDown: state.downHeld, airControl: state.airControl, canDrop: state.canDrop,
    jumping: false, climbing: false, rolling: false, ducking: false, dropping: false, pushLeft: false, pushRight: false,
    useTargetControl: false, pausedGame: false, npc: false, isCreature: false, isRobot: false,
    swimming: false, flying: false, soaring: false, gliding: false, hurting: false,
    // The real actor has no baseDrag property: it reads _global.baseDrag.
    speedFactor: 1, highAccel: 1, lowAccel: .5, baseDrag: null, gravityOffset: 0, animationFrameSuffix: '',
    currentSpecialHitName: null, currentHitName: 'synthetic-instance-name',
    currentHitX: Math.round((support.x1 + support.x2) / 2 * 20) / 20,
    currentHitY: Math.round((support.y1 + support.y2) / 2 * 20) / 20,
    currentHitRotation: 0, currentHitSpeed: null,
  });
  const samples: Record<string, unknown>[] = [];
  for (let tick = 1; tick <= ticks; tick++) {
    const input = { x: player.x + 300, y: player.y - 65, held: true };
    samples.push(sample(player, 'pre', tick, input));
    stepPlayerMovement(player, input, room);
    samples.push(sample(player, 'post-movement', tick, input));
    samples.push(sample(player, 'post-hits', tick, input));
    advancePlayerTimeline(player);
  }
  return { schema: 'classic-source-recording/v1', room: 'Early/City2',
    sourceCharSha256: 'cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa',
    undefinedValues: 'null', runtime: 'SYNTHETIC TEST FIXTURE', fixture: 'synthetic-native-generated; not real parity evidence', samples };
}

test('synthetic complete state produces raw diagnostic equality and declares its provenance', () => {
  const report = compareSourceTrace(fixture());
  assert.equal(report.summary.compared, 3);
  assert.equal(report.summary.rawExactNumericEquality, 3);
  assert.equal(report.summary.skipped, 0);
  assert.match(String(report.provenance.fixture), /synthetic/);
  assert.match(report.verdict, /diagnostic-only/);
});

test('a deliberately changed observed x is detected without a tolerance', () => {
  const capture = fixture(1);
  for (const sample of capture.samples) if (sample.phase !== 'pre') sample.x = Number(sample.x) + 1;
  const report = compareSourceTrace(capture);
  assert.equal(report.summary.compared, 1);
  assert.equal(report.summary.stepsWithNumericDeltas, 1);
  assert.equal(report.oneStep[0].fields.x.delta, -1);
});

test('missing state, unsupported jump and incomplete phases are skipped instead of fabricated', () => {
  const missing = fixture(1); delete missing.samples[0].accel;
  const missingReport = compareSourceTrace(missing);
  assert.equal(missingReport.summary.compared, 0);
  assert.ok(missingReport.skipped[0].reasons.includes('missing-or-nonnumeric:accel'));
  const jump = fixture(1); jump.samples[0].jumping = true;
  assert.ok(compareSourceTrace(jump).skipped[0].reasons.includes('unsupported:jumping'));
  const incomplete = fixture(1); incomplete.samples.pop();
  assert.ok(compareSourceTrace(incomplete).skipped[0].reasons.includes('missing-phase:post-hits'));
});

test('cumulative predictions seed once rather than silently resetting each tick', () => {
  const capture = fixture(3);
  for (const sample of capture.samples) {
    if (sample.tick === 1 && sample.phase === 'pre') continue;
    sample.x = Number(sample.x) + 1;
    if (sample.tick !== 1) sample.mouseWorldX = Number(sample.mouseWorldX) + 1;
  }
  const report = compareSourceTrace(capture);
  assert.equal(report.summary.compared, 3);
  assert.equal(report.cumulative.length, 1);
  assert.equal(report.oneStep[1].fields.x.delta, 0, 'Fresh observed pre-state reseeds this one-step prediction');
  assert.equal(report.cumulative[0].ticks[1].comparison.fields.x.delta, -1, 'Cumulative state retains the initial discrepancy');
});
