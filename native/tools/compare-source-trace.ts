/** Read-only diagnostic comparison of a source probe capture and native rules.
 * Scope is intentionally limited: ordinary grounded movement on flat City2
 * street ground. Nonzero deltas are reported verbatim, not accepted by a hidden
 * tolerance. Synthetic tests exercise the tool; they do not prove game parity.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { city2 } from '../src/data/city2.ts';
import { createPlayer, stepPlayerMovement, advancePlayerTimeline, type PlayerState, type PlayerInput, type Room } from '../src/engine/controller.ts';

const CHAR_HASH = 'cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa';
type Sample = Record<string, unknown> & { tick?: number; phase?: string };
type Capture = Record<string, unknown> & { samples: Sample[] };
type Pair = { tick: number; pre: Sample; movement: Sample; post: Sample; player: PlayerState; input: PlayerInput; supportId: string };
const room: Room = {
  width: city2.width, height: city2.height, groundY: city2.baseGround, gravity: city2.gravity,
  walls: city2.walls, ropes: city2.ropes,
  platforms: city2.platforms.map(p => ({ id: p.id, kind: p.kind, bounds: p.bounds, polygon: p.polygon,
    x: Math.min(p.x1, p.x2), y: p.x1 <= p.x2 ? p.y1 : p.y2,
    y2: p.x1 <= p.x2 ? p.y2 : p.y1, width: Math.abs(p.x2 - p.x1), oneWay: true })),
};
const has = (sample: Sample, key: string) => Object.hasOwn(sample, key);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const field = (sample: Sample, key: string, aliases: string[] = []) => {
  for (const name of [key, ...aliases]) if (has(sample, name)) return sample[name];
  return undefined;
};
const unique = (values: string[]) => [...new Set(values)];
const phaseOf = (sample: Sample) => String(sample.phase ?? '');
const ordinal = (sample: Sample) => finite(sample.sequence) ? sample.sequence : finite(sample.seq) ? sample.seq : undefined;

function number(sample: Sample, key: string, reasons: string[], aliases: string[] = []): number {
  const value = field(sample, key, aliases);
  if (!finite(value)) { reasons.push(`missing-or-nonnumeric:${key}`); return Number.NaN; }
  return value;
}

/** The probe explicitly normalizes AS2 undefined to null. Both are falsy in
 * source conditions. An omitted field is unknown, and is never silently false.
 */
function flag(sample: Sample, key: string, reasons: string[], nullMeansUndefined: boolean): boolean {
  if (!has(sample, key)) { reasons.push(`missing-flag:${key}`); return false; }
  const value = sample[key];
  if (typeof value === 'boolean') return value;
  if (value === null && nullMeansUndefined) return false;
  if (value === 0 || value === 1) return value === 1;
  reasons.push(`unrecognized-flag:${key}`);
  return false;
}

function supportAt(sample: Sample, reasons: string[]) {
  const x = number(sample, 'currentHitX', reasons), y = number(sample, 'currentHitY', reasons);
  const rotation = number(sample, 'currentHitRotation', reasons);
  if (rotation !== 0) reasons.push('unsupported:nonflat-support');
  // Static SWF instance positions are authored in integer twips. Quantization
  // here identifies a source instance; comparison deltas are never rounded.
  const matches = city2.platforms.map((platform, index) => ({ platform, index }))
    .filter(({ platform: p }) => p.kind === 'ground' && p.y1 === p.y2
      && Math.round((p.x1 + p.x2) / 2 * 20) / 20 === x
      && Math.round((p.y1 + p.y2) / 2 * 20) / 20 === y);
  if (matches.length !== 1) { reasons.push(`unresolved-support:${matches.length}-matches`); return undefined; }
  const speed = field(sample, 'currentHitSpeed');
  if (!has(sample, 'currentHitSpeed')) reasons.push('missing-field:currentHitSpeed');
  else if (speed !== null && speed !== 0) reasons.push('unsupported:moving-support');
  return matches[0];
}

