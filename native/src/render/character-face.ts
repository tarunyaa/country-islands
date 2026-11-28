/** Source-guided face state, advanced exactly once per classic 31 Hz tick.
 * char.swf sprite464 frame actions, char.blink(), avatar_head.swf sprites483/501.
 * This is explicit translated behavior, not an ActionScript interpreter.
 */
export type Point = { x: number; y: number };
export type Matrix = [number, number, number, number, number, number];
export type PupilMode = 'track' | 'up' | 'down';
export interface FaceState {
  label: string;
  eyeFrame: number;
  pupilMode: PupilMode;
  mouthFrame: number;
  mouthEnd: number;
  blinkAge: number | null;
  defaultEyes: number;
  defaultMouth: number;
  sourceFrame?: number;
}

export function createFaceState(eyesFrame = 3, mouthFrame = 1): FaceState {
  return { label: '', eyeFrame: eyesFrame, pupilMode: 'track', mouthFrame,
    mouthEnd: mouthFrame, blinkAge: null, defaultEyes: eyesFrame, defaultMouth: mouthFrame };
}

function resetFace(face: FaceState): void {
  face.eyeFrame = face.defaultEyes;
  face.pupilMode = 'track';
  face.mouthFrame = face.mouthEnd = face.defaultMouth;
  face.blinkAge = null;
}

/** Entry actions do not run again on stand/walk/run loop frames. Land actions
 * leave the preceding face untouched; resetFace runs on the next stand/walk/run.
 */
export function stepFace(face: FaceState, label: string, random: () => number = Math.random, sourceFrame?: number): FaceState {
  if (face.mouthFrame < face.mouthEnd) face.mouthFrame += 1;
  if (face.blinkAge !== null) {
    face.blinkAge += 1;
    if (face.blinkAge >= 5) {
      face.blinkAge = null;
      face.eyeFrame = face.defaultEyes; // eyes frame9 gotoAndStop(eyesFrame).
    } else face.eyeFrame = 4 + face.blinkAge;
  }
  if (label !== face.label) {
    // These frame actions reproduce the original labels and their persistence.
    if (label === 'stand' || label === 'walk' || label === 'run') {
      resetFace(face);
      if (label === 'walk') face.eyeFrame = 2;
      if (label === 'run') face.eyeFrame = 1;
    } else if (label === 'jump1' || label === 'jump2' || label === 'falling') {
      face.eyeFrame = 3;
      face.pupilMode = 'down';
      face.blinkAge = null;
      if (label === 'jump2') { face.mouthFrame = 20; face.mouthEnd = 26; }
      if (label === 'falling') { face.mouthFrame = 27; face.mouthEnd = 33; }
    } else if (label === 'skid') {
      face.eyeFrame = 1;
      face.pupilMode = 'track';
      face.blinkAge = null;
    } else if (label === 'roll' || label === 'duckroll') {
      face.eyeFrame = 15;
      face.pupilMode = 'down';
      face.blinkAge = null;
      if (label === 'duckroll') { face.mouthFrame = 27; face.mouthEnd = 33; }
    } else if (label === 'climb' || label === 'climbdown' || label === 'duck') {
      face.eyeFrame = label === 'climbdown' ? 2 : 3;
      face.pupilMode = label === 'climbdown' ? 'down' : 'up';
      face.mouthFrame = 27; face.mouthEnd = 33;
      face.blinkAge = null;
    } else if (label === 'push') {
      face.eyeFrame = 19;
      face.mouthFrame = face.mouthEnd = 61;
      face.blinkAge = null;
    }
    face.label = label;
  }
  // The duckroll anticipation ends at frame457 with open eyes; its stopped
  // pose retains the ooh mouth and down pupils through the release recovery.
  if (label === 'duckroll' && sourceFrame === 457 && face.sourceFrame !== 457) face.eyeFrame = 3;
  face.sourceFrame = sourceFrame;
  // char.blink() checks only ordinary standing eyes and pupil frames1/2.
  if (label === 'stand' && face.eyeFrame < 4 && face.pupilMode === 'track' && random() * 120 < 1) {
    face.eyeFrame = 4;
    face.blinkAge = 0;
  }
  return face;
}

export function invertPoint(matrix: Matrix, point: Point): Point {
  const [a, b, c, d, tx, ty] = matrix;
  const determinant = a * d - b * c;
  if (!Number.isFinite(determinant) || determinant === 0) throw new Error('Singular character matrix');
  const x = point.x - tx, y = point.y - ty;
  return { x: (d * x - c * y) / determinant, y: (-b * x + a * y) / determinant };
}

export function multiplyMatrix(left: Matrix, right: Matrix): Matrix {
  const [a, b, c, d, x, y] = left, [e, f, g, h, u, v] = right;
  return [a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h,
    a * u + c * v + x, b * u + d * v + y];
}

/** Original sprite483 frame1 formula, including its angle convention. */
export function pupilTracking(pointer: Point, pupil1: Point, pupil2: Point, previous = [0, 0]) {
  const angle = (pupil: Point, fallback: number) => {
    let radians = Math.atan((pointer.y - pupil.y) / (pointer.x - pupil.x));
    let degrees = 180 * radians / Math.PI;
    if (pointer.x - pupil.x >= 0) { radians += Math.PI; degrees += 180; }
    return Number.isFinite(degrees) ? { degrees, radians } : { degrees: fallback, radians: fallback * Math.PI / 180 };
  };
  const first = angle(pupil1, previous[0]);
  const second = angle(pupil2, previous[1]);
  return { rotations: [first.degrees, second.degrees] as [number, number],
    eyelidY: pupil1.y - 10 * Math.sin(first.radians) - 65,
    eyelidRotation: Math.sin(first.radians) > 0 ? -4 * Math.sin(first.radians) : 0 };
}

/** Eye-frame actions override timeline tween positions on frames4/5/8. */
export function eyelidPose(face: FaceState, tracked: ReturnType<typeof pupilTracking>, previousRotation = 0) {
  if (face.eyeFrame === 1 || face.eyeFrame === 2) {
    return face.pupilMode === 'track' ? { y: tracked.eyelidY, rotation: tracked.eyelidRotation }
      : { y: face.eyeFrame === 1 ? -62.7 : -71.7, rotation: 0 };
    // up/down replace pupil1/pupil2 with static shapes. Their previous tracking
    // callback sees undefined positions; Flash ignores its NaN assignment, so
    // the authored eyelid placement remains.
  }
  // These frame scripts change only _y, so an earlier gaze tilt persists.
  if (face.eyeFrame >= 4 && face.eyeFrame <= 8) return { y: face.eyeFrame === 4 ? -48.5 : -34, rotation: previousRotation };
  if (face.eyeFrame === 3) return { y: -91, rotation: previousRotation };
  if (face.eyeFrame === 15 || face.eyeFrame === 19) return { y: -34, rotation: previousRotation };
  return { y: -91, rotation: previousRotation };
}
