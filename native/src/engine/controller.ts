/**
 * Bounded native translation of char.swf's ordinary, mouse-controlled AS2 path.
 * One call is one original SWF tick (31 Hz), not a requestAnimationFrame delta.
 * Positions are the character registration point (feet), in room coordinates.
 */
import { containsHitShape, wallContact, type Bounds, type Wall, type Point } from './collision.ts';
import { canClimbUp, ropeAtFoot, ropeXAtY, SOURCE_CLIMB_SPEED, type Rope } from './climb.ts';
import { quantizeAvm1Position } from './quantization.ts';
export type { Bounds, Wall, Rope, Point };
export const SOURCE_FPS = 31;

export const MOVEMENT = Object.freeze({
  walkMaxSpeed: 6,
  runMaxSpeed: 20,
  highAcceleration: 1,
  lowAcceleration: 0.5,
  drag: 0.7,
  gravity: 1.5,
  maxVerticalSpeed: 30,
  highJump: -26,
  minimumJump: -12,
  skidSpeed: 10,
  takeoffDelay: 3,
  pointerDeadZone: 60,
});

export interface PlayerInput {
  /** Pointer position in original room units, with camera offset removed. */
  x: number;
  y: number;
  held: boolean;
}

export interface Platform {
  id?: string;
  /** groundHit accepts dropping; platformHit rejects it. */
  kind?: 'ground' | 'platform';
  x: number;
  y: number;
  width: number;
  height?: number;
  oneWay?: boolean;
  /** Optional right endpoint for the original sloped platform segments. */
  y2?: number;
  friction?: number;
  bounds?: Bounds;
  polygon?: readonly Point[];
}

export interface Room {
  width: number;
  height: number;
  groundY: number;
  platforms: readonly Platform[];
  gravity?: number;
  /** Native experiment boundary margin; original exits are not implemented. */
  edgeInset?: number;
  ropes?: readonly Rope[];
  walls?: readonly Wall[];
}

export type PlayerAnimation = 'idle' | 'walk' | 'run' | 'skid' | 'jump' | 'land' | 'climb' | 'push' | 'duck';
export type AnimationLabel = 'stand' | 'walk' | 'run' | 'skid' | 'jump1' | 'jump2'
  | 'falling' | 'land1' | 'land2' | 'roll' | 'climb' | 'climbdown' | 'push' | 'duck' | 'duckroll';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  animation: PlayerAnimation;
  /** Original sprite 464 label, consumed directly by the extracted timeline. */
  animationLabel: AnimationLabel;
  animationTick: number;
  grounded: boolean;
  rotation: number;
  spin: number;
  acceleration: number;
  maxSpeed: number;
  moveDirection: -1 | 0 | 1;
  upHeld: boolean;
  airControl: boolean;
  pendingJump: boolean;
  drag: number;
  climbing: boolean;
  ropeId: string | null;
  downHeld: boolean;
  supportIndex: number | null;
  pushDirection: -1 | 0 | 1;
  initialized: boolean;
  ducking: boolean;
  rolling: boolean;
  dropping: boolean;
  /** Source script flag. It is not enabled by ordinary City2. */
  canDrop: boolean;
  bodyScaleY: number;
  /** mouseControl's cached pre-movement relative pointer, used by frame actions. */
  mouseX: number;
  mouseY: number;
}

export function createPlayer(position: { x: number; y: number }): PlayerState {
  return {
    ...position, vx: 0, vy: 0, facing: 1,
    animation: 'idle', animationLabel: 'stand', animationTick: 0,
    grounded: true, rotation: 0, spin: 0,
    acceleration: 0, maxSpeed: MOVEMENT.walkMaxSpeed,
    moveDirection: 0, upHeld: false, airControl: false,
    pendingJump: false, drag: MOVEMENT.drag,
    climbing: false, ropeId: null, downHeld: false,
    supportIndex: null, pushDirection: 0,
    initialized: false,
    ducking: false, rolling: false, dropping: false, canDrop: false, bodyScaleY: 1,
    mouseX: 0, mouseY: 0,
  };
}

export interface PointerCue {
  type: 'none' | 'up' | 'down' | 'side';
  /** Original pointer symbol points left at rotation 0. */
  rotation: number;
  baseScale: number;
}