function initialize(pre: Sample, post: Sample, movement: Sample, nullMeansUndefined: boolean) {
  const reasons: string[] = [];
  const x = number(pre, 'x', reasons), y = number(pre, 'y', reasons);
  const vx = number(pre, 'speed', reasons), vy = number(pre, 'vSpeed', reasons);
  const acceleration = number(pre, 'accel', reasons), maxSpeed = number(pre, 'maxSpeed', reasons);
  const drag = number(pre, 'drag', reasons), ground = number(pre, 'ground', reasons);
  const rotation = number(pre, 'avatarRotation', reasons, ['rotation']);
  const spin = number(pre, 'spin', reasons), scale = number(pre, 'xScale', reasons);
  const pointerX = number(pre, 'mouseWorldX', reasons), pointerY = number(pre, 'mouseWorldY', reasons);
  const held = flag(pre, 'mouseFollow', reasons, nullMeansUndefined);
  const left = flag(pre, 'leftIsDown', reasons, nullMeansUndefined);
  const right = flag(pre, 'rightIsDown', reasons, nullMeansUndefined);
  const up = flag(pre, 'upIsDown', reasons, nullMeansUndefined);
  const down = flag(pre, 'downIsDown', reasons, nullMeansUndefined);
  const airControl = flag(pre, 'airControl', reasons, nullMeansUndefined);
  const canDrop = flag(pre, 'canDrop', reasons, nullMeansUndefined);
  const blockedFlags = ['jumping', 'climbing', 'rolling', 'ducking', 'dropping', 'pushLeft', 'pushRight',
    'useTargetControl', 'pausedGame', 'npc', 'isCreature', 'isRobot', 'swimming', 'flying', 'soaring', 'gliding', 'hurting'];
  for (const name of blockedFlags) if (flag(pre, name, reasons, nullMeansUndefined)) reasons.push(`unsupported:${name}`);
  // baseDrag is _global.baseDrag, not this.baseDrag. The probe's actor property
  // is legitimately undefined. This scope seeds the observed surface drag.
  const constants = { speedFactor: 1, highAccel: 1, lowAccel: .5, gravityOffset: 0 };
  for (const [name, expected] of Object.entries(constants)) {
    if (number(pre, name, reasons) !== expected) reasons.push(`unsupported:${name}`);
  }
  if (drag !== .7) reasons.push('unsupported:surface-drag');
  if (!has(pre, 'animationFrameSuffix')) reasons.push('missing-field:animationFrameSuffix');
  else if (pre.animationFrameSuffix !== '' && pre.animationFrameSuffix !== null) reasons.push('unsupported:costume-animation-suffix');
  if (Math.abs(scale) !== 100) reasons.push('unsupported:character-scale');
  if (rotation !== 0 || spin !== 0) reasons.push('unsupported:rotation-or-spin');
  if (vy !== 0 || y !== ground) reasons.push('unsupported:not-established-grounded');
  if (drag !== .7) reasons.push('unsupported:nonstandard-friction');
  if (left && right) reasons.push('unsupported:conflicting-horizontal-latches');
  if (up || down || canDrop) reasons.push('unsupported:vertical-latch-or-drop-mode');
  const dy = pointerY - y;
  if (held && !(dy < -10 && dy > -120)) reasons.push('unsupported:vertical-input');
  if (x <= 20 || x >= city2.width - 20) reasons.push('unsupported:room-exit-boundary');
  if (!has(pre, 'currentSpecialHitName')) reasons.push('missing-field:currentSpecialHitName');
  else if (pre.currentSpecialHitName !== null && pre.currentSpecialHitName !== '') reasons.push('unsupported:special-contact');
  const support = supportAt(pre, reasons);
  if (support && (ground !== support.platform.y1 || y !== support.platform.y1)) reasons.push('unsupported:not-on-flat-street');
  if (support && (x <= Math.min(support.platform.x1, support.platform.x2) + 20 || x >= Math.max(support.platform.x1, support.platform.x2) - 20)) {
    reasons.push('unsupported:support-edge');
  }
  const charState = field(pre, 'charState');
  const clips = { stand: [3, 44], walk: [45, 78], run: [79, 102], skid: [205, 229] } as const;
  const clip = typeof charState === 'string' ? clips[charState as keyof typeof clips] : undefined;
  const frame = number(pre, 'avatarFrame', reasons);
  if (!clip) reasons.push('unsupported:charState');
  else if (!Number.isInteger(frame) || frame < clip[0] || frame > clip[1]) reasons.push('unsupported:animation-callback-boundary');
  // Parent movement includes postMovementHits; compare before the later child
  // timeline phase, and require source hits to make no physical correction.
  for (const key of ['x', 'y', 'speed', 'vSpeed', 'accel', 'maxSpeed', 'drag']) {
    number(post, key, reasons); number(movement, key, reasons);
    if (post[key] !== movement[key]) reasons.push(`unsupported:post-hit-correction:${key}`);
  }
  for (const key of ['currentHitX', 'currentHitY', 'currentHitRotation']) {
    if (post[key] !== pre[key]) reasons.push(`unsupported:changed-contact:${key}`);
  }
  for (const name of ['jumping', 'climbing', 'rolling', 'ducking', 'dropping', 'pushLeft', 'pushRight']) {
    if (flag(post, name, reasons, nullMeansUndefined)) reasons.push(`unsupported:end-${name}`);
  }
  for (const name of ['leftIsDown', 'rightIsDown', 'upIsDown', 'downIsDown']) flag(post, name, reasons, nullMeansUndefined);
  if (!['stand', 'walk', 'run', 'skid'].includes(String(post.charState))) reasons.push('unsupported:end-charState');
  if (reasons.length || !clip || !support) return { reasons: unique(reasons) };
  const player = createPlayer({ x, y });
  Object.assign(player, { vx, vy, acceleration, maxSpeed, drag, rotation, spin, grounded: true,
    facing: scale < 0 ? 1 : -1, animation: charState === 'stand' ? 'idle' : charState,
    animationLabel: charState, animationTick: frame - clip[0], moveDirection: left ? -1 : right ? 1 : 0,
    upHeld: up, downHeld: down, airControl, canDrop, supportIndex: support.index, initialized: true });
  return { reasons: [], player, input: { x: pointerX, y: pointerY, held }, supportId: support.platform.id };
}

