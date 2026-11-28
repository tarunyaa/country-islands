import test from 'node:test';
import assert from 'node:assert/strict';
import { advancePlayerTimeline, createPlayer, getPointerCue, SOURCE_FPS, stepPlayer, stepPlayerMovement, type Room } from '../src/engine/controller.ts';
import { stepCamera } from '../src/engine/camera.ts';
import { city2 } from '../src/data/city2.ts';
import { containsHitShape, SOURCE_BODY, wallContact } from '../src/engine/collision.ts';

const room: Room = { width: 4000, height: 1600, groundY: 1000, platforms: [], gravity: 1.5 };

test('source clock and initial pointer threshold preserve original tick behavior', () => {
  assert.equal(SOURCE_FPS, 31);
  const player = createPlayer({ x: 500, y: 1000 });
  stepPlayer(player, { x: 560, y: 950, held: true }, room);
  assert.equal(player.x, 500);
  assert.equal(player.vx, 0);
  stepPlayer(player, { x: 561, y: 950, held: true }, room);
  assert.equal(player.animation, 'walk');
  assert.equal(player.maxSpeed, 6);
  assert.equal(player.x, 500, 'leftRight assigns speed after horMove');
  assert.equal(player.vx, 3);
  stepPlayer(player, { x: 561, y: 950, held: true }, room);
  assert.equal(player.x, 504);
  assert.equal(player.vx, 4);
});

test('pointer movement remains latched inside dead zone until crossing player', () => {
  const player = createPlayer({ x: 500, y: 1000 });
  stepPlayer(player, { x: 600, y: 950, held: true }, room);
  stepPlayer(player, { x: 530, y: 950, held: true }, room);
  assert.equal(player.moveDirection, 1);
  stepPlayer(player, { x: player.x - 1, y: 950, held: true }, room);
  assert.equal(player.moveDirection, 0);
});

test('cursor distance determines walk/run and caps source max speed at 20', () => {
  for (const [distance, animation, maxSpeed] of [[150, 'walk', 10], [151, 'run', 151 / 15], [600, 'run', 20]] as const) {
    const player = createPlayer({ x: 500, y: 1000 });
    stepPlayer(player, { x: 500 + distance, y: 950, held: true }, room);
    assert.equal(player.animation, animation);
    assert.equal(player.maxSpeed, maxSpeed);
  }
});

test('jump waits three source timeline ticks and clamps pointer-dependent impulse', () => {
  for (const [height, expectedVelocity] of [[121, -121 / 8 + 1.5], [400, -26 + 1.5]] as const) {
    const player = createPlayer({ x: 500, y: 1000 });
    const input = { x: 500, y: 1000 - height, held: true };
    stepPlayer(player, input, room);
    assert.equal(player.animationLabel, 'jump1');
    assert.equal(player.pendingJump, true);
    for (let i = 0; i < 2; i++) stepPlayer(player, input, room);
    assert.equal(player.y, 1000);
    stepPlayer(player, input, room);
    assert.equal(player.grounded, false);
    assert.equal(player.vy, expectedVelocity);
    assert.equal(player.y, 1000 + expectedVelocity - 1.5);
  }
});

test('air control samples cursor even after release; source previous acceleration still applies', () => {
  const player = createPlayer({ x: 500, y: 700 });
  player.grounded = false;
  player.airControl = true;
  player.acceleration = 2;
  stepPlayer(player, { x: 600, y: 500, held: false }, room);
  assert.equal(player.vx, 7, '100 / 20 plus previous acceleration 2');
  assert.equal(player.x, 507);
  assert.equal(player.acceleration, 0);
});

test('release uses original fast-speed .85 drag and selects skid above 10', () => {
  const player = createPlayer({ x: 500, y: 1000 });
  player.vx = 20;
  player.maxSpeed = 20;
  player.animation = 'run';
  player.animationLabel = 'run';
  stepPlayer(player, { x: 900, y: 950, held: false }, room);
  assert.equal(player.x, 520);
  assert.equal(player.animation, 'skid');
  assert.equal(player.vx, 17);
});

