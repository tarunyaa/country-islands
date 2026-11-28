import { stepPlayerMovement, advancePlayerTimeline, type PlayerInput, type PlayerState, type Room } from '../engine/controller.ts';
import { stepCamera, type Camera, type CameraRoom } from '../engine/camera.ts';

export interface MovementTrace {
  schemaVersion: 2;
  boundary: 'post-avatar-timeline';
  fps: 31;
  roomId: string;
  sourceFiles: readonly { path: string; sha256: string }[];
  initial: { player: PlayerState; camera: Camera };
  frames: { input: PlayerInput; player: PlayerState; camera: Camera }[];
}

/** World-space input and fixed-tick state, independent of CSS scaling/render FPS. */
export function createTrace(player: PlayerState, camera: Camera, roomId: string,
  sourceFiles: MovementTrace['sourceFiles']): MovementTrace {
  return { schemaVersion: 2, boundary: 'post-avatar-timeline', fps: 31, roomId, sourceFiles: structuredClone(sourceFiles),
    initial: structuredClone({ player, camera }), frames: [] };
}

export function recordFrame(trace: MovementTrace, input: PlayerInput, player: PlayerState, camera: Camera) {
  // Keep a bounded recording: ten minutes at the original tick rate.
  if (trace.frames.length >= 31 * 600) return false;
  trace.frames.push(structuredClone({ input, player, camera }));
  return true;
}

export function replayTrace(trace: MovementTrace, room: Room, cameraRoom: CameraRoom) {
  if (trace.schemaVersion !== 2 || trace.boundary !== 'post-avatar-timeline') {
    throw new Error('This trace uses a different simulation boundary. Record a new trace with the current build.');
  }
  const { player, camera } = structuredClone(trace.initial);
  for (let index = 0; index < trace.frames.length; index++) {
    const frame = trace.frames[index];
    stepPlayerMovement(player, frame.input, room); stepCamera(camera, player, cameraRoom); advancePlayerTimeline(player);
    if (JSON.stringify(player) !== JSON.stringify(frame.player) || JSON.stringify(camera) !== JSON.stringify(frame.camera)) {
      return { matched: false, frames: index, mismatchAt: index + 1 };
    }
  }
  return { matched: true, frames: trace.frames.length, mismatchAt: null };
}
