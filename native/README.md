# Poptropica — shared island prototype

One native Poptropica game with a shared world map, blimp travel and one local
player. The current scope is **five rooms: four preserved Early Poptropica rooms
and one new San Francisco landing street**. SF is a bounded visual and travel
test, with Sam and a festival-pass interaction.

The game uses TypeScript, Canvas2D and ordinary SVG/JSON assets. It runs without
Flash, SWF execution or Ruffle. Both islands share the controller, camera and
classic character renderer.

## Run

```sh
npm ci
npm run dev
npm test
npm run build
```

Open [http://127.0.0.1:4176/](http://127.0.0.1:4176/). New players begin on Early
Poptropica. Open the world map and select San Francisco to travel there; select
Early Poptropica to return. Both islands belong to the same session, rather than
separate URL modes. Add `?debug=1` for movement/camera measurements, platform
outlines and input-recording diagnostics. Production output is `dist/`.

## Current playable scope

| Island | Rooms and interactions |
| --- | --- |
| Early Poptropica | Main Street, Museum, village and Pit; the partial pig-recovery/return task, dialogue and inventory. |
| San Francisco | One Ferry Building landing street; movement, the blimp, Sam using the classic rig, and a paper festival pass. |

Hold the pointer to move, aim above the character to jump or climb, and click
characters, objects and doors to approach them. The map and blimp connect the
islands. The backpack and journal use the same player state throughout the trip.

The earlier standalone seven-room SF build has been removed from active content.
The approved **Out of Memory** story remains a future authoring reference in the
[story document](../docs/islands/SAN-FRANCISCO-PLOT.md). The Mission, Golden Gate,
Alcatraz, complete RAM mystery and SF medallion are outside this landing-street
slice. The Early task is also a partial original quest, rather than completion
of the entire historical island.

## Rendering and source artwork

Both islands use the native Early room contract and the same extracted character
parts, rig transforms, face rules and timelines. Sam is a recolored instance of
that rig; his palette and inherited hair are a visual test, not a finished
likeness. NPC palettes preserve the original paths, proportions and outlines.
The default player's assets remain unchanged.

The shell uses preserved AS2 logo, loading, blimp and map artwork. Selected HUD
icons and the embedded font come from the earlier AS3/Sunrise asset export.
This is a mixed-source native shell, not a complete historical UI reproduction.
See [shell provenance](public/assets/classic-shell/provenance.json).

The SF street combines preserved Early vector scenery with newly authored Ferry
Building landmark paths. Its map marker reuses classic island/cloud geometry
with new SF landmarks. See the [street provenance](public/assets/islands/san-francisco/source-provenance.json)
and [map-marker provenance](public/assets/islands/san-francisco/map-island-provenance.json).
[Architecture](docs/architecture.md) describes the integrated app shell.
[Source comparison](docs/source-comparison.md) records the measured controller
and renderer scope; the new content does not establish complete classic fidelity.

## Guests and saves

One versioned guest profile holds identity, appearance fields, current room,
inventory, collected/removed items, events and both islands' task progress.
The world adventure ID is `classic-islands`; IndexedDB database
`poptropica-classic-world-guests` stores profiles in this browser/origin.

When the world database has no active guest, a valid prior Early profile can be
copied from `poptropica-native-guests` with its identity and progress intact.
The original save remains intact. The rejected standalone SF database is not
imported into this shared-world slice.

Room and item changes save automatically, with grounded-position checkpoints and
a manual Save. Blimp departure waits for a successful save; destination assets
load before the candidate arrival state is committed. Serialized writes and
revision checks protect against stale saves, and storage errors remain visible.
Guest names are local labels. Online accounts, cloud sync, a complete creator
and multiplayer are outside this prototype.

## Code and verification

The title/landing screen, loading, world map and gameplay are one native app.
`main.ts` starts it; the shell owns the shared presentation and the game module
coordinates the session. The sibling `legacy/` reference host and
`archive/earth-prototype/` are outside the runtime. See the
[architecture and player journey](docs/architecture.md).

```text
src/main.ts                         native application bootstrap
src/app/shell.ts                    title, loading, HUD, menus and map elements
src/app/shell.css                   shared shell presentation
src/app/game.ts                     session, input, game loop, loading and travel
src/content/islands.ts               registry and combined world adventure
src/content/early/                   four preserved rooms and partial pig task
src/content/san-francisco/           one landing street and Sam/pass interaction
src/render/character.ts              shared extracted rig and face rendering
src/render/classic-looks.ts          cached NPC part palettes
src/engine/                         movement, collision, camera and targeting
src/saves/                          immutable state and IndexedDB adapter
public/assets/classic-shell/         extracted shell assets and provenance
public/assets/islands/san-francisco/ SF street, marker and festival-pass card
tools/create-sf-classic-art.mjs       street composition from preserved vectors
tools/create-sf-map-art.mjs           SF marker using classic island geometry
```

All **98 automated tests pass**, and the TypeScript/Vite production build passes.
A compiled-build browser check completed Early → SF → Early → reload → SF,
including a roof jump, Sam’s pass, backpack continuity and boarding both blimps.
Deployment identity and hosted smoke results are recorded in the root project
status. Earlier standalone completion evidence belongs to the retired build. See the
[current verification checklist](docs/san-francisco-verification.md).

The workspace/shell cleanup checks are recorded in [cleanup verification](docs/cleanup-verification.md).
