import type { RoomExit, WorldNpc, WorldPickup, WorldProp, WorldRoom } from '../content/types.ts';
import type { Bounds, PlayerInput, PlayerState, Point } from './controller.ts';
import { containsPoint } from './collision.ts';

export type InteractionTarget = {
  kind: 'exit' | 'npc' | 'pickup' | 'prop';
  id: string;
  /** Authored world point, retained for provenance and application actions. */
  target: Point;
  /** Reachable steering point; authored exit markers may lie beyond the room. */
  steerTarget: Point;
  activationBounds?: Bounds;
};

export type ApproachPlayer = Pick<PlayerState,
  'x' | 'y' | 'vx' | 'vy' | 'grounded' | 'climbing' | 'rolling' | 'pendingJump' | 'animation'>;
export type ApproachStatus = 'approaching' | 'reached' | 'blocked' | 'cancelled';
export interface ApproachState {
  target: InteractionTarget;
  status: ApproachStatus;
  elapsedTicks: number;
  stalledTicks: number;
  bestDistance: number;
  timeoutTicks: number;
  stallLimitTicks: number;
  reason?: 'timeout' | 'no-progress' | 'manual-input';
}
export interface ApproachResult { state: ApproachState; status: ApproachStatus; input: PlayerInput }

/** Sprite x/y is its registration point, not its exported bitmap's top left. */
export function interactionSpriteBounds(entity: WorldNpc | WorldPickup | WorldProp): Bounds {
  return { x: entity.x - entity.sprite.originX, y: entity.y - entity.sprite.originY,
    width: entity.sprite.width, height: entity.sprite.height };
}

const clamp = (value: number, maximum: number) => Math.max(0, Math.min(maximum, value));
// Authored exit art can end just above the feet surface (City2 differs by 1).
// This allowance belongs only to native boundary activation, never collisions.
export const BOUNDARY_EXIT_TOLERANCE = 2;
function target(kind: InteractionTarget['kind'], id: string, point: Point,
  room: WorldRoom, activationBounds?: Bounds, approach?: Point): InteractionTarget {
  return { kind, id, target: { x: point.x, y: point.y },
    steerTarget: kind === 'exit' ? { x: clamp(point.x, room.width), y: clamp(point.y, room.height) }
      : { x: approach?.x ?? point.x, y: approach?.y ?? point.y },
    ...(activationBounds ? { activationBounds: { ...activationBounds } } : {}) };
}

/** Pickups, props, then NPCs win broad exit zones; later art wins ties. */
export function hitInteraction(room: WorldRoom, point: Point): InteractionTarget | undefined {
  for (let index = room.pickups.length - 1; index >= 0; index--) {
    const pickup = room.pickups[index];
    if (containsPoint(interactionSpriteBounds(pickup), point.x, point.y))
      return target('pickup', pickup.id, pickup, room);
  }
  const props = room.props ?? [];
  for (let index = props.length - 1; index >= 0; index--) {
    const prop = props[index];
    if (containsPoint(interactionSpriteBounds(prop), point.x, point.y))
      return target('prop', prop.id, prop, room, undefined, prop.approach);
  }
  for (let index = room.npcs.length - 1; index >= 0; index--) {
    const npc = room.npcs[index];
    if (containsPoint(interactionSpriteBounds(npc), point.x, point.y))
      return target('npc', npc.id, npc, room, undefined, npc.approach);
  }
  for (let index = room.exits.length - 1; index >= 0; index--) {
    const exit = room.exits[index];
    if (containsPoint(exit.bounds, point.x, point.y))
      return target('exit', exit.id, exit.approach, room, exit.bounds);
  }
  return undefined;
}

function copyTarget(value: InteractionTarget): InteractionTarget {
  return { ...value, target: { ...value.target }, steerTarget: { ...value.steerTarget },
    ...(value.activationBounds ? { activationBounds: { ...value.activationBounds } } : {}) };
}

/** Outward feet traversal through authored room-edge activation volumes. */
export function findBoundaryExit(room: WorldRoom, previousFeet: Point, nextFeet: Point): RoomExit | undefined {
  type Edge = 'left' | 'right' | 'top' | 'bottom';
  const crossings: { t: number; point: Point; edge: Edge }[] = [];
  const dx = nextFeet.x - previousFeet.x, dy = nextFeet.y - previousFeet.y;
  function crossing(t: number, point: Point, edge: Edge) {
    if (Number.isFinite(t) && t >= 0 && t <= 1 && point.x >= 0 && point.x <= room.width
      && point.y >= 0 && point.y <= room.height) crossings.push({ t, point, edge });
  }
  if ((previousFeet.x > 0 && nextFeet.x <= 0) || (previousFeet.x === 0 && nextFeet.x < 0)) {
    const t = -previousFeet.x / dx;
    crossing(t, { x: 0, y: previousFeet.y + dy * t }, 'left');
  }
  if ((previousFeet.x < room.width && nextFeet.x >= room.width) || (previousFeet.x === room.width && nextFeet.x > room.width)) {
    const t = (room.width - previousFeet.x) / dx;
    crossing(t, { x: room.width, y: previousFeet.y + dy * t }, 'right');
  }
  if ((previousFeet.y > 0 && nextFeet.y <= 0) || (previousFeet.y === 0 && nextFeet.y < 0)) {
    const t = -previousFeet.y / dy;
    crossing(t, { x: previousFeet.x + dx * t, y: 0 }, 'top');
  }
  if ((previousFeet.y < room.height && nextFeet.y >= room.height) || (previousFeet.y === room.height && nextFeet.y > room.height)) {
    const t = (room.height - previousFeet.y) / dy;
    crossing(t, { x: previousFeet.x + dx * t, y: room.height }, 'bottom');
  }
  for (const crossing of crossings.sort((a, b) => a.t - b.t)) {
    const exit = room.exits.find(candidate => {
      const source = candidate.bounds, tolerance = BOUNDARY_EXIT_TOLERANCE;
      const b = { x: source.x - tolerance, y: source.y - tolerance,
        width: source.width + tolerance * 2, height: source.height + tolerance * 2 };
      const touches = crossing.edge === 'left' ? b.x <= 0 && b.x + b.width >= 0
        : crossing.edge === 'right' ? b.x <= room.width && b.x + b.width >= room.width
        : crossing.edge === 'top' ? b.y <= 0 && b.y + b.height >= 0
        : b.y <= room.height && b.y + b.height >= room.height;
      return touches && containsPoint(b, crossing.point.x, crossing.point.y);
    });
    if (exit) return exit;
  }
  return undefined;
}

