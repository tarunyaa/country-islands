# Native AS2 controller translation

The experiment translates the ordinary mouse-controlled path from the preserved
`char.swf`, rather than using a generic physics engine. `stepPlayer` is exactly
one **31 Hz** source tick. All three relevant SWF headers (`char.swf`,
`gameplay.swf`, `sceneCity2.swf`) declare 31 frames per second. Browser rendering
can run faster; the caller must accumulate time and step at this fixed rate.
The integrated loop splits that tick into `stepPlayerMovement`, `stepCamera`,
then `advancePlayerTimeline`, followed by character simulation/rendering.
`stepPlayer` remains a full-frame convenience wrapper for callers that do not
need to inspect the camera boundary.

Source input is the character's parent room mouse coordinates minus its feet
registration point. The port uses those same unscaled room units. Do not feed
CSS pixels into the controller or divide its speed by character artwork scale.

## Rules retained

- `mouseControl`: movement starts beyond ±60 units. A latched direction continues
  until the cursor crosses the player. Speed limit is `clamp(abs(dx/15),6,20)`.
- `leftRight`: next acceleration 1 on ground or 2 in air; starting speed 3;
  reversal friction 0.7; the run timeline starts when max speed is greater than10.
- `horMove`: previous tick's acceleration is applied, then speed is clamped and
  the character moves. Control assignment happens afterward, as in the source.
- `halted`: release friction 0.7 below walking speed and 0.85 above it; skid above
  speed10. No generic airborne drag has been added.
- `up` chooses `jump1`/`jump2`; it does not immediately apply a velocity. Original
  sprite464 frames106/150 call `jump()` three frames after labels103/147.
- `jump`: vertical impulse `clamp(dy/8,-26,-12)` and horizontal speed `dx/20`.
  Initial spin is24 above horizontal speed12 or12 above speed4.
- Mouse air control remains enabled after the first held input, as in the source
  `onMouseDown` callback. Its `dx/20` speed is still followed by previous accel.
- `verMove`: moves by velocity before accelerating, tests another velocity ahead
  against ground minus10, and uses the source strict terminal-speed condition.
  City2 gravity is1.5 per source tick. `maxVSpeed` is30; because the addition uses
  a strict less-than test, free fall settles at28.5. Frame stop callbacks bound
  land/skid. The source rolling rotation resolves after a spinning landing.
- Pointer cue thresholds, rotation and length come from
  `PointerView.updateDirectionalBasedOnDistanceFromChar`.

The authoritative character binary is the preserved `char.swf`, SHA-256
`cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa`, under
`legacy/library/content/www.poptropica.com/`. Recovered source used for
the M1 audit is `/private/tmp/as2-reference-cc47d6/scripts/`; room scripts are in
`/private/tmp/as2-early-scenes/sceneCity2.swf/scripts/`. These temporary extracts
are evidence for translation, not runtime dependencies. The native controller
contains no SWF interpreter.

## Source frame phases

The source character frame 8 calls `playerMovement()` and then `hitTests()`.
The native controller preserves this order. Initial contact is established
before the first tick, corresponding to the source `init` hit-test pass.

## Captured child-frame and coordinate behavior

The diagnostic preserved AS2 game under **Ruffle 0.8.0** produced an actual
recording at `evidence/source-city2-jump-v1.json`, SHA-256
`0062e043349213862851cf34c98042751e9ea3691d8489f970a45c9efd4eec2e`.
Its 87 samples include parent movement/hits, camera and child jump callbacks.
This is observed reference-runtime evidence, not an Adobe Flash execution
comparison or a generated native trace.

- Source tick 5455 enters jump1/frame 103 during parent movement. Its child
  timeline subsequently advances to 104; tick 5456 moves with frame 104 and
  subsequently advances to 105.
- Tick 5457 movement, hits and camera all observe frame 105, feet y=1255.6 and
  vertical speed 0. Only after camera-post, events 27286/27287 enter frame 106
  and change vertical speed to −26, leaving the feet at y=1255.6.
- Tick 5458 is the first displacement: y=1229.6, vertical speed −24.5. The native
  port keeps this fourth-input-tick displacement while making its child pose
  and velocity observable at the correct preceding boundary.
- The callback uses cached `mouseX`/`mouseY` computed before parent movement,
  rather than recomputing from a moved player or the updated camera. The
  captured pointer (1346,990) gives horizontal impulse −0.10249999999999773.
- A source-based regression embeds the nine parent/camera samples from ticks
  5455–5463. It compares raw x/y/vertical speed and frame phase, including camera
  y=840→838→831→821; it does not permit a positional tolerance.

The horizontal `_x` assignment in `horMove` also passes through the source
integer-twip position conversion: truncation toward zero at 1/20 pixel. The
captured raw movement from x=1348.05 by speed −0.10249999999999773 therefore
stores x=1347.9. Velocity and acceleration remain unquantized variables. The
first implementation of this conversion is deliberately restricted to that
horizontal position setter; other position writes still need individual
capture-based audit.

## M1 collision and rope climbing

