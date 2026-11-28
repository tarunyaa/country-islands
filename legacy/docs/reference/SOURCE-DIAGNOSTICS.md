# Instrumented AS2 movement reference

This is an **opt-in diagnostic derivative**, not the unmodified preserved game
and not a native port. It observes the original AS2 movement/collision calls,
avatar takeoff callbacks and camera pan through a read-only JavaScript sink.
It can establish the observed event order in the selected **Ruffle** build.
Historical Flash Player phase parity remains a separate comparison.

## Build without replacing the baseline

```sh
python3 tools/reference-diagnostics.py \
  --java /path/to/java \
  --ffdec /path/to/ffdec.jar \
  --output-dir /private/tmp/classic-source-diagnostics \
  --keep-exports

python3 tests/reference-diagnostics.test.py
```

Java and JPEXS FFDec 26.5.0 are offline development tools. No download occurs.
The command writes `char.swf`, `gameplay.swf`, and `manifest.json` into the
explicit output directory. `--keep-exports` adds independently decompiled
scripts for review. The tool refuses outputs inside the original library,
compatibility files, normal build, source or Ruffle directories. It does not
change normal asset routing or enable the diagnostic UI.

The source chain is pinned:

| Input | SHA-256 |
| --- | --- |
| Original `library/content/www.poptropica.com/char.swf` | `cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa` |
| Navigation-compatible `compat/char.swf` | `def979af717e0ff1887fb0b3ca929a5fba89ecc10ca7340d1deea3e2926b9064` |
| Original `library/content/www.poptropica.com/gameplay.swf` | `f9b25b92c5b839d140c8fe98fe1a318b446129af0736db2ceeb8f0d2499bd583` |

The diagnostic character builds on the verified navigation-compatible character,
so it retains that existing bridge. The manifest records original, base and
derived hashes; source archive and converter JAR hashes; exact changed action
paths; schema fields; and the fact that runtime validation remains separate.

Binary structure checks descend into the avatar sprite. Only these actions may
change relative to the chosen bases:

- Character `/frame_8/DoAction`.
- Character `/DefineSprite_464/frame_106/DoAction` and frame150 equivalent.
- Gameplay `/frame_1/DoAction`, inserting markers around the ordinary `pan` body.

Stage/timing headers, sprite IDs/frame counts, tag order, artwork and every
other tag body must match. Original movement/hit calls and takeoff calls remain
in place; independent AS2 decompilation checks their preservation. The probes
add diagnostic function/counter properties and observation calls, without
writing gameplay coordinates, velocity, inputs, quests, inventory or saves.
This structural check does not by itself prove zero runtime perturbation.

The November 26 diagnostic build reproduced these hashes on a second clean
export: character `cfe997904714393378602bd34c1b05350d8fc615af304c87e50373ba034f5ebf`,
gameplay `02397bc6fea62fadd7cf245d70de3d20f2b6ce4177414a33db9f8e6715860aae`.
Ten offline patch/structure guardrail tests pass. These results establish the
conversion artifact and its isolation checks, not runtime sample capture.

## Explicit local enablement

The reviewed host integration must select these assets only for a loopback
diagnostic session. It should pin their manifest hashes and keep normal builds
on the normal baseline files. Install the two callbacks before boot:

```js
window.ClassicSourceDiagnosticsEnabledV1 = () => true;
window.ClassicSourceSampleV1 = sample => {
  // Validate schema, retain a bounded observation buffer, update the panel.
  // Return no gameplay commands and mutate no game state.
};
```

The enabled callback must return the boolean `true` exactly. The character
caches the result in a diagnostic-only property for its lifetime. If the sink
was absent or disabled at first contact, reload after enabling it. The emitter
also requires ExternalInterface availability and the current scene's player
character; NPC updates do not enter the recording.

The host can set `classic_source_diagnostics=1` as a session marker, but that
flashvar alone cannot enable the emitter. The original framework creates
`gameplay_container_mc` with `_lockroot=true` in `GameplayLoaderView`; its
arbitrary flashvars are not forwarded into gameplay. This explains why the
initial flag-only probe could load and play while producing no samples. The
read-only handshake avoids modifying the original framework to forward it.

## Sample schema