/** Direct thresholds/angle/scale from PointerView.updateDirectionalBasedOnDistanceFromChar. */
export function getPointerCue(player: Pick<PlayerState, 'x' | 'y'>, input: Pick<PlayerInput, 'x' | 'y'>): PointerCue {
  const dx = input.x - player.x;
  const dy = input.y - player.y;
  const angle = Math.atan2(-(dy + 50), -dx) * 180 / Math.PI;
  const baseScale = Math.min(700, Math.hypot(dx, dy + 65));
  if (dx < 60 && dx > -60 && dy < -10 && dy > -120) return { type: 'none', rotation: angle, baseScale };
  if (dy < -120) return { type: 'up', rotation: angle, baseScale };
  if (dy > -10) return { type: 'down', rotation: angle, baseScale };
  return { type: 'side', rotation: dx >= 0 ? 180 : 0, baseScale };
}

function animate(player: PlayerState, animation: PlayerAnimation, label: AnimationLabel) {
  if (player.animationLabel !== label) {
    player.animation = animation;
    player.animationLabel = label;
    player.animationTick = 0;
  }
}

function isTransition(player: PlayerState) {
  return player.pendingJump || player.animation === 'land';
}

function platformY(platform: Platform, x: number) {
  return platform.y + ((platform.y2 ?? platform.y) - platform.y) * (x - platform.x) / platform.width;
}

function supportBelow(room: Room, x: number, previousY: number, previousSupport: number | null, previousX: number, dropping: boolean) {
  let ground = room.groundY;
  let drag: number = MOVEMENT.drag;
  let supportIndex: number | null = null;
  for (const [index, platform] of room.platforms.entries()) {
    if (dropping && platform.kind !== 'ground') continue;
    if (platform.bounds) {
      // Source hitTests records currentHit after movement. horMove on the next
      // tick computes its line at the pre-move x, even when walking off an edge.
      if (index === previousSupport) {
        ground = platformY(platform, previousX);
        drag = platform.friction ?? MOVEMENT.drag;
        supportIndex = index;
      }
      continue;
    }
    if (x < platform.x || x > platform.x + platform.width) continue;
    const y = platformY(platform, x);
    // The source tests the feet against a hit region. This bounded replacement
    // only catches descending feet, including its 10-unit landing tolerance.
    if (y >= previousY - 10 && y < ground) {
      ground = y;
      drag = platform.friction ?? MOVEMENT.drag;
      supportIndex = index;
    }
  }
  return { ground, drag, supportIndex };
}

function climb(player: PlayerState, rope: Rope, down = false) {
  const wasAirborne = !player.grounded && !player.climbing;
  animate(player, 'climb', down ? 'climbdown' : 'climb');
  player.climbing = true;
  player.pendingJump = false;
  if (wasAirborne || Math.abs(player.spin) > 1) player.vx = 0;
  player.grounded = false;
  player.supportIndex = null;
  player.vy = 0;
  player.spin = 0;
  player.rolling = false;
  player.dropping = false;
  if (down) player.y += SOURCE_CLIMB_SPEED * 1.5;
  else if (canClimbUp(rope, player.y)) player.y -= SOURCE_CLIMB_SPEED;
}

function stepClimbTimeline(player: PlayerState) {
  if (player.animation === 'duck') {
    const stop = player.animationLabel === 'duckroll' ? 14 : 4;
    if (player.animationTick !== stop || (!player.upHeld && !player.downHeld && Math.abs(player.spin) < 24)) player.animationTick += 1;
  } else if (player.animationLabel === 'climb') {
    // Source602 enters climb, stops605/611, then617 goes back to605/play.
    const frame = player.animationTick < 16 ? 602 + player.animationTick : 605 + (player.animationTick - 16) % 13;
    if ((frame !== 605 && frame !== 611) || player.upHeld) player.animationTick += 1;
  } else if (player.animationLabel === 'climbdown') {
    // climbDown does not call avatar.play(); its timeline stops at source625.
    player.animationTick = Math.min(7, player.animationTick + 1);
  } else player.animationTick += 1;
}