test('one-way platform catches descending feet and permits ascent through underside', () => {
  const platformRoom: Room = { ...room, platforms: [{ x: 400, y: 700, width: 300, oneWay: true }] };
  const falling = createPlayer({ x: 500, y: 680 });
  falling.grounded = false;
  falling.vy = 10;
  stepPlayer(falling, { x: 500, y: 650, held: false }, platformRoom);
  assert.equal(falling.y, 700);
  assert.equal(falling.vy, 0);
  assert.equal(falling.grounded, true);
  assert.equal(falling.animationLabel, 'land1');
  const rising = createPlayer({ x: 500, y: 710 });
  rising.grounded = false;
  rising.vy = -15;
  stepPlayer(rising, { x: 500, y: 650, held: false }, platformRoom);
  assert.equal(rising.y, 695);
  assert.equal(rising.grounded, false);
});

test('walking off a platform enters original falling state and gravity', () => {
  const player = createPlayer({ x: 599, y: 700 });
  player.vx = 6;
  stepPlayer(player, { x: 900, y: 650, held: true }, { ...room, platforms: [{ x: 400, y: 700, width: 200 }] });
  assert.equal(player.animationLabel, 'falling');
  assert.equal(player.grounded, false);
  assert.equal(player.vy, 1.5);
});

test('landing transition finishes before starting a held jump again', () => {
  const player = createPlayer({ x: 500, y: 980 });
  player.grounded = false;
  player.vy = 10;
  stepPlayer(player, { x: 500, y: 500, held: true }, room);
  assert.equal(player.animationLabel, 'land1');
  assert.equal(player.pendingJump, false);
  for (let i = 0; i < 9; i++) stepPlayer(player, { x: 500, y: 500, held: true }, room);
  assert.equal(player.pendingJump, false);
  stepPlayer(player, { x: 500, y: 500, held: true }, room);
  assert.equal(player.animationLabel, 'jump1');
  assert.equal(player.pendingJump, true);
});

test('same fixed input trace produces bit-identical simulation state', () => {
  const run = () => {
    const player = createPlayer({ x: 500, y: 1000 });
    for (let tick = 0; tick < 300; tick++) stepPlayer(player, {
      x: tick < 80 ? 1000 : tick < 180 ? 200 : 600,
      y: tick < 80 ? 950 : 500,
      held: tick < 220,
    }, room);
    return player;
  };
  assert.deepEqual(run(), run());
});

test('strict source maxVSpeed comparison leaves free fall at 28.5 units per tick', () => {
  const player = createPlayer({ x: 500, y: 100 });
  player.grounded = false;
  const deepRoom = { ...room, groundY: 100000 };
  for (let tick = 0; tick < 60; tick++) stepPlayer(player, { x: 500, y: 50, held: false }, deepRoom);
  assert.equal(player.vy, 28.5);
});

test('spinning landing resolves to idle and permits movement again', () => {
  const player = createPlayer({ x: 500, y: 1000 });
  let sawRoll = false;
  for (let tick = 0; tick < 120; tick++) {
    stepPlayer(player, { x: 900, y: 700, held: tick < 8 }, room);
    if (player.animationLabel === 'roll') sawRoll = true;
  }
  assert.equal(sawRoll, true);
  assert.equal(player.animationLabel, 'stand');
  assert.equal(player.grounded, true);
  assert.equal(player.pendingJump, false);
  assert.equal(player.spin, 0);
  stepPlayer(player, { x: player.x + 200, y: 950, held: true }, room);
  assert.equal(player.animationLabel, 'run');
});

