# Native classic foundation verification

## Connected adventure increment — November 26, 2026

The current code has 79 passing tests plus a successful strict TypeScript/Vite
production build and asset provenance check. Tests cover the existing movement
suite, immutable/idempotent quest state, strict profiles, CAS stale-save rejection,
interaction approach/cancellation, boundary exits, content links and actual Pit
return reachability with viewport-clamped controller input.

Local in-app-browser UI verification has entered Museum, selected guide dialogue,
returned to Main Street, entered/climbed down Pit, collected the pig, reloaded and
continued with its inventory card, then climbed the normal route back out. No
debug teleports, injected items or quest-state edits were used. Diagnostics were
visible for observation; movement/actions used ordinary pointer and game UI.
The full local return and completion reload are recorded in
[adventure verification](adventure-verification.md). Hosted smoke checks and the
publication receipt are recorded in the parent project status after deployment.

Existing 367-tick grounded source comparisons remain scoped historical movement
evidence. This increment does not establish complete source parity. Static NPC
poses, adapted museum guide/dialogue, frozen moving ledges and omitted enemies
are listed in `adventure-assets.md`. Classic shell, creator, map/blimp, accounts
and cloud saving remain open.

## Earlier City2 verification

- TypeScript strict checking and Vite production build pass.
- Fifty movement, camera, face and replay regression checks pass. These cover pointer latching,
  speed thresholds, anticipation/takeoff, variable jump impulse, air control,
  friction/skid, platform landing, falling, terminal velocity, spin recovery,
  deterministic traces, edge bounds, pointer cues and camera rules, plus filled
  collision polygons, slopes, walls/pushing, rope capture/climb/release, source
  face/blink/gaze behavior and recorded input replay.
- In the actual in-app browser, pointer drags moved the character and camera;
  a high pointer drag triggered an airborne jump and green directional cursor.
  The character subsequently returned to the street. Original blue side arrows
  render with distance-dependent tail length.
- Visible diagnostics confirmed jump2 +3 takeoff at source tick4, with the
  expected impulse and airborne state.
- Restart resets the player and camera to the source-configured aerial entry. Fullscreen opens the
  correctly proportioned game, and its visible Exit fullscreen button returns.
- No browser warnings/errors were recorded during the integrated pointer test.
- Production asset inspection finds no SWF or WASM files. Original file names
  appear in provenance metadata only. The preserved reference is an external
  link; the native demo does not invoke it.
- Repeated room exports produce matching hashes; generated SVG references are
  internal and contain no scripts or external image resources.
- Browser single-tick diagnostics verified climbing to y734.26, holding on
  release, then stepping sideways and landing on the blimp deck at y758. This
  used the isolated rope fixture; it is not a normal quest playthrough.
- A 51-tick climb trace replayed with identical player/camera state. The
  recording does not certify face or reference-game parity.
- Pose, springs and face advancement run on each simulation tick, preserving
  intermediate transitions when several ticks occur between rendered frames.
- Crouch and duckroll retain their original poses, held frames, faces, recovery
  and smaller collision body. Browser pointer input triggered `duckroll +8`.
- Actual source captures exposed horizontal coordinate truncation and the
  movement → hit tests → camera → child jump callback order. The loop now follows
  those boundaries; an actual-capture regression verifies jump frames, foot
  positions, velocity and camera samples.
- The bounded grounded-street comparator finds exact compared numeric/state
  values for 348/349 ticks in the rightward run (one unknown source-state skip)
  and 19/19 ticks in a separate leftward segment. Cumulative predictions also
  match all 367 accepted ticks. These are recorded Ruffle observations, not a
  full-game or original Flash fidelity verdict.
- After fixed-tick character integration, a 13-tick browser recording matched
  every player/camera snapshot. Loading the rope fixture during recording
  correctly clears the old trace and reports that a new recording is needed.

## Pending fidelity verification

Source/native input comparisons now cover the bounded grounded-street slice.
They do not establish pixel or full animation parity. Broader Flash event ordering, complete hit-test geometry, all face
motion and the original loading/shell/arrival flow remain unverified or outside
this experiment. This is a playable connected reference adventure, not a complete island port.

Testing has been on the desktop in-app browser; mobile devices and a broader
browser matrix are pending.

The JSON export handler is implemented, but the in-app browser download event
timed out during verification. File download is not yet certified.
The visible JSON view was independently exported and parsed successfully.
The final schema-2 browser export includes eight source file hashes and an
eight-tick crouch recording at the explicit post-avatar-timeline boundary.