function duck(player: PlayerState) {
  player.bodyScaleY = 0.5;
  player.climbing = false;
  if (!player.ducking) {
    player.ducking = true;
    player.pendingJump = false;
    // Source gotoAndPlay restarts even if a released duck is recovering.
    player.animationTick = 0;
    if (player.moveDirection || player.spin !== 0) {
      player.rolling = true;
      animate(player, 'duck', 'duckroll');
      player.spin = 24;
      if (Math.abs(player.vx) < 12 && player.moveDirection) player.vx = 12 * player.moveDirection;
    } else animate(player, 'duck', 'duck');
  }
  if (Math.abs(player.spin) < 12) {
    player.acceleration = 0;
    player.vx *= player.drag;
  }
}

/** hitTests follows playerMovement in char.swf frame8. */
function postMovementHits(player: PlayerState, input: PlayerInput, room: Room) {
  const previousSurface = player.supportIndex === null ? undefined : room.platforms[player.supportIndex];
  if (previousSurface?.bounds && !containsHitShape(previousSurface.bounds, previousSurface.polygon, player.x, player.y)) player.supportIndex = null;
  for (const [index, platform] of room.platforms.entries()) {
    if (platform.bounds && player.vy >= 0 && (!player.dropping || platform.kind === 'ground')
      && containsHitShape(platform.bounds, platform.polygon, player.x, player.y)) player.supportIndex = index;
  }
  let wallStillOverlaps = false;
  for (const wall of room.walls ?? []) {
    const contact = wallContact(wall, player.x, player.y, player.vx, player.bodyScaleY);
    if (!contact) continue;
    wallStillOverlaps = true;
    if (contact.direction) {
      player.x = contact.x;
      player.pushDirection = contact.direction;
      player.vx = player.acceleration = 0;
    }
  }
  if (!wallStillOverlaps) player.pushDirection = 0;

  const rope = ropeAtFoot(room.ropes ?? [], player.x, player.y);
  if (!rope) {
    if (player.climbing) {
      player.climbing = false;
      animate(player, 'jump', 'falling');
    }
    player.ropeId = null;
    return;
  }
  const isAirborne = !player.grounded && !player.climbing;
  const rolling = player.grounded && Math.abs(player.spin) > 1;
  if (!(isAirborne || rolling || player.upHeld || player.downHeld || rope.rotation)) return;
  player.ropeId = rope.id;
  const climbX = ropeXAtY(rope, player.y);
  player.rotation = -(rope.rotation ?? 0) / player.facing;
  if (player.upHeld || player.downHeld || rope.rotation) player.x += (climbX - player.x) / 4;
  if (isAirborne && !rope.base) {
    climb(player, rope);
    player.x = climbX;
  } else if (rolling) {
    climb(player, rope, true);
    player.x = climbX;
  }
}

function roll(player: PlayerState) {
  // char.roll(), including the Flash _rotation range.
  if (player.spin < -1) {
    player.spin = player.rotation < 0 && player.rotation > -45
      ? Math.round(player.rotation / 2) : -24 * 1.2;
  } else if (player.spin > 1) {
    player.spin = player.rotation > 0 && player.rotation < 45
      ? Math.round(player.rotation / 2) : 24 * 1.2;
  } else {
    player.spin = 0;
    player.rolling = false;
    player.rotation = Math.abs(player.rotation) > 0.1 ? player.rotation * 0.75 : 0;
  }
}

