> Historical roadmap. The current plan is [the country-island specification](../../docs/PROJECT-SPEC.md), updated to a reusable adventure foundation rather than full Early Poptropica completion.

# Native port roadmap

## 1. City2 movement experiment — implemented, parity review pending

- Export original static room layers, pointer graphics, character parts and rig
  matrices into ordinary web assets with source hashes.
- Translate the mouse controller and camera into native fixed-step code.
- Prove a working room with original art, walk/run/skid, jump anticipation,
  takeoff, spin, landing and camera tracking.
- Check physics and camera rules with regression tests; inspect actual browser
  rendering and pointer input.

Acceptance is a native movement slice. It does not imply the full island or
pixel/frame parity. Compare recorded identical input traces against the original
before calling the movement faithful to the frame.

## 2. Fidelity gate

Capture matching source/native idle, walk, run, short/high jump, reversal, skid,
fall, spin, landing, roof-edge and camera traces. Compare feet/head coordinates,
animation frame selection, timing, layering and cursor geometry. Resolve child
timeline versus parent-frame event order. Add pupil tracking, blink and missing
face transitions. Port actual hit regions, side collisions, climbing and the
original arrival; remove movement-only ground/edge conveniences as replacements
become available. Keep the original playable beside the native build.

Do not start broad island conversion until this gate is satisfactory.

## 3. One complete Early Poptropica island

Add room loading/transitions and exits, NPC appearance/animation/dialogue,
interactive targets, inventory items, quest flags, hazards, completion and local
save/load. Convert one room at a time. Validate the entire quest on fresh saves
and reloads against the preserved original. Build tools around explicit exported
data, without introducing an ActionScript interpreter.

## 4. Reusable native island authoring

Separate the runtime from island content. Define versioned room, collision,
trigger, dialogue, item and quest schemas. Build an authoring preview with
surface/trigger overlays, spawn controls and quest-state inspection. Validate
cross-room links and item/quest dependencies. Add more appearances after the
single-character rig is validated.

## 5. Original San Francisco island

Write the mystery and puzzle dependency graph first. Author compact rooms using
the validated movement scale and art/animation conventions. Playtest traversal,
discovery and puzzle clarity, then build the full original adventure. Country
islands follow after this authoring workflow produces one strong new island.

## Work division

- Character/animation: offline export, rig, face, appearance and timeline parity.
- Movement/collision: mouse controls, source tick rules, surfaces, walls/climbing.
- Room/content: art layers, source coordinates, exits/triggers, NPCs and quests.
- Integration/QA: browser input, camera, loading, side-by-side evidence,
  regression checks, deployment and release scope.

Shared contracts are world coordinates in original game units, feet as the
player registration point, 31 source ticks/second, source animation labels,
and a 640×480 logical viewport. These contracts keep parallel work compatible.