test('pointer cue follows original dead rectangle and arrow angle', () => {
  const player = { x: 500, y: 1000 };
  assert.equal(getPointerCue(player, { x: 530, y: 950 }).type, 'none');
  assert.equal(getPointerCue(player, { x: 600, y: 950 }).rotation, 180);
  assert.equal(getPointerCue(player, { x: 400, y: 950 }).rotation, 0);
  assert.equal(getPointerCue(player, { x: 500, y: 800 }).type, 'up');
  assert.equal(getPointerCue(player, { x: 500, y: 1000 }).type, 'down');
  assert.equal(getPointerCue(player, { x: 1500, y: 950 }).baseScale, 700);
});

test('optional edge inset keeps the character inside both viewport boundaries', () => {
  for (const direction of [-1, 1]) {
    const player = createPlayer({ x: direction < 0 ? 25 : room.width - 25, y: 1000 });
    const insetRoom = { ...room, edgeInset: 20 };
    for (let tick = 0; tick < 120; tick++) stepPlayer(player, {
      x: direction < 0 ? -500 : room.width + 500, y: 950, held: true,
    }, insetRoom);
    assert.equal(player.x, direction < 0 ? 20 : room.width - 20);
  }
  const defaultPlayer = createPlayer({ x: 1, y: 1000 });
  for (let tick = 0; tick < 10; tick++) stepPlayer(defaultPlayer, { x: -500, y: 950, held: true }, room);
  assert.equal(defaultPlayer.x, 0, 'default preserves existing zero-inset room behavior');
});

function sourceCityRoom(): Room {
  return { width: city2.width, height: city2.height, groundY: city2.baseGround, gravity: city2.gravity,
    walls: city2.walls, ropes: city2.ropes,
    platforms: city2.platforms.map(platform => ({ ...platform, x: platform.x1, y: platform.y1,
      width: platform.x2 - platform.x1, y2: platform.y2 })) };
}

test('source City2 initial floor contact stays on street rather than falling toward baseGround', () => {
  const player = createPlayer({ x: city2.start.x, y: city2.groundY });
  for (let tick = 0; tick < 60; tick++) stepPlayer(player, { x: player.x, y: player.y - 65, held: false }, sourceCityRoom());
  assert.equal(player.y, 1255.6);
  assert.equal(player.vy, 0);
  assert.equal(player.grounded, true);
  assert.equal(player.animationLabel, 'stand');
  assert.notEqual(player.supportIndex, null);
});

test('filled polygon test excludes empty corners inside a sloped shape bounding box', () => {
  const bounds = { x: 0, y: 0, width: 100, height: 100 };
  const polygon = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 100, y: 90 }, { x: 100, y: 100 }];
  assert.equal(containsHitShape(bounds, polygon, 90, 10), false);
  assert.equal(containsHitShape(bounds, polygon, 50, 45), true);
  assert.equal(containsHitShape(bounds, polygon, 0, 0), true);
});

test('source slope contact projects horizontal speed and computes ground at pre-move x', () => {
  const slopeRoom: Room = { ...room, platforms: [{ x: 400, y: 700, width: 200, y2: 800,
    bounds: { x: 400, y: 680, width: 200, height: 140 },
    polygon: [{ x: 400, y: 680 }, { x: 600, y: 780 }, { x: 600, y: 820 }, { x: 400, y: 720 }] }] };
  const player = createPlayer({ x: 450, y: 725 });
  player.vx = 10; player.maxSpeed = 20;
  stepPlayer(player, { x: 450, y: 660, held: false }, slopeRoom);
  assert.equal(player.x, 458.9, 'source position setter truncates the projected result to integer twips');
  assert.equal(player.y, 725, 'source horMove uses pre-move x to compute ground');
  assert.equal(player.supportIndex, 0);
});

const ropeRoom: Room = { ...room, ropes: [{ id: 'source-rectangle', x: 500, y: 600, width: 20, height: 400 }] };
function airborneAtRope(x = 500) {
  const player = createPlayer({ x, y: 750 });
  player.grounded = false;
  stepPlayer(player, { x, y: 685, held: false }, ropeRoom);
  return player;
}

