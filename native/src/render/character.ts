/** Native renderer for the bounded classic AS2 appearance.
 * Offline SVGs + display-list matrices only. No SWF playback or AS interpreter.
 * Source: char.swf / DefineSprite464 frame1 follow(), swing(), walk().
 */
import { createFaceState, stepFace, pupilTracking, eyelidPose, invertPoint, multiplyMatrix,
  type FaceState, type Point } from './character-face.ts';
import { classicLooks, recolorClassicPart } from './classic-looks.ts';
type Matrix = [number, number, number, number, number, number];
type Asset = { file: string; viewBox: [number, number, number, number] };
type Clip = { start: number; end: number; loop?: number };
type Rig = {
  fps: number;
  avatarMatrix: Matrix;
  frames: Record<string, Matrix>[];
  clips: Record<string, Clip>;
  assets: Record<string, Asset>;
  provenance: { sources: { path: string; sha256: string }[] };
  appearance: { lineColor: string; lineWidth: number; eyesFrame: number; mouthFrame: number };
  face: { maskPaths: string[]; eyesMatrix: Matrix; pupilsMatrix: Matrix;
    pupil1Matrix: Matrix; pupil2Matrix: Matrix; eyelidScale: [number, number]; eyelidX: number };
};

export interface CharacterRenderState {
  x: number;
  y: number;
  /** Physical direction: +1 right, -1 left. Original artwork faces left. */
  facing?: number;
  /** Legacy source xscale sign, used only when physical facing is absent. */
  dir?: number;
  animation?: string;
  animationLabel?: string;
  animationTick: number;
  rotation?: number;
  tick?: number;
  /** Pointer in room/world coordinates; inverse transformed into the eyes. */
  pointer?: Point;
  /** Optional stable identity for NPCs; omitted means the player instance. */
  id?: string | number;
  /** Named NPC palette; omitted or unknown retains the original player assets. */
  appearance?: string;
}

let rig: Rig | undefined;
let pictures: Record<string, HTMLImageElement> = {};
let appearancePictures: Record<string, Record<string, HTMLImageElement>> = {};
let baseUrl = '/assets/character/';
type Spring = { x: number; y: number; vx: number; vy: number };
type CharacterPose = { head: Spring; hair: Spring; face: FaceState; lastTick: number;
  lastLabel: string; pupilRotations: [number, number]; tracking: ReturnType<typeof pupilTracking>;
  lid: { y: number; rotation: number } };
const instances = new Map<string | number, CharacterPose>();
let eyeMasks: Path2D[] = [];

export async function loadCharacterAssets(base = '/assets/character/'): Promise<void> {
  baseUrl = base.endsWith('/') ? base : `${base}/`;
  const response = await fetch(`${baseUrl}classic-avatar.json`);
  if (!response.ok) throw new Error(`Classic character data: HTTP ${response.status}`);
  rig = await response.json() as Rig;
  eyeMasks = rig.face.maskPaths.map(path => new Path2D(path));
  pictures = Object.fromEntries(await Promise.all(Object.entries(rig.assets).map(async ([name, asset]) => {
    const image = new Image();
    image.src = `${baseUrl}${asset.file}`;
    await image.decode();
    return [name, image];
  })));
  const parts = ['headSkin', 'hand', 'foot', 'body', 'eyeBase', 'eyeLids', 'hair', 'shirt', 'pants'];
  const sources = Object.fromEntries(await Promise.all(parts.map(async name => {
    const source = await fetch(`${baseUrl}${rig!.assets[name].file}`);
    if (!source.ok) throw new Error(`Classic character part ${name}: HTTP ${source.status}`);
    return [name, await source.text()];
  })));
  const variants = new Map<string, Promise<HTMLImageElement>>();
  appearancePictures = Object.fromEntries(await Promise.all(Object.entries(classicLooks).map(async ([id, look]) => {
    const images = await Promise.all(parts.map(async name => {
      if (name === 'hair' && look.bald) return undefined;
      const svg = recolorClassicPart(sources[name], name, look);
      let picture = variants.get(svg);
      if (!picture) {
        picture = (async () => {
          const image = new Image();
          image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
          await image.decode();
          return image;
        })();
        variants.set(svg, picture);
      }
      return [name, await picture] as const;
    }));
    return [id, Object.fromEntries(images.filter((value): value is readonly [string, HTMLImageElement] => value !== undefined))];
  })));
  resetCharacterPose();
}

export function resetCharacterPose(): void {
  instances.clear();
}

export function characterSourceFiles(): readonly { path: string; sha256: string }[] {
  return rig?.provenance.sources ?? [];
}

export function characterFrame(label: string, tick: number): number {
  const clip = rig?.clips[label] ?? rig?.clips.stand;
  if (!clip) return 3;
  const frame = clip.start + Math.max(0, Math.floor(tick));
  if (frame <= clip.end) return frame;
  if (clip.loop !== undefined) return clip.loop + ((frame - clip.end - 1) % (clip.end - clip.loop + 1));
  return clip.end;
}