- `char.hitTests()` line 1646 uses `hitTest(x,y,true)`: a **filled-shape feet
  point test**, not a bounding-box-only test. Full matrix polygons exported from
  the filled City2 hit rectangles gate platform and rope contact. The rope is
  axis aligned in City2, so its filled rectangle and bounds coincide. Sloped
  platforms use their polygon rather than the empty corners of its bounds.
- Platform contact recorded after movement supplies the next tick's ground.
  `horMove()` computes its ground line at the pre-move x and projects horizontal
  speed by the cosine of its slope. The 10-unit predictive landing condition
  remains in `verMove()`. Old test rooms without extracted bounds retain the
  bounded descending-foot fallback; integrated City2 uses extracted shapes.
- `wallHit()` line 2589 uses MovieClip-to-MovieClip bounds overlap. The original
  character hit clip is only 5.000305 units wide and 65.00015 high, located from
  y−69.050075 to y−4.049925. Contact separation retains the source two-unit
  allowance, zeroes speed/acceleration, and sets the pushing direction.
- `climbHit()` line 1775 has no invented grab radius. Airborne feet inside the
  rope shape attach immediately to a non-base rope. Up/down held input attracts
  x one quarter of the remaining distance to the rope center. An airborne grab
  snaps to its source center line and immediately executes `climb()`.
- `climb()` line 484 moves up 8 units per source tick, clears jump velocity and
  spin, and uses the strict top guard `y−8 > rope.y−rope.height/2`. `climbDown()`
  line 507 moves down 12. It deliberately has no `avatar.play()` call.
- Climb animation starts at source frame 602 and pauses at frames 605/611 when
  input is released, resuming on up input. Frame 617 loops to 605. Climb-down
  starts at 618 and holds frame 625. A horizontal side arrow permits movement
  away from the rope; leaving its shape releases the character into falling.

The native simulation regression traverses the actual extracted City2 rope
from the original street floor, climbs to its top guard, releases and holds,
then steps sideways onto the blimp platform at y=758. This establishes a
playable simulation path, not measured parity against a recorded Flash trace.

## M1 down arrow, duck and conditional dropping

The ordinary source branch is `playerMovement()` lines 1230–1260 of the pinned
character export. A held down arrow first descends a contacted non-base rope.
Otherwise it calls `down()` only when `canDrop` (or target control) is enabled;
otherwise a non-jumping character ducks. The native ordinary controller keeps
that priority. It does not enable target-controlled NPC navigation.

- `duck()` lines 530–561 enters `duck` when stationary. Original sprite 464
  label 592 plays through its stop at 596 (native animation tick 4). Neutral
  input resumes the remaining standing-up frames through 601. A new down press
  during recovery restarts the original anticipation, including when its label
  has not changed.
- Down plus left/right, or an existing spin, enters `duckroll` at source frame
  443. It sets spin 24 and raises directional speed to at least 12. The source
  rolling flag suppresses normal horizontal acceleration. Ground `roll()`
  resolves its spin, and `duck()` applies 0.7 drag once spin is below 12. The
  timeline holds at 457 (tick 14), then neutral input with spin below 24 resumes
  recovery through 461. The original renderer handles its authored poses and
  frame 457 face callback.
- Grounded duck sets the root collision clip's `_yscale` to 50. Native
  `bodyScaleY=0.5` scales the collision height around its original y=−4.05
  registration. It does not shrink artwork or change collision width. The
  source neutral-input branch restores scale 100 immediately, while the visual
  standing recovery can still be playing. The up branch does not independently
  reset this flag; direct down-to-up transitions retain the source ordering.
- `down()` lines 524–529 sets `dropping=true`, clears the current support, and
  restores base ground. `platformHit()` line 2328 rejects contacts while dropping;
  `groundHit()` line 2265 does not. The new platform `kind` retains this source
  distinction. Neutral input clears dropping before post-movement hit tests,
  so releasing before clearing a platform can catch it again.

`canDrop` defaults to false. A search of the recovered Early island and shared
gameplay scripts found no assignment enabling it for ordinary City2 movement.
Consequently holding down on City2's decks ducks rather than inventing universal
drop-through behavior. The script-gated drop path is implemented and tested in
a representative two-platform room with `canDrop=true`; it is not presented as
an enabled City2 feature. Source body contact, anticipation/hold/recovery,
duckroll impulse/settling, airborne down input, solid ground while dropping,
and release onto a lower platform have behavioral regressions.

## Bounded differences and verification still required

The native shape helper handles the extracted filled polygons and body bounds;
it is not a general implementation of Flash's hitTest for arbitrary nested
curves, strokes, masks, and transforms. Current hit dispatch uses extracted
array order; overlap ordering must be compared against Flash. Room edges still
clamp instead of navigating to another original room. An optional edge inset
remains available for bounded test rooms; integrated M1 City2 uses source
baseGround 1482 and actual street/platform hit shapes instead of its prior flat
fallback floor. Swimming, hazards, moving platforms, target-controlled NPCs and
quest interactions remain outside this controller slice. No ordinary City2
script enabling `canDrop` has been identified.

The jump child-callback order is now observed against the diagnostic Ruffle
reference above. Other animation stop/callback ordering, overlap dispatch and
full trajectory/visual parity still need broader source comparisons. Source
gravity, threshold and arithmetic tests establish the translation's rules;
they do not establish full-gameplay equivalence on their own.
