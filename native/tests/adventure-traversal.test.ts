import test from 'node:test';
import assert from 'node:assert/strict';
import { earlyRooms } from '../src/content/early/index.ts';
import { controllerRoom } from '../src/content/world.ts';
import type { WorldRoom } from '../src/content/types.ts';
import { createPlayer, stepPlayerMovement, advancePlayerTimeline, type PlayerInput } from '../src/engine/controller.ts';
import { positionCamera, stepCamera } from '../src/engine/camera.ts';
import { approachReached, createApproach, findBoundaryExit, hitInteraction, stepApproach } from '../src/engine/interactions.ts';

/** Integration reachability, not a source parity test or a pathfinding system.
 * The only seeded position is the test's initial room location. Every later
 * position, collision, jump and rope catch comes through ordinary native input.
 */
function simulation(world: WorldRoom, start: { x: number; y: number }) {
  const room = controllerRoom(world), player = createPlayer(start);
  const camera = positionCamera(player, world);
  let ticks = 0;
  function step(input: PlayerInput) {
    const previous = { x: player.x, y: player.y };
    // Pointer samples must be available inside the actual 640x480 viewport.
    const bounded = { ...input,
      x: Math.max(camera.x, Math.min(camera.x + world.viewport.width, input.x)),
      y: Math.max(camera.y, Math.min(camera.y + world.viewport.height, input.y)) };
    stepPlayerMovement(player, bounded, room);
    const boundary = findBoundaryExit(world, previous, player);
    stepCamera(camera, player, world);
    advancePlayerTimeline(player);
    ticks++;
    return boundary;
  }
  const neutral = () => ({ x: player.x, y: player.y - 65, held: false });
  const run = (count: number, input = neutral) => { for (let i = 0; i < count; i++) step(input()); };
  return { room, player, step, neutral, run, get ticks() { return ticks; } };
}

test('actual Pit fixture permits pig-floor return through frozen ledges and both ropes', () => {
  const world = earlyRooms.Pit;
  const sim = simulation(world, { x: 918, y: 1696.75 });
  const p = sim.player;
  sim.run(50);
  assert.equal(p.grounded, true);
  const support = () => p.supportIndex === null ? null : sim.room.platforms[p.supportIndex].id;
  function jumpTo(x: number, expected: string, expectedY?: number) {
    let tookOff = false, reached = false;
    for (let tick = 0; tick < 90; tick++) {
      if (!p.grounded && !p.pendingJump) tookOff = true;
      const dx = x - p.x;
      const speed = Math.sign(dx) * Math.min(14, Math.abs(dx) / 3);
      sim.step({ x: p.x + speed * 20, y: p.y - (!tookOff || p.pendingJump ? 240 : 50), held: true });
      reached = tookOff && (expected.startsWith('rope:') ? p.climbing && p.ropeId === expected.slice(5)
        : p.grounded && support() === expected && (expectedY === undefined || Math.abs(p.y - expectedY) < 8));
      if (reached) break;
    }
    assert.equal(reached, true, `Cannot reach ${expected}; feet=(${p.x},${p.y}), support=${support()}, rope=${p.ropeId}`);
    if (!p.climbing) sim.run(50);
  }
  jumpTo(490, 'depth-1271', 1533.55);
  jumpTo(255.55, 'rope:depth-1309');
  sim.run(40, () => ({ x: p.x, y: p.y - 240, held: true }));
  sim.run(12, () => ({ x: p.x - 160, y: p.y - 50, held: true }));
  sim.run(50);
  assert.equal(support(), 'depth-1260', 'Can dismount the lower rope onto the left shelf');
  jumpTo(340, 'depth-1300', 1181.75);
  jumpTo(760, 'depth-1277', 1052.45);
  jumpTo(560, 'depth-1291', 909.95);
  jumpTo(800, 'depth-1294', 803.45);
  jumpTo(470, 'depth-1274', 653.4);
  jumpTo(180, 'depth-1283', 591.45);
  jumpTo(420, 'depth-1286', 449.45);
  jumpTo(600, 'depth-1306', 264);
  jumpTo(810, 'rope:depth-1315');
  const exit = hitInteraction(world, { x: 810, y: 60 });
  assert.equal(exit?.kind, 'exit');
  assert.equal(approachReached(p, exit!), true, 'Stationary rope catch is inside the real exit activation region');
  assert.ok(sim.ticks < 1100, 'Bounded input sequence completes without resets or teleports');
});

test('actual Main Street Pit entrance permits approach inside its source exit volume', () => {
  const sim = simulation(earlyRooms.City2, { x: 897, y: 1255.6 });
  sim.run(10);
  // The source has a platform over this opening. Clicking its volume is the
  // entrance interaction; this test does not invent a passive floor hole.
  const exit = hitInteraction(earlyRooms.City2, { x: 737.5, y: 1220 });
  assert.equal(exit?.id, 'pit-down');
  let approach = createApproach(exit!);
  for (let tick = 0; tick < 200 && approach.status === 'approaching'; tick++) {
    const result = stepApproach(approach, sim.player);
    approach = result.state;
    sim.step(result.input);
  }
  assert.equal(approach.status, 'reached');
  assert.equal(approachReached(sim.player, approach), true);
  assert.deepEqual(earlyRooms.City2.exits.find(item => item.id === 'pit-down')?.destination,
    { roomId: 'Pit', spawn: { x: 810, y: 90 } });
});

test('actual Museum floor permits normal approach to the return door', () => {
  const world = earlyRooms.Museum;
  const sim = simulation(world, { x: 109.2, y: 767 });
  sim.run(10);
  const exit = hitInteraction(world, { x: 617, y: 720 });
  assert.equal(exit?.kind, 'exit');
  let approach = createApproach(exit!);
  for (let tick = 0; tick < 200 && approach.status === 'approaching'; tick++) {
    const result = stepApproach(approach, sim.player);
    approach = result.state;
    sim.step(result.input);
  }
  assert.equal(approach.status, 'reached');
  assert.equal(approachReached(sim.player, approach), true);
  assert.equal(world.exits[0].destination.roomId, 'City2');
  assert.deepEqual(world.exits[0].destination.spawn, { x: 428, y: 1220 });
});