test('rope catches airborne feet inside original filled clip only, with source 8-unit entry climb', () => {
  const caught = airborneAtRope();
  assert.equal(caught.climbing, true);
  assert.equal(caught.ropeId, 'source-rectangle');
  assert.equal(caught.y, 742);
  assert.equal(caught.vy, 0);
  assert.equal(caught.animationLabel, 'climb');
  const missed = airborneAtRope(511);
  assert.equal(missed.climbing, false, 'no invented grab radius beyond the source shape');
  assert.equal(missed.ropeId, null);
});

test('climb up moves 8, release holds at source animation stop, and climb down moves 12', () => {
  const player = airborneAtRope();
  for (let tick = 0; tick < 3; tick++) stepPlayer(player, { x: 500, y: player.y - 200, held: true }, ropeRoom);
  assert.equal(player.y, 718);
  for (let tick = 0; tick < 10; tick++) stepPlayer(player, { x: 500, y: player.y - 65, held: false }, ropeRoom);
  assert.equal(player.y, 718);
  assert.equal(player.animationTick, 9, 'after passing605, released source timeline continues until611');
  for (let tick = 0; tick < 5; tick++) stepPlayer(player, { x: 500, y: player.y + 100, held: true }, ropeRoom);
  assert.equal(player.y, 778);
  assert.equal(player.animationLabel, 'climbdown');
  for (let tick = 0; tick < 10; tick++) stepPlayer(player, { x: 500, y: player.y - 65, held: false }, ropeRoom);
  assert.equal(player.y, 778);
  assert.equal(player.animationTick, 7, 'climbDown does not restart after source625 stop');
});

test('rope top guard stops ascent and horizontal pointer movement lets go', () => {
  const player = airborneAtRope();
  for (let tick = 0; tick < 60; tick++) stepPlayer(player, { x: 500, y: player.y - 200, held: true }, ropeRoom);
  assert.equal(player.climbing, true);
  assert.ok(player.y > 400 && player.y <= 408, 'strict original y-8 > rope.y-height/2 guard');
  for (let tick = 0; tick < 20; tick++) stepPlayer(player, { x: player.x + 200, y: player.y - 65, held: true }, ropeRoom);
  assert.equal(player.climbing, false);
  assert.equal(player.ropeId, null);
  assert.equal(player.animationLabel, 'falling');
  assert.ok(player.vy > 0);
});

test('source wall uses narrow 5 by 65 body bounds and original 2-unit contact allowance', () => {
  const wall = { x: 600, y: 950, width: 100, height: 100 };
  const contact = wallContact(wall, 549, 1000, 10);
  assert.notEqual(contact, null);
  assert.equal(contact?.x, 600 - (50 - 1) - (SOURCE_BODY.width / 2 - 1));
  assert.equal(contact?.direction, 1);
  assert.equal(wallContact(wall, 540, 1000, 10), null, 'artwork overlap alone does not collide');
  assert.equal(wallContact(wall, 549, 890, 10), null, 'jumping above wall removes body contact');
});

test('wall contact enters source push state and reversing pointer releases it', () => {
  const wallRoom: Room = { ...room, walls: [{ x: 600, y: 950, width: 100, height: 100 }] };
  const player = createPlayer({ x: 540, y: 1000 });
  for (let tick = 0; tick < 20; tick++) stepPlayer(player, { x: 1000, y: 935, held: true }, wallRoom);
  assert.equal(player.pushDirection, 1);
  assert.equal(player.animationLabel, 'push');
  assert.equal(player.vx, 0);
  assert.equal(player.maxSpeed, 6);
  assert.equal(player.x, 600 - (50 - 1) - (SOURCE_BODY.width / 2 - 1));
  for (let tick = 0; tick < 20; tick++) stepPlayer(player, { x: 0, y: 935, held: true }, wallRoom);
  assert.equal(player.pushDirection, 0);
  assert.ok(player.x < 500);
  assert.equal(player.facing, -1);
});