function bitmap(ctx: CanvasRenderingContext2D, name: string, appearance?: string): void {
  if (!rig || !pictures[name]) return;
  const [x, y, width, height] = rig.assets[name].viewBox;
  const picture = appearance && Object.hasOwn(appearancePictures, appearance) ? appearancePictures[appearance][name] : undefined;
  ctx.drawImage(picture ?? pictures[name], x, y, width, height);
}

function at(ctx: CanvasRenderingContext2D, matrix: Matrix | undefined, draw: () => void): void {
  if (!matrix) return;
  ctx.save();
  ctx.transform(...matrix);
  draw();
  ctx.restore();
}

/** Exact quadratic control-point rule from the recovered walk()/swing(). */
function limb(ctx: CanvasRenderingContext2D, joint: Matrix, end: Matrix, leg: boolean): void {
  if (!rig) return;
  const dx = end[4] - joint[4];
  const dy = end[5] - joint[5];
  let radians = Math.atan(dy / dx);
  radians += dx < 0 ? Math.PI * 2 : Math.PI;
  const distance = Math.hypot(dx, dy);
  if (distance < 80) radians += (leg ? 1 : -1) * Math.PI / 2 * ((80 - distance) / 80);
  const bendX = -40 * Math.cos(radians);
  const bendY = -40 * Math.sin(radians);
  at(ctx, joint, () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(bendX, bendY, dx, dy);
    ctx.strokeStyle = rig!.appearance.lineColor;
    ctx.lineWidth = rig!.appearance.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  });
}

function follow(clip: Spring, targetX: number, targetY: number, dx: number, dy: number, k: number, damp: number): void {
  clip.vx = (clip.vx + (targetX + dx - clip.x) * k) * damp;
  clip.vy = (clip.vy + (targetY + dy - clip.y) * k) * damp;
  clip.x += clip.vx;
  clip.y += clip.vy;
}

type PreparedCharacter = { instance: CharacterPose; pose: Record<string, Matrix>;
  headMatrix: Matrix; hairMatrix: Matrix; flip: number };

/** Tick advancement and matrix preparation are independent of canvas drawing. */
function prepareCharacter(state: CharacterRenderState): PreparedCharacter | undefined {
  if (!rig) return;
  const aliases: Record<string, string> = { jump: 'jump1', fall: 'falling', land: 'land1' };
  const label = state.animationLabel ?? aliases[state.animation ?? ''] ?? state.animation ?? 'stand';
  const frame = characterFrame(label, state.animationTick);
  const pose = rig.frames[frame - 1];
  const sourceTick = state.tick ?? state.animationTick;
  const id = state.id ?? 'player';
  let instance = instances.get(id);
  if (!instance) {
    instance = {
      head: { x: pose.head[4], y: pose.head[5], vx: 0, vy: 0 },
      hair: { x: pose.hair[4], y: pose.hair[5], vx: 0, vy: 0 },
      face: createFaceState(rig.appearance.eyesFrame, rig.appearance.mouthFrame),
      lastTick: Number.NaN, lastLabel: '', pupilRotations: [0, 0],
      tracking: pupilTracking({ x: -200, y: 0 }, { x: 38.2, y: 0 }, { x: -21, y: .5 }),
      lid: { y: -91, rotation: 0 },
    };
    instances.set(id, instance);
  }
  const { head, hair } = instance;
  // Rendering a paused frame must not advance physics. One update per original
  // frame; multiple RAF calls can occur between the 31 Hz simulation steps.
  const advanced = sourceTick !== instance.lastTick || label !== instance.lastLabel;
  if (advanced) {
    const steps = !Number.isFinite(instance.lastTick) || label !== instance.lastLabel ? 1 : Math.max(1, Math.min(8, Math.floor(sourceTick - instance.lastTick)));
    for (let i = 0; i < steps; i++) {
      const sample = label === instance.lastLabel
        ? rig.frames[characterFrame(label, state.animationTick - steps + i + 1) - 1]
        : pose;
      follow(head, sample.neck[4], sample.neck[5], -17, -72, 1.4, 0.4);
      follow(hair, head.x, head.y, 11, -10, 3.5, 0.35);
      stepFace(instance.face, label, Math.random,
        characterFrame(label, state.animationTick - steps + i + 1));
    }
    instance.lastTick = sourceTick;
    instance.lastLabel = label;
  }
  const headMatrix = [...pose.head] as Matrix;
  headMatrix[4] = head.x;
  headMatrix[5] = head.y;
  const hairMatrix = [...pose.hair] as Matrix;
  hairMatrix[4] = hair.x;
  hairMatrix[5] = hair.y;
  const flip = state.facing !== undefined ? -state.facing : (state.dir ?? 1);
  const angle = (state.rotation ?? 0) * Math.PI / 180;
  const avatarMatrix: Matrix = [Math.cos(angle) * rig.avatarMatrix[0], Math.sin(angle) * rig.avatarMatrix[0],
    -Math.sin(angle) * rig.avatarMatrix[3], Math.cos(angle) * rig.avatarMatrix[3], rig.avatarMatrix[4], rig.avatarMatrix[5]];
  const eyesWorldMatrix = multiplyMatrix(multiplyMatrix(multiplyMatrix([flip, 0, 0, 1, state.x, state.y],
    avatarMatrix), headMatrix), rig.face.eyesMatrix);
  const pupilsWorldMatrix = multiplyMatrix(eyesWorldMatrix, rig.face.pupilsMatrix);
  // The source's _xmouse/_ymouse are local to the nested pupils clip. This
  // inverse includes facing, jumping rotation, avatar scale and spring motion.
  const pointer = state.pointer ? invertPoint(pupilsWorldMatrix, state.pointer) : { x: -200, y: 0 };
  if (advanced) {
    instance.tracking = pupilTracking(pointer,
      { x: rig.face.pupil1Matrix[4], y: rig.face.pupil1Matrix[5] },
      { x: rig.face.pupil2Matrix[4], y: rig.face.pupil2Matrix[5] }, instance.pupilRotations);
    instance.pupilRotations = instance.tracking.rotations;
    instance.lid = eyelidPose(instance.face, instance.tracking, instance.lid.rotation);
  }
  return { instance, pose, headMatrix, hairMatrix, flip };
}

