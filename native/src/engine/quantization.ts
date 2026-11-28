/** Ordinary finite AVM1 display-object position writes are stored as integer
 * twips (1/20px). Ruffle set_x/set_y use Twips::from_pixels, whose Rust f64->i32
 * cast truncates toward zero. This is for source MovieClip._x/_y writes, not
 * velocity, acceleration, arbitrary variables or comparison acceptance rules.
 * City2 coordinates remain well inside the i32 twip range.
 */
export function quantizeAvm1Position(value: number): number {
  return Math.trunc(value * 20) / 20;
}