/** Parent enterFrame phase: movement, then hitTests. Child timelines run later. */
export function stepPlayerMovement(player: PlayerState, input: PlayerInput, room: Room): PlayerState {
  // Original init hitTests establishes a floor contact before the first tick.
  if (!player.initialized) {
    for (const [index, platform] of room.platforms.entries()) {
      if (platform.bounds && player.vy >= 0 && containsHitShape(platform.bounds, platform.polygon, player.x, player.y)) player.supportIndex = index;
    }
    player.initialized = true;
  }
  // Timeline stop callbacks set charState=null at the end of land/skid.
  const transitionEnded = (player.animationLabel === 'land1' && player.animationTick >= 10)
    || (player.animationLabel === 'land2' && player.animationTick >= 11)
    || (player.animationLabel === 'skid' && player.animationTick >= 25)
    || (player.animationLabel === 'duck' && player.animationTick >= 9)
    || (player.animationLabel === 'duckroll' && player.animationTick >= 18);
  if (player.animationLabel === 'duckroll' && player.animationTick >= 18) player.rolling = false;
  if (transitionEnded) animate(player, 'idle', 'stand');

  // mouseControl() happens before horMove(). Sticky left/right controls keep
  // moving inside the 60-unit initial dead zone, until the pointer crosses feet.
  const dx = input.x - player.x;
  const dy = input.y - player.y;
  player.mouseX = dx;
  player.mouseY = dy;
  if (input.held) player.airControl = true;
  const cue = getPointerCue(player, input);
  const horizontalAllowed = !player.climbing || cue.rotation === 0 || Math.abs(cue.rotation) === 180;
  if (input.held && horizontalAllowed && (dx < -60 || (player.moveDirection === -1 && dx < 0))) player.moveDirection = -1;
  else if (input.held && horizontalAllowed && (dx > 60 || (player.moveDirection === 1 && dx > 0))) player.moveDirection = 1;
  else player.moveDirection = 0;
  player.upHeld = input.held && (dy < -120 || (player.upHeld && dy < -65 && Math.abs(dx) < 60));
  player.downHeld = input.held && !player.upHeld && (dy > -10 || (player.downHeld && dy > -65 && Math.abs(dx) < 60));
  if (player.moveDirection) {
    if (player.pushDirection && player.moveDirection !== player.pushDirection) player.pushDirection = 0;
    player.maxSpeed = player.pushDirection ? 6 : Math.min(20, Math.max(6, Math.abs(dx / 15)));
  }

  if (!player.grounded && !player.climbing && player.airControl && !player.pushDirection) {
    player.maxSpeed = MOVEMENT.runMaxSpeed;
    player.vx = dx / 20;
  }

  // horMove(): this is the PREVIOUS tick's acceleration. leftRight()/halted()
  // assign the next acceleration only after moving and resolving the vertical.
  if (!player.rolling) player.vx += player.acceleration;
  if (Math.abs(player.vx) < 0.1) player.vx = 0;
  else if (Math.abs(player.vx) >= player.maxSpeed) player.vx = Math.sign(player.vx) * player.maxSpeed;
  const previousX = player.x;
  const surface = player.supportIndex === null ? undefined : room.platforms[player.supportIndex];
  const slopeCosine = surface ? Math.cos(Math.atan(((surface.y2 ?? surface.y) - surface.y) / surface.width)) : 1;
  player.x = quantizeAvm1Position(player.x + player.vx * slopeCosine);
  const edgeInset = Math.min(room.width / 2, Math.max(0, room.edgeInset ?? 0));
  if (player.x < edgeInset || player.x > room.width - edgeInset) {
    // The experiment has bounded room edges rather than original exit triggers.
    player.x = Math.max(edgeInset, Math.min(room.width - edgeInset, player.x));
    player.vx = 0;
  }

  player.rotation = ((player.rotation - player.spin + 180) % 360 + 360) % 360 - 180;
  const previousY = player.y;
  player.y += player.vy;
  const { ground, drag, supportIndex } = supportBelow(room, player.x, previousY, player.supportIndex, previousX, player.dropping);
  const wasGrounded = player.grounded;
  // Source verMove() looks one vSpeed ahead after adding vSpeed. Keep its
  // characteristic early snap; replacing it with generic integration drifts.
  if (player.climbing) {
    // Source playerMovement calls roll(), without verMove(), while climbing.
    player.y = previousY;
    roll(player);
  } else if (player.y + player.vy < ground - 10 || player.vy < 0) {
    player.rolling = false;
    if (wasGrounded && !player.pendingJump) {
      player.grounded = false;
      player.supportIndex = null;
      animate(player, 'jump', 'falling');
      player.maxSpeed = Math.abs(player.vx) > 6 ? Math.abs(player.vx) : 6;
    }
    const gravity = room.gravity ?? MOVEMENT.gravity;
    if (player.vy + gravity < MOVEMENT.maxVerticalSpeed) player.vy += gravity;
    if (player.vy < -MOVEMENT.maxVerticalSpeed - 8) player.vy = -MOVEMENT.maxVerticalSpeed - 8;
  } else {
    player.grounded = true;
    player.y = ground;
    player.vy = 0;
    player.drag = drag;
    player.supportIndex = supportIndex;
    if (!wasGrounded) {
      const rolling = (player.rotation < 0 && player.spin > 1) || (player.rotation > 0 && player.spin < -1);
      player.rolling = rolling;
      animate(player, 'land', rolling ? 'roll' : Math.abs(player.vx) > 4 ? 'land2' : 'land1');
    }
    roll(player);
    if (player.animationLabel === 'roll' && player.spin === 0 && Math.abs(player.rotation) < 1) animate(player, 'idle', 'stand');
  }

  // up() enters the appropriate anticipation timeline; it does not jump yet.
  const currentRope = room.ropes?.find(rope => rope.id === player.ropeId);
  if (player.upHeld && currentRope) climb(player, currentRope);
  else if (player.downHeld && currentRope && !currentRope.base) climb(player, currentRope, true);
  else if (player.downHeld && player.canDrop) {
    player.dropping = true;
    player.supportIndex = null;
  } else if (player.downHeld && (player.grounded || player.climbing)) duck(player);
  else if (player.upHeld && player.grounded && !isTransition(player) && Math.abs(player.rotation) < 10) {
    animate(player, 'jump', player.moveDirection ? 'jump2' : 'jump1');
    player.pendingJump = true;
  }
  if (!player.upHeld && !player.downHeld) {
    player.bodyScaleY = 1;
    player.dropping = false;
    player.ducking = false;
  }

  // leftRight()/halted() determine the next frame's acceleration, animation,
  // and release friction. Airborne drag is deliberately absent in the source.
  if (player.moveDirection) {
    if (player.animation === 'duck' && player.grounded) player.facing = player.moveDirection;
    else player.acceleration = (player.grounded || player.climbing ? 1 : 2) * player.moveDirection;
    if (player.grounded && !isTransition(player) && player.animation !== 'duck') {
      player.facing = player.moveDirection;
      if (Math.abs(player.vx) < 3) player.vx = 3 * player.moveDirection;
      if (player.vx * player.moveDirection < 0) player.vx *= player.drag;
      if (player.pushDirection) {
        player.acceleration = 0.5 * player.moveDirection;
        animate(player, 'push', 'push');
      } else animate(player, player.maxSpeed > 10 ? 'run' : 'walk', player.maxSpeed > 10 ? 'run' : 'walk');
    }
  } else {
    player.acceleration = 0;
    if (player.grounded && !isTransition(player) && player.animation !== 'duck') {
      if (Math.abs(player.vx) > MOVEMENT.skidSpeed && player.animation !== 'skid') animate(player, 'skid', 'skid');
      else if (player.animation !== 'skid') animate(player, 'idle', 'stand');
    }
    if ((player.grounded || player.climbing) && !player.ducking) player.vx *= Math.abs(player.vx) > 6 ? player.drag + (1 - player.drag) / 2 : player.drag;
  }
  postMovementHits(player, input, room);
  return player;
}

/**
 * Child frame phase, after the parent camera. Actual Ruffle 0.8.0 capture shows
 * frame106's jump callback here, setting velocity without moving the feet.
 * The next parent tick consumes that impulse. Cache mouseControl coordinates;
 * camera movement and horizontal motion must not change this callback's input.
 */
export function advancePlayerTimeline(player: PlayerState): PlayerState {
  stepClimbTimeline(player);
  if (player.pendingJump && player.animationTick >= MOVEMENT.takeoffDelay) {
    player.pendingJump = false;
    player.grounded = false;
    player.vy = Math.max(MOVEMENT.highJump, Math.min(MOVEMENT.minimumJump, player.mouseY / 8));
    player.vx = player.mouseX / 20;
    if (player.vx) player.facing = player.vx < 0 ? -1 : 1;
    player.spin = Math.abs(player.vx) >= 12 ? 24 : Math.abs(player.vx) > 4 ? 12 : 0;
  }
  return player;
}

/** Full source-frame convenience; integrations needing camera phases split it. */
export function stepPlayer(player: PlayerState, input: PlayerInput, room: Room): PlayerState {
  stepPlayerMovement(player, input, room);
  return advancePlayerTimeline(player);
}
