import test from 'node:test';
import assert from 'node:assert/strict';
import type { WorldRoom } from '../src/content/types.ts';
import { adventureRooms } from '../src/content/early/rooms.generated.ts';
import { createPlayer, stepPlayer } from '../src/engine/controller.ts';
import { approachInput, approachReached, cancelApproach, createApproach, findBoundaryExit, hitInteraction,
  interactionSpriteBounds, stepApproach, type InteractionTarget } from '../src/engine/interactions.ts';

const sprite = { src: '/original.svg', width: 40, height: 90, originX: 20, originY: 90 };
const room: WorldRoom = { id: 'test', name: 'Test room', width: 1000, height: 800, groundY: 700, baseGround: 750,
  gravity: 1.5, start: { x: 100, y: 700 }, viewport: { width: 640, height: 480 },
  camera: { panMax: 70, easeDivisor: 4, feetOffsetY: 90, backdropScale: .88 }, layers: [], platforms: [], walls: [], ropes: [], sources: [],
  exits: [{ id: 'right', label: 'Go right', bounds: { x: 850, y: 550, width: 150, height: 200 },
    approach: { x: 1040, y: 700 }, destination: { roomId: 'next', spawn: { x: 30, y: 700 } } }],
  npcs: [{ id: 'guide', name: 'Guide', x: 900, y: 700, sprite, dialogueId: 'hello' }],
  pickups: [{ id: 'coin', itemId: 'coin', x: 900, y: 680, sprite: { ...sprite, width: 20, height: 20, originX: 10, originY: 10 } }] };

function goal(x: number, y: number): InteractionTarget { return { kind: 'npc', id: 'target', target: { x, y }, steerTarget: { x, y } }; }

test('hit selection respects anchored sprite origins and already-transformed world coordinates', () => {
  assert.deepEqual(interactionSpriteBounds(room.npcs[0]), { x: 880, y: 610, width: 40, height: 90 });
  assert.equal(hitInteraction(room, { x: 881, y: 620 })?.id, 'guide');
  assert.equal(hitInteraction(room, { x: 281, y: 620 }), undefined, 'caller must add camera offset before the world query');
  assert.equal(hitInteraction(room, { x: 930, y: 620 })?.kind, 'exit', 'art width is not extended by treating feet as top-left');
});

test('small foreground pickup wins overlapping NPC and broad exit; NPC wins remaining exit overlap', () => {
  assert.equal(hitInteraction(room, { x: 900, y: 680 })?.kind, 'pickup');
  assert.equal(hitInteraction(room, { x: 900, y: 620 })?.kind, 'npc');
  assert.equal(hitInteraction(room, { x: 970, y: 620 })?.kind, 'exit');
  const layered = { ...room, npcs: [...room.npcs, { ...room.npcs[0], id: 'front-guide' }] };
  assert.equal(hitInteraction(layered, { x: 900, y: 620 })?.id, 'front-guide');
});

test('clicking a distant exit creates steering without teleporting or immediately reaching', () => {
  const player = createPlayer({ x: 100, y: 700 });
  const exit = hitInteraction(room, { x: 970, y: 620 })!;
  const approach = createApproach(exit);
  const before = structuredClone(player);
  assert.equal(approachReached(player, approach), false);
  assert.deepEqual(exit.target, { x: 1040, y: 700 });
  assert.deepEqual(exit.steerTarget, { x: 1000, y: 700 });
  const next = stepApproach(approach, player);
  assert.equal(next.status, 'approaching');
  assert.equal(next.input.held, true);
  assert.deepEqual(player, before);
  assert.equal(approach.elapsedTicks, 0, 'state updates are pure');
  assert.equal(exit.target.x, 1040, 'retain the authored marker beyond the room');
  assert.equal(exit.steerTarget.x, 1000, 'steer toward the reachable room boundary');
});

test('reach requires strict forty-unit proximity and rest, not an airborne apex or roll', () => {
  const player = createPlayer({ x: 500, y: 700 });
  assert.equal(approachReached(player, goal(540, 700)), false);
  assert.equal(approachReached(player, goal(539, 700)), true);
  player.vx = .05;
  assert.equal(approachReached(player, goal(539, 700)), false);
  player.vx = 0; player.grounded = false;
  assert.equal(approachReached(player, goal(500, 700)), false);
  player.climbing = true; player.animation = 'climb';
  assert.equal(approachReached(player, goal(500, 700)), true);
  player.rolling = true;
  assert.equal(approachReached(player, goal(500, 700)), false);
  player.rolling = false; player.climbing = false; player.grounded = true; player.animation = 'land';
  assert.equal(approachReached(player, goal(500, 700)), false, 'land pose still has source jump charState until its callback');
});