test('actual City2 rope can be reached from street, climbed, held and exited onto the blimp platform', () => {
  const cityRoom = sourceCityRoom();
  const player = createPlayer({ x: city2.ropes[0].x, y: city2.groundY });
  let caught = false;
  for (let tick = 0; tick < 90; tick++) {
    stepPlayer(player, { x: city2.ropes[0].x, y: player.y - 300, held: true }, cityRoom);
    if (player.climbing) caught = true;
  }
  assert.equal(caught, true);
  assert.equal(player.climbing, true);
  assert.ok(player.y > 728 && player.y < 744);
  const heldY = player.y;
  for (let tick = 0; tick < 20; tick++) stepPlayer(player, { x: player.x, y: player.y - 65, held: false }, cityRoom);
  assert.equal(player.y, heldY);
  // Move far enough to leave the narrow rope but remain over its original deck.
  for (let tick = 0; tick < 20 && player.climbing; tick++) stepPlayer(player, { x: player.x + 200, y: player.y - 65, held: true }, cityRoom);
  assert.equal(player.climbing, false);
  for (let tick = 0; tick < 30; tick++) stepPlayer(player, { x: player.x, y: player.y - 65, held: false }, cityRoom);
  assert.equal(player.grounded, true);
  assert.equal(player.y, 758);
});

test('ordinary down arrow ducks on the current surface and holds source frame 596', () => {
  const player = createPlayer({ x: 500, y: 1000 });
  for (let tick = 0; tick < 30; tick++) stepPlayer(player, { x: 500, y: 1100, held: true }, room);
  assert.equal(player.animationLabel, 'duck');
  assert.equal(player.animationTick, 4);
  assert.equal(player.ducking, true);
  assert.equal(player.bodyScaleY, 0.5);
  assert.equal(player.y, 1000);
  assert.equal(player.vx, 0);
  assert.equal(player.dropping, false);
  stepPlayer(player, { x: 500, y: 935, held: false }, room);
  assert.equal(player.bodyScaleY, 1, 'neutral input restores hit._yscale immediately');
  assert.equal(player.ducking, false);
  assert.equal(player.animationLabel, 'duck', 'standing recovery keeps the original duck timeline');
  assert.equal(player.animationTick, 5);
  for (let tick = 0; tick < 5; tick++) stepPlayer(player, { x: 500, y: 935, held: false }, room);
  assert.equal(player.animationLabel, 'stand');
});

test('pressing down during duck recovery restarts the original anticipation', () => {
  const player = createPlayer({ x: 500, y: 1000 });
  for (let tick = 0; tick < 10; tick++) stepPlayer(player, { x: 500, y: 1100, held: true }, room);
  for (let tick = 0; tick < 2; tick++) stepPlayer(player, { x: 500, y: 935, held: false }, room);
  assert.equal(player.animationTick, 6);
  stepPlayerMovement(player, { x: 500, y: 1100, held: true }, room);
  assert.equal(player.animationLabel, 'duck');
  assert.equal(player.animationTick, 0, 'source gotoAndPlay restarts a same-label duck');
  advancePlayerTimeline(player);
  assert.equal(player.animationTick, 1, 'child pose advancement follows the parent movement phase');
});

test('down plus horizontal input starts source duckroll at speed 12 with spin 24', () => {
  for (const direction of [-1, 1]) {
    const player = createPlayer({ x: 1000, y: 1000 });
    stepPlayer(player, { x: player.x + 300 * direction, y: 1100, held: true }, room);
    assert.equal(player.animationLabel, 'duckroll');
    assert.equal(player.vx, 12 * direction);
    assert.equal(player.spin, 24);
    assert.equal(player.rolling, true);
    assert.equal(player.facing, direction);
    const previousX = player.x;
    stepPlayer(player, { x: player.x + 300 * direction, y: 1100, held: true }, room);
    assert.equal(player.x, previousX + 12 * direction, 'rolling skips ordinary horizontal acceleration');
    for (let tick = 0; tick < 45; tick++) stepPlayer(player, { x: player.x + 300 * direction, y: 1100, held: true }, room);
    assert.equal(player.animationTick, 14, 'duckroll holds source457 while down stays held');
    assert.equal(player.rolling, false);
    assert.equal(player.spin, 0);
    for (let tick = 0; tick < 10; tick++) stepPlayer(player, { x: player.x, y: 935, held: false }, room);
    assert.equal(player.animationLabel, 'stand');
    assert.equal(player.bodyScaleY, 1);
  }
});