The sink receives an object with `schema: "classic-source-tick/v1"`.
The manifest lists every emitted key. AS2 undefined payload values are
normalized to explicit `null` so JSON exports retain the keys. A null numeric
field is unavailable data, not zero. Null flags are falsy in the original
branch semantics; consumers must document when they make that conversion.

| Group | Fields |
| --- | --- |
| Identity/order | `seq`, `tick`, `phase`, `island`, `scene`, `actorPath` |
| Motion | `x`, `y`, `speed`, `vSpeed`, `accel`, `maxSpeed`, `ground`, `drag`, `spin`, `xScale`, `avatarRotation` |
| Source constants | `speedFactor`, `highAccel`, `lowAccel`, `baseDrag`, `gravityOffset`, `walkMaxSpeed`, `runMaxSpeed`, `climbSpeed` |
| Timeline/state | `charState`, `avatarFrame`, `animationFrameSuffix`, jump/roll/drop/climb/duck/swim/fly and related flags |
| Input | `mouseWorldX`, `mouseWorldY`, source `mouseX`/`mouseY`, `mouseFollow`, four direction flags, target flags, `pointerRotation` |
| Support | Current hit name, position, rotation, speed and friction; special hit name/position/rotation/base; wall name and push flags |
| Camera/context | `cameraX`, `cameraY`, `pausedGame`, `useTargetControl`, NPC/creature/robot/foreigner flags |

`speed`/`vSpeed` are the original horizontal/vertical speeds. `rotation` is a
compatibility alias for `avatarRotation`, not the character root's rotation.
`mouseWorldX/Y` are `_parent._xmouse/_ymouse` in scene coordinates; `mouseX/Y`
are the source's stored relative values and can be stale at the pre phase.
`mouseFollow` is the actual source mouse-control latch, rather than an invented
browser button field. `cameraX/Y` are the source's camera translations; their
sign is opposite the native camera's world top-left coordinates.

The emitter excludes SharedObjects, account data, credentials, inventory and
profile exports. Actor/hit names are current display-list identities. Unnamed
hit clips can have generated names; match known geometry as well before
equating them with a native surface ID.

## Observation phases and pairing

| Phase | Probe location |
| --- | --- |
| `pre` | At the start of character `onEnterFrame`, before original `playerMovement()` |
| `post-movement` | After `playerMovement()`, before original collision branch |
| `post-hits` | After the original conditional `hitTests()` branch |
| `avatar-jump-before` / `avatar-jump-after` | Immediately around the original `_parent.jump()` at avatar frames106/150 |
| `camera-pre` / `camera-post` | Immediately around the original ordinary `pan()` body, including its final `coordinate(scene)` call |

`seq` increases for each emitted event within the gameplay root.
`tick` increases only at the character's `pre` marker. It counts source
`onEnterFrame` invocations, not elapsed milliseconds or browser render frames.
Camera/avatar events retain the most recent character tick. A camera event
before the next `pre` therefore carries the previous tick number; use `seq`
and measured order instead of grouping all equal tick numbers blindly.
Camera markers can be absent during warm-up until the character helper exists.
Scaled camera panning is not instrumented by this bounded tool.

Start with settled, ordinary grounded City2 movement and known support geometry.
Record an original `pre`/`post-hits` pair and initialize a one-step native check
only from observed compatible state. Reject or skip unsupported modes and
missing essential values. Also inspect `post-movement` to separate integration
differences from collision differences. Takeoff markers reveal which source
phase applies the jump impulse; camera markers establish the camera phase in
this runtime. Do not assign those phases from assumptions in the native loop.

One-step agreement does not establish continuous replay, animation or pixel
parity, climbing fidelity, quests, or all scenes. Record source/build/runtime
hashes with each session, capture matching visible gameplay, and establish
tolerances from repeatability. Observation adds synchronous JavaScript work and
can reduce wall-clock performance; it must not be used to claim untouched
performance parity. The sink must neither steer the source character nor
silently modify a save to produce a comparison.

## Existing trace alternative

The host already attaches a `traceObserver` in `makePlayer`, forwards trace
messages to `onStatus`, and dispatches `classic-status` events on the game
container. A local panel can read those without replacing the observer. The
ordinary main status UI intentionally ignores trace messages. Existing source
debug traces describe loading/services/navigation; no existing per-tick
player/camera/input stream was found. Using that route still requires probes
and a defined serialization format, so the flat ExternalInterface payload is
the current diagnostic contract.