test('vertical steering includes the exact forty-unit boundary that has not yet reached', () => {
  const player = createPlayer({ x: 500, y: 700 });
  assert.equal(approachReached(player, goal(500, 660)), false);
  assert.equal(approachInput(player, goal(500, 660)).held, true);
  assert.ok(approachInput(player, goal(500, 660)).y < player.y - 120);
  player.climbing = true;
  assert.ok(approachInput(player, goal(500, 740)).y > player.y);
});

test('target selection and approach state do not retain mutable content geometry', () => {
  const picked = hitInteraction(room, { x: 900, y: 620 })!;
  assert.deepEqual(picked.target, { x: 900, y: 700 });
  const approach = createApproach(picked);
  picked.target.x = 100;
  picked.steerTarget.y = 100;
  assert.equal(approach.target.target.x, 900);
  assert.equal(approach.target.steerTarget.y, 700);
});

test('Pit go-up can activate at rest inside its exit volume while still holding the rope', () => {
  const pit = { ...room, exits: [{ ...room.exits[0], id: 'up', approach: { x: 500, y: -100 },
    bounds: { x: 460, y: 0, width: 80, height: 150 } }], npcs: [], pickups: [] };
  const exit = hitInteraction(pit, { x: 500, y: 70 })!;
  const player = createPlayer({ x: 500, y: 70 });
  player.grounded = false; player.climbing = true; player.animation = 'climb';
  assert.equal(approachReached(player, exit), true);
  player.vy = -8;
  assert.equal(approachReached(player, exit), false);
});

test('approach input crosses the ordinary mouse dead zone and requests higher routes only nearby', () => {
  const player = createPlayer({ x: 500, y: 700 });
  assert.equal(approachInput(player, goal(550, 700)).x, 561);
  assert.equal(approachInput(player, goal(550, 700)).y, 635);
  assert.ok(approachInput(player, goal(550, 500)).y < player.y - 120);
  assert.equal(approachInput(player, goal(900, 500)).y, 635, 'walk near a higher target before jumping');
  player.climbing = true; player.grounded = false;
  assert.equal(approachInput(player, goal(500, 760)).y, 780);
});

test('the approach driver reaches a same-floor target through the real controller and settles before action', () => {
  const player = createPlayer({ x: 100, y: 700 });
  let state = createApproach(goal(500, 700));
  let movingNearTarget = false;
  for (let tick = 0; tick < 300 && state.status === 'approaching'; tick++) {
    const next = stepApproach(state, player); state = next.state;
    if (Math.abs(player.x - 500) < 40 && player.vx !== 0) {
      movingNearTarget = true;
      assert.equal(next.status, 'approaching');
      assert.equal(next.input.held, false);
    }
    if (state.status === 'approaching') stepPlayer(player, next.input,
      { width: room.width, height: room.height, groundY: 700, platforms: [] });
  }
  assert.equal(movingNearTarget, true);
  assert.equal(state.status, 'reached');
  assert.equal(player.vx, 0);
  assert.ok(Math.abs(player.x - 500) < 40);
});

test('manual input cancellation and blocked targets stop synthetic held input', () => {
  const player = createPlayer({ x: 100, y: 700 });
  const cancelled = cancelApproach(createApproach(goal(500, 700)));
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(stepApproach(cancelled, player).input.held, false);
  let state = createApproach(goal(500, 700), { stallLimitTicks: 3, timeoutTicks: 100 });
  for (let tick = 0; tick < 4; tick++) state = stepApproach(state, player).state;
  assert.equal(state.status, 'blocked');
  assert.equal(state.reason, 'no-progress');
  assert.equal(stepApproach(state, player).input.held, false);
  let timed = createApproach(goal(500, 700), { stallLimitTicks: 20, timeoutTicks: 3 });
  for (let tick = 0; tick < 3; tick++) { player.x += 1; timed = stepApproach(timed, player).state; }
  assert.equal(timed.reason, 'timeout');
});