export function createApproach(value: InteractionTarget,
  options: { timeoutTicks?: number; stallLimitTicks?: number } = {}): ApproachState {
  const timeoutTicks = options.timeoutTicks ?? 31 * 20;
  const stallLimitTicks = options.stallLimitTicks ?? 31 * 3;
  if (!Number.isInteger(timeoutTicks) || timeoutTicks < 1 || !Number.isInteger(stallLimitTicks) || stallLimitTicks < 1)
    throw new RangeError('Approach limits must be positive source-tick counts.');
  return { target: copyTarget(value), status: 'approaching', elapsedTicks: 0,
    stalledTicks: 0, bestDistance: Infinity, timeoutTicks, stallLimitTicks };
}

function unwrap(value: InteractionTarget | ApproachState): InteractionTarget {
  return 'status' in value ? value.target : value;
}
function near(player: ApproachPlayer, value: InteractionTarget): boolean {
  return (Math.abs(player.x - value.steerTarget.x) < 40 && Math.abs(player.y - value.steerTarget.y) < 40)
    || (value.kind === 'exit' && Boolean(value.activationBounds && containsPoint(value.activationBounds, player.x, player.y)));
}
function neutral(player: ApproachPlayer): PlayerInput { return { x: player.x, y: player.y - 65, held: false }; }

/** An apex or a rolling/anticipating character is not a completed interaction. */
export function approachReached(player: ApproachPlayer, value: InteractionTarget | ApproachState): boolean {
  return near(player, unwrap(value)) && player.vx === 0 && player.vy === 0
    && (player.grounded || player.climbing) && !player.rolling && !player.pendingJump
    && (player.animation === 'idle' || player.animation === 'climb');
}

/**
 * Adapt a target into ordinary mouse input without moving the player directly.
 * This is a bounded steering helper, not the complete AS2 targetControl mode.
 */
export function approachInput(player: ApproachPlayer, value: InteractionTarget | ApproachState): PlayerInput {
  if (('status' in value && value.status !== 'approaching') || near(player, unwrap(value))) return neutral(player);
  const goal = unwrap(value).steerTarget;
  const dx = goal.x - player.x, dy = goal.y - player.y;
  const needsHorizontal = Math.abs(dx) >= 40;
  const pointerX = player.x + (needsHorizontal ? Math.sign(dx) * Math.max(61, Math.min(300, Math.abs(dx))) : 0);
  if (dy <= -40 && Math.abs(dx) < 240) return { x: pointerX,
    y: player.y - Math.max(121, Math.min(240, Math.abs(dy) + 20)), held: true };
  if (dy >= 40 && player.climbing && Math.abs(dx) < 120) return { x: pointerX, y: player.y + 80, held: true };
  return needsHorizontal ? { x: pointerX, y: player.y - 65, held: true } : neutral(player);
}

/** Manual pointerdown cancels an approach; callers keep ownership of input/UI. */
export function cancelApproach(state: ApproachState): ApproachState {
  return state.status === 'approaching' ? { ...state, status: 'cancelled', reason: 'manual-input' } : { ...state };
}

/** Run once per 31 Hz parent tick, before consuming its returned input. */
export function stepApproach(state: ApproachState, player: ApproachPlayer): ApproachResult {
  if (state.status !== 'approaching') return { state: { ...state }, status: state.status, input: neutral(player) };
  if (approachReached(player, state)) {
    const reached = { ...state, status: 'reached' as const };
    return { state: reached, status: reached.status, input: neutral(player) };
  }
  const goal = state.target.steerTarget;
  const distance = Math.hypot(goal.x - player.x, goal.y - player.y);
  // Require an actual quarter-unit gain, independent of animation/RAF changes.
  const progressed = distance < state.bestDistance - 0.25;
  const next = { ...state, elapsedTicks: state.elapsedTicks + 1,
    bestDistance: progressed ? distance : state.bestDistance,
    stalledTicks: progressed ? 0 : state.stalledTicks + 1 };
  if (next.elapsedTicks >= next.timeoutTicks) { next.status = 'blocked'; next.reason = 'timeout'; }
  else if (next.stalledTicks >= next.stallLimitTicks) { next.status = 'blocked'; next.reason = 'no-progress'; }
  return { state: next, status: next.status, input: approachInput(player, next) };
}
