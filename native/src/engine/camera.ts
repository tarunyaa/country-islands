export interface Camera { x: number; y: number }
export interface CameraRoom {
  width: number; height: number;
  viewport: { width: number; height: number };
  camera: { panMax: number; easeDivisor: number; feetOffsetY: number };
}
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
/** gameplay.swf setPosition()/pan(), using positive world camera coordinates. */
export function positionCamera(player: { x: number; y: number }, room: CameraRoom): Camera {
  return {
    x: clamp(Math.round(player.x - room.viewport.width / 2), room.width - room.viewport.width),
    y: clamp(Math.round(player.y - room.camera.feetOffsetY - room.viewport.height / 2), room.height - room.viewport.height),
  };
}
export function stepCamera(camera: Camera, player: { x: number; y: number }, room: CameraRoom) {
  // Preserve Flash's rounding before negating its scene translation.
  let dx = -Math.round((room.viewport.width / 2 - player.x + camera.x) / room.camera.easeDivisor);
  let dy = -Math.round((room.viewport.height / 2 - (player.y - room.camera.feetOffsetY) + camera.y) / room.camera.easeDivisor);
  const distance = Math.hypot(dx, dy);
  if (distance > room.camera.panMax) {
    dx *= room.camera.panMax / distance;
    dy *= room.camera.panMax / distance;
  }
  camera.x = clamp(camera.x + dx, room.width - room.viewport.width);
  camera.y = clamp(camera.y + dy, room.height - room.viewport.height);
}