test('duck halves the hit clip around its own registration without shrinking artwork or width', () => {
  const wall = { x: 600, y: 940, width: 100, height: 10 };
  assert.notEqual(wallContact(wall, 549, 1000, 10, 1), null);
  assert.equal(wallContact(wall, 549, 1000, 10, 0.5), null, 'lower half-height hit box clears a head-level obstacle');
});

test('airborne down input does not fabricate a duck or universal drop permission', () => {
  const player = createPlayer({ x: 500, y: 500 });
  player.grounded = false; player.animation = 'jump'; player.animationLabel = 'falling';
  stepPlayer(player, { x: 500, y: 600, held: true }, room);
  assert.equal(player.animationLabel, 'falling');
  assert.equal(player.ducking, false);
  assert.equal(player.dropping, false);
  assert.equal(player.bodyScaleY, 1);
  assert.equal(player.vy, 1.5);
});

test('drop-through is gated by source canDrop and ignores platformHit until neutral input', () => {
  const upper = { x: 400, y: 700, width: 300, kind: 'platform' as const,
    bounds: { x: 400, y: 669, width: 300, height: 50 } };
  const lower = { ...upper, y: 900, bounds: { ...upper.bounds, y: 869 } };
  const platforms: Room = { ...room, platforms: [upper, lower] };
  const ordinary = createPlayer({ x: 500, y: 700 });
  for (let tick = 0; tick < 15; tick++) stepPlayer(ordinary, { x: 500, y: ordinary.y + 100, held: true }, platforms);
  assert.equal(ordinary.y, 700);
  assert.equal(ordinary.animationLabel, 'duck');
  const enabled = createPlayer({ x: 500, y: 700 });
  enabled.canDrop = true;
  for (let tick = 0; tick < 10; tick++) stepPlayer(enabled, { x: 500, y: enabled.y + 100, held: true }, platforms);
  assert.equal(enabled.dropping, true);
  assert.equal(enabled.ducking, false);
  assert.equal(enabled.bodyScaleY, 1);
  assert.ok(enabled.y > 719);
  assert.equal(enabled.supportIndex, null);
  for (let tick = 0; tick < 30; tick++) stepPlayer(enabled, { x: 500, y: enabled.y - 65, held: false }, platforms);
  assert.equal(enabled.dropping, false);
  assert.equal(enabled.y, 900);
  assert.equal(enabled.grounded, true);
});

test('source groundHit remains solid while canDrop is enabled', () => {
  const solid: Room = { ...room, platforms: [{ x: 400, y: 700, width: 300, kind: 'ground',
    bounds: { x: 400, y: 660, width: 300, height: 80 } }] };
  const player = createPlayer({ x: 500, y: 700 });
  player.canDrop = true;
  for (let tick = 0; tick < 30; tick++) stepPlayer(player, { x: 500, y: 800, held: true }, solid);
  assert.equal(player.dropping, true);
  assert.equal(player.y, 700);
  assert.equal(player.grounded, true);
  assert.equal(player.supportIndex, 0);
});