const numericFields = { x: 'x', y: 'y', speed: 'vx', vSpeed: 'vy', accel: 'acceleration',
  maxSpeed: 'maxSpeed', drag: 'drag' } as const;
function deltas(player: PlayerState, reference: Sample, nullMeansUndefined: boolean) {
  const fields = Object.fromEntries(Object.entries(numericFields).map(([source, native]) => {
    const observed = reference[source], predicted = player[native];
    return [source, { source: observed, native: predicted, delta: finite(observed) ? predicted - observed : null }];
  }));
  const booleans = { leftIsDown: player.moveDirection === -1, rightIsDown: player.moveDirection === 1,
    upIsDown: player.upHeld, downIsDown: player.downHeld };
  const referenceFlag = (name: string) => reference[name] === null && nullMeansUndefined ? false : reference[name] === 0 ? false : reference[name] === 1 ? true : reference[name];
  const flagDifferences = Object.entries(booleans).filter(([name, value]) => referenceFlag(name) !== value)
    .map(([name, native]) => ({ field: name, source: reference[name], native }));
  return { fields, flagDifferences, sourceCharState: reference.charState,
    nativeCharState: player.animation === 'idle' ? 'stand' : player.animation,
    exactNumericEquality: Object.values(fields).every(value => value.delta === 0) };
}

