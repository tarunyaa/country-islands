# Native game architecture

The active browser game lives in `native/`. TypeScript compiles to JavaScript;
Canvas2D draws rooms and characters, while HTML/CSS supplies the title, loading,
menus, world map, conversations and backpack. Vite builds `dist/` for static
hosting. No Flash interpreter, Ruffle, Haxe or Phaser is part of this runtime.

## Reference and native implementation

| Workspace area | Role |
| --- | --- |
| `legacy/` | Preserved AS2 SWFs, manifests, Ruffle reference host, compatibility work and source measurements. |
| `native/` | Reconstructed browser movement and animation systems, shared player journey and authored island content. |
| `archive/earth-prototype/` | Earlier Phaser experiment, retained as historical work. |

The preserved package contains compiled game logic and artwork, rather than a
complete original authoring project. Offline extraction recovered vector art,
rig transforms and timelines; source inspection informed the new controller and
room data. The native game is a partial reconstruction using those materials,
not an automatic conversion of the complete Flash game. Source comparisons and
asset provenance record the scope and origin of reused material.

## Application structure

```text
src/main.ts                  bootstraps the native application
src/app/shell.ts             mounts title/loading/HUD/menu/map elements
src/app/shell.css            application and game-shell presentation
src/app/game.ts              session, input, fixed-step loop, rooms and travel
src/engine/                  movement, collision, ropes, camera and targeting
src/render/                  extracted character parts, rig and face animation
src/content/types.ts         room and scene contract
src/content/islands.ts       shared world registry and blimp destinations
src/content/early/           four-room reference adventure
src/content/san-francisco/   one landing street and Sam/pass interaction
src/saves/                   adventure rules, profile validation and IndexedDB
src/ui/                      dialogue, backpack and journal components
src/dev/                     trace recording and movement diagnostics
public/assets/               browser-ready SVG/JSON/font assets and provenance
tools/                       offline extraction and artwork preparation
tests/                       controller, content, rendering and save checks
```

The shell is part of the same app as gameplay. It is shared by every island.
Content does not create separate title screens, storage systems or game loops.
The controller runs at 31 source ticks per second in a 640×480 logical viewport;
CSS sizing does not change simulation coordinates.

## Player journey

1. Boot loads the shared assets and reads the browser's saved guest.
2. The title offers New Player and, when a guest exists, Returning Player.
3. Starting or continuing loads the destination room before entering play.
4. The player walks, jumps, talks and uses the shared backpack/journal.
5. The map button or a blimp opens the shared world map.
6. Choosing another island saves departure, shows the travel transition, loads
   its assets, then commits the arrival room with the same guest and inventory.
7. Returning to the title or reloading allows the saved guest to continue.

Failed asset loads and storage failures remain visible. A failed destination
load retains the existing room/profile. Departure does not proceed when the
required save fails. Room loading and travel belong to the native app, even
when their artwork came from preserved Flash files.

The current journey is guest-only. Names label local profiles; they are not
online accounts. IndexedDB database `poptropica-classic-world-guests` stores
progress for this browser/origin. A valid previous Early guest can be copied
from `poptropica-native-guests` when the new world has no active guest, preserving
the original record. There is no cloud sync, authentication backend or
multiplayer. Private hosting sign-in is separate from game identity.

## Reusable island contract

An island supplies rooms, ready-to-draw assets, safe spawns and collision
geometry through `WorldRoom` in `src/content/types.ts`. Interactions reference
NPC dialogue, pickups, props and exits by stable IDs. An `AdventureDefinition`
supplies item definitions, conditions, effects and quest rules. A registry
entry in `src/content/islands.ts` supplies the map position, arrival and blimp.
The shared world combines the installed rooms and adventure definitions.

Artwork and physics are separate: drawing a roof does not create a platform,
and drawing a door does not create an exit. Content must define both, validate
its destinations and references, and prove that normal input can reach the
required interactions. New mechanics should be added to the shared runtime
only when a story needs them. See [country authoring](country-authoring.md).

The current world contains four Early rooms and one SF landing street. Sam's
intro grants one Festival Pass. Additional SF districts, the full RAM mystery,
and its ending remain future content; the architecture does not imply that
those adventures are already playable.

## Source tools and deployment

`tools/*-extract.py` reads the sibling legacy library with FFDec during asset
preparation. The SF art scripts compose browser-ready vectors from extracted
art and new landmark paths. These tools are development-only; they are not
loaded by the browser. The native runtime has no imports from the legacy host
or archived prototype.

`npm run build` checks TypeScript and writes `dist/`. Static hosting publishes
that directory using `native/.openai/hosting.json`. Preserved SWFs, extraction
tools, source archives and Ruffle are outside the native deployment.