test('actual source jump capture keeps frame106 impulse after camera and displacement on next parent tick', () => {
  // Observed Ruffle0.8.0 recording, not generated native expectations:
  // evidence/source-city2-jump-v1.json, SHA256
  // 0062e043349213862851cf34c98042751e9ea3691d8489f970a45c9efd4eec2e.
  // Original char source cc47d6..., seq27271..27317. The source callback at
  // tick5457/seq27286..27287 follows camera-post and only writes velocity.
  const observed = [
    { tick: 5455, frame: 103, x: 1348.05, y: 1255.6, vy: 0, pointerY: 990, cameraY: 840 },
    { tick: 5456, frame: 104, x: 1348.05, y: 1255.6, vy: 0, pointerY: 990, cameraY: 840 },
    { tick: 5457, frame: 105, x: 1348.05, y: 1255.6, vy: 0, pointerY: 990, cameraY: 840 },
    { tick: 5458, frame: 106, x: 1347.9, y: 1229.6, vy: -24.5, pointerY: 990, cameraY: 840 },
    { tick: 5459, frame: 107, x: 1347.9, y: 1205.1, vy: -23, pointerY: 990, cameraY: 840 },
    { tick: 5460, frame: 108, x: 1347.9, y: 1182.1, vy: -21.5, pointerY: 990, cameraY: 840 },
    { tick: 5461, frame: 109, x: 1347.9, y: 1160.6, vy: -20, pointerY: 990, cameraY: 838 },
    { tick: 5462, frame: 110, x: 1347.9, y: 1140.6, vy: -18.5, pointerY: 988, cameraY: 831 },
    { tick: 5463, frame: 111, x: 1347.9, y: 1122.1, vy: -17, pointerY: 981, cameraY: 821 },
  ];
  const player = createPlayer({ x: 1348.05, y: 1255.6 });
  player.animationTick = 26 - 3;
  player.maxSpeed = 14.34666666666667;
  player.airControl = true;
  const camera = { x: 1027, y: 840 };
  for (const sample of observed) {
    stepPlayerMovement(player, { x: 1346, y: sample.pointerY, held: true }, sourceCityRoom());
    assert.equal(103 + player.animationTick, sample.frame, `source post-movement pose tick${sample.tick}`);
    assert.equal(player.x, sample.x, `source post-movement x tick${sample.tick}`);
    assert.equal(player.y, sample.y, `source post-movement y tick${sample.tick}`);
    assert.equal(player.vy, sample.vy, `source post-movement vSpeed tick${sample.tick}`);
    stepCamera(camera, player, city2);
    assert.equal(camera.y, sample.cameraY, `source camera-post tick${sample.tick}`);
    advancePlayerTimeline(player);
    if (sample.tick === 5457) {
      assert.equal(player.animationTick, 3, 'child enters original frame106');
      assert.equal(player.y, 1255.6, 'callback must not move feet before the next parent tick');
      assert.equal(player.vy, -26);
      assert.equal(player.vx, -0.10249999999999773, 'actual source callback uses cached relative pointer');
      assert.equal(player.facing, -1);
      assert.equal(player.vy, -26);
      assert.equal(player.vx, -0.10249999999999773, 'callback reads cached mouseX from parent mouseControl');
    }
  }
});

test('child jump impulse keeps pre-movement pointer offsets when the parent moves horizontally', () => {
  const player = createPlayer({ x: 500, y: 1000 });
  player.animation = 'jump'; player.animationLabel = 'jump2';
  player.animationTick = 2; player.pendingJump = true;
  player.vx = 6; player.acceleration = 1; player.maxSpeed = 20;
  stepPlayerMovement(player, { x: 800, y: 700, held: true }, room);
  assert.equal(player.x, 507);
  assert.equal(player.mouseX, 300);
  assert.equal(player.mouseY, -300);
  assert.equal(player.vy, 0, 'parent/camera phase has not run the frame150 callback');
  advancePlayerTimeline(player);
  assert.equal(player.vx, 15, 'use cached300/20 rather than recomputing293/20 after movement');
  assert.equal(player.vy, -26);
  assert.equal(player.x, 507);
  assert.equal(player.y, 1000);
});