export function compareSourceTrace(capture: Capture) {
  if (!capture || capture.schema !== 'classic-source-recording/v1' || !Array.isArray(capture.samples)) throw new Error('Expected classic-source-recording/v1 with samples[]');
  const metadataReasons: string[] = [];
  if (capture.room !== 'Early/City2') metadataReasons.push('unverified-room:expected-Early/City2');
  if (capture.sourceCharSha256 !== CHAR_HASH) metadataReasons.push('unverified-source:expected-pinned-AS2-char');
  const nullMeansUndefined = capture.undefinedValues === 'null';
  const groups = new Map<number, Sample[]>();
  let ignoredSamples = 0;
  for (const sample of capture.samples) {
    if (!sample || !finite(sample.tick) || !['pre', 'post-movement', 'post-hits'].includes(phaseOf(sample))) { ignoredSamples++; continue; }
    groups.set(sample.tick, [...(groups.get(sample.tick) ?? []), sample]);
  }
  const skipped: { tick: number; reasons: string[] }[] = [];
  const pairs: Pair[] = [];
  for (const [tick, samples] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    const reasons = [...metadataReasons];
    const phases = ['pre', 'post-movement', 'post-hits'].map(phase => samples.filter(s => s.phase === phase));
    for (const [index, records] of phases.entries()) if (records.length !== 1) reasons.push(`${records.length ? 'duplicate' : 'missing'}-phase:${['pre', 'post-movement', 'post-hits'][index]}`);
    if (reasons.length) { skipped.push({ tick, reasons }); continue; }
    const [pre, movement, post] = phases.map(records => records[0]);
    const order = [pre, movement, post].map(ordinal);
    if (order.some(value => value === undefined)) reasons.push('missing-sequence-order');
    else if (!(order[0]! < order[1]! && order[1]! < order[2]!)) reasons.push('invalid-phase-order');
    const initialized = initialize(pre, post, movement, nullMeansUndefined);
    reasons.push(...initialized.reasons);
    if (reasons.length || !initialized.player || !initialized.input || !initialized.supportId) {
      skipped.push({ tick, reasons: unique(reasons) }); continue;
    }
    pairs.push({ tick, pre, movement, post, player: initialized.player, input: initialized.input, supportId: initialized.supportId });
  }
  const oneStep = pairs.map(pair => {
    const player = structuredClone(pair.player);
    stepPlayerMovement(player, pair.input, room);
    return { tick: pair.tick, supportId: pair.supportId, input: pair.input, boundary: 'pre -> post-hits', ...deltas(player, pair.post, nullMeansUndefined) };
  });
  const cumulative: { startTick: number; endTick: number; seededOnce: true; ticks: { tick: number; comparison: ReturnType<typeof deltas> }[] }[] = [];
  let previous: Pair | undefined, current: (typeof cumulative)[number] | undefined, player: PlayerState | undefined;
  for (const pair of pairs) {
    const continuous = previous && pair.tick === previous.tick + 1
      && ['x', 'y', 'speed', 'vSpeed'].every(key => previous!.post[key] === pair.pre[key]);
    if (!continuous) {
      player = structuredClone(pair.player);
      current = { startTick: pair.tick, endTick: pair.tick, seededOnce: true, ticks: [] };
      cumulative.push(current);
    }
    stepPlayerMovement(player!, pair.input, room);
    current!.endTick = pair.tick;
    current!.ticks.push({ tick: pair.tick, comparison: deltas(player!, pair.post, nullMeansUndefined) });
    // The source child timeline runs after this physical comparison and the
    // camera, before the next parent pre-state. Keep that state in replay.
    advancePlayerTimeline(player!);
    previous = pair;
  }
  const skipCounts: Record<string, number> = {};
  for (const item of skipped) for (const reason of item.reasons) skipCounts[reason] = (skipCounts[reason] ?? 0) + 1;
  return {
    schema: 'classic-native-comparison/v1', scope: 'ordinary grounded stand/walk/run/skid on flat City2 street',
    verdict: 'diagnostic-only; this report does not establish visual or full-game parity',
    provenance: { room: capture.room ?? null, sourceCharSha256: capture.sourceCharSha256 ?? null,
      fixture: capture.fixture ?? null, sourceRuntime: capture.runtime ?? null },
    summary: { samples: capture.samples.length, movementTicks: groups.size, ignoredSamples, compared: pairs.length,
      rawExactNumericEquality: oneStep.filter(step => step.exactNumericEquality).length,
      stepsWithNumericDeltas: oneStep.filter(step => !step.exactNumericEquality).length,
      stepsWithStateDeltas: oneStep.filter(step => step.flagDifferences.length || step.sourceCharState !== step.nativeCharState).length,
      skipped: skipped.length, cumulativeRuns: cumulative.length, skipReasons: skipCounts },
    notes: [
      'Every one-step prediction is initialized from its own observed pre-state. Cumulative runs seed once, then preserve native state across observed inputs.',
      'Raw deltas are native minus source. There is no automatic acceptance tolerance, rounding of comparisons, or assertion that a nonzero delta is perceptible.',
      'Source instance names can be autogenerated. Floor identity uses unique quantized authored ground origins, not guessed name/depth equivalence.',
      'Explicit null flags map to AS2 falsiness only when metadata declares undefinedValues="null". Omitted essential fields are skipped.',
      'Comparison ends at parent post-hits. Child timeline advancement occurs afterwards, before the next cumulative tick. Camera values, precise animation frame timing, and head/hair parent offsets remain outside this physical comparison.',
      'Cumulative runs break on gaps, skipped ticks, or source position/velocity discontinuities between observed boundaries.',
    ], oneStep, cumulative, skipped,
  };
}

async function cli() {
  const args = process.argv.slice(2);
  const input = args[0];
  if (!input || input === '--help') {
    console.log('Usage: node --experimental-strip-types tools/compare-source-trace.ts capture.json [--out report.json]\nPrints a readable summary and JSON diagnostic report. No tolerance is used as a parity verdict.');
    return;
  }
  const outIndex = args.indexOf('--out');
  if (outIndex !== -1 && !args[outIndex + 1]) throw new Error('--out requires a path');
  const raw = await readFile(resolve(input), 'utf8');
  const capture = JSON.parse(raw) as Capture;
  const report = compareSourceTrace(capture);
  console.log(`Compared ${report.summary.compared}/${report.summary.movementTicks} movement ticks; ${report.summary.stepsWithNumericDeltas} have nonzero raw numeric deltas; ${report.summary.stepsWithStateDeltas} have state differences; ${report.summary.skipped} skipped.`);
  console.log('Diagnostic only: camera/animation phase and full-game parity are not assessed.');
  const nativeSourceHashes = Object.fromEntries(await Promise.all([
    'src/engine/controller.ts', 'src/engine/collision.ts', 'src/engine/climb.ts',
    'src/engine/quantization.ts', 'src/data/city2.ts',
  ].map(async path => [path, createHash('sha256').update(await readFile(new URL(`../${path}`, import.meta.url))).digest('hex')])));
  const output = { ...report, provenance: { ...report.provenance,
    captureSha256: createHash('sha256').update(raw).digest('hex'), nativeSourceHashes } };
  const json = JSON.stringify(output, null, 2) + '\n';
  if (outIndex !== -1) { await writeFile(resolve(args[outIndex + 1]), json); console.log(`Report: ${resolve(args[outIndex + 1])}`); }
  else console.log(json);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  cli().catch(error => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
}