/** Call after every fixed simulation step, including catch-up steps between
 * rendered frames. That preserves intermediate face labels and spring motion.
 * A second call for the same source tick/label is idempotent.
 */
export function advanceCharacter(state: CharacterRenderState): void {
  prepareCharacter(state);
}

/** x/y are source room coordinates at the character's feet. Apply camera first.
 * Existing draw-only callers still initialize/advance lazily; the game loop
 * calls advanceCharacter every fixed step and drawing reuses that tick's state.
 */
export function drawCharacter(ctx: CanvasRenderingContext2D, state: CharacterRenderState): void {
  if (!rig) return;
  const prepared = prepareCharacter(state);
  if (!prepared) return;
  const { instance, pose, headMatrix, hairMatrix, flip } = prepared;
  const drawPart = (name: string) => bitmap(ctx, name, state.appearance);
  const bald = state.appearance && Object.hasOwn(classicLooks, state.appearance) && classicLooks[state.appearance].bald;

  ctx.save();
  ctx.translate(state.x, state.y);
  ctx.scale(flip, 1);
  ctx.translate(rig.avatarMatrix[4], rig.avatarMatrix[5]);
  ctx.rotate((state.rotation ?? 0) * Math.PI / 180);
  ctx.scale(rig.avatarMatrix[0], rig.avatarMatrix[3]);
  // Original depth order, excluding invisible hit/fatBody/item/pack placeholders.
  if (!bald) at(ctx, hairMatrix, () => drawPart('hair'));
  limb(ctx, pose.arm2, pose.hand2, false);
  at(ctx, pose.hand2, () => drawPart('hand'));
  limb(ctx, pose.leg2, pose.foot2, true);
  at(ctx, pose.foot2, () => drawPart('foot'));
  at(ctx, pose.body, () => {
    drawPart('body');
    drawPart('pants');
    drawPart('shirt');
  });
  limb(ctx, pose.leg1, pose.foot1, true);
  at(ctx, pose.foot1, () => drawPart('foot'));
  at(ctx, headMatrix, () => {
    ctx.save(); ctx.translate(-1.75, 18.6); drawPart('headSkin'); ctx.restore();
    // Head display-list depth22 is below the eyes at depth44.
    ctx.save(); ctx.translate(11.85, 38.2); bitmap(ctx, `mouth${instance!.face.mouthFrame}`); ctx.restore();
    at(ctx, rig!.face.eyesMatrix, () => {
      drawPart('eyeBase');
      at(ctx, rig!.face.pupilsMatrix, () => {
        if (instance!.face.pupilMode === 'track') {
          for (const [index, name] of ['pupil1', 'pupil2'].entries()) {
            const matrix = index === 0 ? rig!.face.pupil1Matrix : rig!.face.pupil2Matrix;
            at(ctx, matrix, () => { ctx.rotate(instance!.pupilRotations[index] * Math.PI / 180); bitmap(ctx, name); });
          }
        } else bitmap(ctx, instance!.face.pupilMode === 'up' ? 'pupilsUp' : 'pupilsDown');
      });
      ctx.save();
      for (const mask of eyeMasks) ctx.clip(mask, 'evenodd');
      const lid = instance!.lid;
      ctx.save(); ctx.translate(rig!.face.eyelidX, lid.y); ctx.rotate(lid.rotation * Math.PI / 180);
      ctx.scale(...rig!.face.eyelidScale); drawPart('eyeLids'); ctx.restore();
      if (instance!.face.eyeFrame === 19) bitmap(ctx, 'eyeAngry');
      ctx.restore();
      bitmap(ctx, 'eyeOutline');
    });
  });
  limb(ctx, pose.arm1, pose.hand1, false);
  at(ctx, pose.hand1, () => drawPart('hand'));
  ctx.restore();
}