test('a large fall crosses the bottom exit even when next feet skip its activation volume', () => {
  const pitExit = { ...room.exits[0], id: 'pit', bounds: { x: 480, y: 760, width: 40, height: 150 } };
  const boundaryRoom = { ...room, exits: [pitExit] };
  assert.equal(findBoundaryExit(boundaryRoom, { x: 500, y: 790 }, { x: 500, y: 950 })?.id, 'pit');
  assert.equal(findBoundaryExit(boundaryRoom, { x: 550, y: 790 }, { x: 550, y: 950 }), undefined);
  assert.equal(findBoundaryExit(boundaryRoom, { x: 500, y: 790 }, { x: 500, y: 799 }), undefined);
});

test('only outward edge traversal triggers side/top exits; clamped side arrival counts once', () => {
  const exits = [
    { ...room.exits[0], id: 'left', bounds: { x: -20, y: 650, width: 40, height: 100 } },
    { ...room.exits[0], id: 'right', bounds: { x: 980, y: 650, width: 40, height: 100 } },
    { ...room.exits[0], id: 'up', bounds: { x: 450, y: -20, width: 100, height: 40 } },
  ];
  const boundaryRoom = { ...room, exits };
  assert.equal(findBoundaryExit(boundaryRoom, { x: 5, y: 700 }, { x: 0, y: 700 })?.id, 'left');
  assert.equal(findBoundaryExit(boundaryRoom, { x: 995, y: 700 }, { x: 1000, y: 700 })?.id, 'right');
  assert.equal(findBoundaryExit(boundaryRoom, { x: 500, y: 5 }, { x: 500, y: -10 })?.id, 'up');
  assert.equal(findBoundaryExit(boundaryRoom, { x: 0, y: 700 }, { x: 0, y: 700 }), undefined);
  assert.equal(findBoundaryExit(boundaryRoom, { x: 0, y: 700 }, { x: 5, y: 700 }), undefined);
  assert.equal(findBoundaryExit(boundaryRoom, { x: 1005, y: 700 }, { x: 995, y: 700 }), undefined);
});

test('interior doors and a different edge volume cannot catch unrelated boundary crossing', () => {
  const interior = { ...room.exits[0], id: 'door', bounds: { x: 450, y: 600, width: 100, height: 100 } };
  assert.equal(findBoundaryExit({ ...room, exits: [interior] }, { x: 500, y: 650 }, { x: 500, y: 850 }), undefined);
  const left = { ...interior, id: 'left', bounds: { x: -20, y: 650, width: 80, height: 100 } };
  assert.equal(findBoundaryExit({ ...room, exits: [left] }, { x: 20, y: 700 }, { x: 100, y: 850 }), undefined);
});

test('diagonal traversal selects the first valid world-edge intersection', () => {
  const right = { ...room.exits[0], id: 'right', bounds: { x: 980, y: 720, width: 40, height: 80 } };
  const bottom = { ...room.exits[0], id: 'bottom', bounds: { x: 900, y: 780, width: 200, height: 40 } };
  assert.equal(findBoundaryExit({ ...room, exits: [bottom, right] }, { x: 900, y: 700 }, { x: 1200, y: 850 })?.id, 'right');
});

test('City2 street crossing tolerates its one-unit exit-volume gap but not a gap over two units', () => {
  // Exact source values used by content/early/index.ts: feet1255.6, exit bottom1254.6.
  const east = { ...room.exits[0], id: 'village-east',
    bounds: { x: 2996.95555, y: 1128.60055, width: 429.8889, height: 125.99945 },
    destination: { roomId: 'Jamestown', spawn: { x: 30, y: 800 } } };
  const city = { ...room, width: 3150, height: 1320, exits: [east] };
  const crossed = findBoundaryExit(city, { x: 3145, y: 1255.6 }, { x: 3150, y: 1255.6 });
  assert.equal(crossed?.destination.roomId, 'Jamestown');
  assert.equal(findBoundaryExit(city, { x: 3145, y: 1256.7 }, { x: 3150, y: 1256.7 }), undefined,
    'feet more than two world units outside the authored volume must not activate it');
});

test('Jamestown source floor crosses the left exit volume back to City2', () => {
  const village = adventureRooms['Early/Jamestown'];
  assert.equal(village.groundY, 807);
  const crossed = findBoundaryExit(village, { x: 5, y: village.groundY }, { x: 0, y: village.groundY });
  assert.equal(crossed?.id, 'jamestown-to-main-street');
  assert.equal(crossed?.destination.roomId, 'Early/City2');
});
