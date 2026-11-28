# Country Islands implementation status

Updated November 27, 2026.

For the consolidated model handoff, next SF stages, screenplay and resource
links, start at [HANDOFF.md](../HANDOFF.md). The original classic
landing/creator/introduction was requested after the cleanup but has not been
implemented; the native title remains simplified. The handoff update changes
documentation only.

## Workspace cleanup and integrated native shell

The active game is now `native/`; the preserved Flash/Ruffle reference is
`legacy/`; the earlier Phaser experiment is `archive/earth-prototype/`. Each
project retains its own Git history, and the preserved library, downloads and
existing legacy diagnostics work remain intact. Root commands forward
development, tests, builds and preview to the native project.

The native application now separates its bootstrap, shared title/loading/menu
shell and game session into `src/main.ts` and `src/app/`. Movement, rendering,
island content, guest persistence and adventure UI remain separate modules.
This is an organization change; the playable scope remains four Early rooms
and one SF landing street. Game accounts and cloud saves remain future work.
See [architecture](../native/docs/architecture.md) and the [workspace guide](../README.md).

All 98 native tests and the TypeScript/Vite build pass. The relocated reference
host passes its 35 tests and build. Source-map/library paths, source SWF hashes,
local documentation links and root forwarding commands validate. The native
hosting identity and browser save database names are unchanged.

Compiled-build browser verification covered New Player, Returning Player,
menu → title → resume, Sam's pass, shared map travel to Early, backpack
continuity and a real reload. A fresh local origin also verified the title logo
keeps New Player as the only entry until a guest is started. No browser warnings
or errors were recorded. See [cleanup verification](../native/docs/cleanup-verification.md).

Published to the existing owner-private game:
[play the updated native app](https://classic-native-city2.sugarystrawberry6.chatgpt.site/).
Native source commit: `665e8ea59dcf78385bade23c2bf9ae0d0ccf130f`.
Saved version: `appgprj_6b08ee51546c81919bb7ff0cd996640a~appgver_5657859d0064819195650015b9b60ef3`.
Deployment: `appgdep_6b09ede9b2b88191b7dbcedd6d804f21`, succeeded.
Hosted smoke restored the existing Guest on SF with one item, opened the shared
map, and recorded no warnings/errors. Title evidence:
`evidence/native-shell-title-published.jpg`.

The next section describes the preceding shared-world release and its original
verification.

## Current rebuild: shared Poptropica world and one SF street

The user rejected the standalone San Francisco presentation and approved a
smaller next increment: Early Poptropica remains the base game, and San Francisco
is another island on the same world map. Build only one SF landing street for
visual review before expanding its approved plot.

Implemented locally: the preserved AS2 map parchment, Early island thumbnail,
yellow blimp, wordmark and loading art; a new matching SF island thumbnail;
one world registry and one guest profile spanning both islands; and a new SF
landing street composed from Early vector scenery with new Ferry Building
landmark geometry. The player and Sam use the same extracted classic rig, face,
limbs and animation timelines. Sam's appearance currently uses recolored classic
parts, not a completed custom likeness. Some existing HUD art/font has separate
AS3 provenance, recorded with the assets.

The rejected SF illustration folder, standalone title, seven-room runtime,
quest-specific renderer and puzzle content have been removed from the active
source. The approved story remains in the writing document. Early's four-room
bounded adventure remains playable. SF currently has walking, jumping onto the
Ferry roof, one conversation/pass interaction and return blimp travel; the other
SF districts and full plot are not playable.

All 98 tests and the strict TypeScript/Vite build pass. Tests include world
identity/inventory/state continuity, explicit Early save import, the authentic
blimp-deck arrival, actual SF roof collision and shared NPC render geometry.

[Play the private shared game](https://classic-native-city2.sugarystrawberry6.chatgpt.site/).
Native source commit: `6a3c8af6be03c574e7ddfef11b2d84216df4c776`.
Saved version: `appgprj_6b08ee51546c81919bb7ff0cd996640a~appgver_7632b03e2c248191bc3b472ca38a1dab`.
Deployment: `appgdep_6b09d20f0cd4819185ccbfa8562cf0a9`, succeeded. Audience remains owner-private.

The compiled local UI route passed Early → SF → Early → reload → SF, with a
normal roof jump, Sam's pass, backpack continuity, and boarding both blimps.
No debug controls or injected state were used. No browser warnings/errors were
recorded. Evidence: `evidence/shared-world-map-local.jpg`,
`evidence/shared-sf-roof-local.jpg`, `evidence/shared-sf-street-local.jpg`,
and `evidence/shared-backpack-return-local.jpg`.

Hosted verification restored the previous Early guest at Museum without changing
the old database, opened the shared map, travelled to SF, completed Sam's pass
interaction and reloaded into SF with the pass intact. No browser warnings/errors
were recorded. Published captures: `evidence/shared-world-map-published.jpg` and
`evidence/shared-sf-street-published.jpg`. This is the accepted visual/travel
slice; the rest of SF awaits the user's visual review.


## Retired SF implementation — rejected presentation

The retired standalone native adventure implemented the approved recursive
self-improvement story across seven connected rooms: Ferry Building waterfront,
Mission alley, repair workshop, Golden Gate pavilion, Pier 33, Alcatraz approach
and fictional exhibition annex. It includes original SVG scenery/NPCs/items,
classic native player movement, pointer arrows, blimp arrival, guest Continue,
paged conversations, illustrated item cards, inventory use, two arrangement
puzzles and the bridge shipment investigation.

MORROW's better successors approve larger upgrade experiments and RAM orders.
The final controls hold new upgrades/orders, protect CURRENT HOST, stop BUILD
NEXT VERSION, test released caddies and route all three memory collections home.
Completing the routes grants one medallion and changes waterfront dialogue.
This is scripted fiction; it makes no live AI calls or real orders.

All 97 automated tests and the strict TypeScript/Vite build pass. A complete
compiled-build playthrough used ordinary pointer drags/clicks and game UI. It
collected the loft folder, solved the manifest, traced the empty caddy, obtained
tools and ferry clearance, climbed Alcatraz, protected the host and completed the
returns. Wrong arrangements remained editable. Real reloads after the manifest
and after completion restored the inventory/room, medallion and completed
journal. No browser warnings/errors were recorded. Diagnostics were read only.
See [verification details](../native/docs/san-francisco-verification.md).

Evidence: `evidence/sf-completion-local.jpg` and
`evidence/sf-medallion-reloaded.jpg`.

The former seven-room build was published at the same URL now used for the
shared-world rebuild; the identifiers below describe that retired release.
Native source commit: `ab660a5408f82ba390df559c84ac789871fcd975`.
Saved version: `appgprj_6b08ee51546c81919bb7ff0cd996640a~appgver_fbed528e01f08191928fcee416ac108d`.
Deployment: `appgdep_6b09b75a7bb88191b16f85e4faf98dfb`, succeeded.
Audience remains owner-private. Hosted smoke verification loaded the published
bundle, created a fresh SF guest, completed Sam's opening dialogue/choice,
restored the pass and receipt through reload/Continue, crossed the Mission and
entered the correctly aligned workshop door. No browser warnings/errors were
recorded. Captures: `evidence/sf-title-published.jpg` and
`evidence/sf-workshop-published.jpg`. The full completion route was verified
locally, rather than repeated in full on the hosted origin.

The runtime uses TypeScript and Canvas, with no Flash/Ruffle/SWF/WASM execution.
Guest identity and saves are local; accounts, cloud saves, full creator,
inter-island blimp travel, final animation/art polish and new-player pacing tests
remain open. Memory transport is represented by the dispatch completion panel,
rather than a separate travel animation. The native classic player rig/parts
remain preserved reference assets; new SF illustrations are original. This is a
first playable, not exact parity with the complete historical shell.

Early reference adventure and its existing guest database remain separate at
`?adventure=early`. A full historical island port is still outside the country
pilot prerequisite.

## Previous published increment: Early connected adventure

[Play the private game](https://classic-native-city2.sugarystrawberry6.chatgpt.site/).
Source commit: `50cefdb4fdee4c1f5f06ecd06c1f61d99540d89b`.
Saved version: `appgprj_6b08ee51546c81919bb7ff0cd996640a~appgver_79467164d970819194c123a55fce61ac`.
Deployment: `appgdep_6b09213c47188191bced7c938f53f05f`, succeeded.
Audience remains owner-private.

Hosted smoke verification loaded the new production bundle, entered Pit and
returned to Main Street, then entered Museum and opened guide dialogue. A
manual save, reload and Continue restored Museum. Guest progress reported real
commits, and the browser recorded no warnings/errors in the checked session.
Published captures: `evidence/native-adventure-published.png` and
`evidence/native-adventure-published-dialogue.png`.
The complete pig-return/reload route above was verified on the local compiled
production build; it was not repeated in full on the hosted origin.

The user's revised goal is the reusable mechanics needed for original country
islands. Full Early Poptropica completion is no longer a prerequisite. This
increment supplies four linked rooms (Main Street, Museum, village and Pit),
click-to-approach exits/NPCs/pickups, dialogue choices, inventory/use, a partial
pig-return task and real local guest persistence. Room/content contracts are
separate from general interaction, movement and save rules.

79 automated tests pass, including actual geometry traversal, link/asset checks,
quest idempotence, strict profiles and compare-and-set save conflicts. The strict
TypeScript/Vite build and three-room asset provenance check pass. The shipped
runtime executes no Flash, Ruffle, SWF or WASM.

A local production-build UI playthrough entered and left Museum, chose guide
dialogue, descended Pit, collected the pig, reloaded with its card, climbed out,
walked to the village and used the pig on its owner. After another reload the
inventory remained empty, the task remained complete and the owner acknowledged
its return. Gameplay used ordinary pointer drags/clicks and game UI; diagnostics
were read only. No teleport, injected item or quest edit was used. No browser
warnings/errors were recorded. Screenshots are in `evidence/native-adventure-*`.

The complete original island, dynamic NPC poses/cast, enemy/scenery/moving-ledges
behavior, exact shell parity, creator, map/blimp travel and game accounts/cloud
saves remain open. The Museum guide reuses an original pixel settler, test
dialogue is authored, ad corridors are skipped and Pit moving ledges are frozen.
This is a partial task, not a medallion/full-island completion.

See [adventure verification](../native/docs/adventure-verification.md)
and [country authoring](../native/docs/country-authoring.md).

## Previous published increment

Published private build:
[Classic Native City2](https://classic-native-city2.sugarystrawberry6.chatgpt.site/).
Native source commit: `19c0c1e7afa47b87c3f2ff46957b2624e4432dfd`.
The current hosted build passed the eight-tick crouch replay check, with no
browser warnings/errors recorded. The final screenshot is
`evidence/native-city2-m1b-published.png`. The earlier increment's pointer jump
and rope replay observations remain historical evidence below.

## M0 Reference baseline

The source inventory is implemented and verified. A reproducible export maps
15 preserved scene files, 31 exit placements, 496 collision instances, six actual
quest pickups, NPC return actions and the quest's state fields. It pins 25 source
file hashes. A clean FFDec re-export reproduced the machine-readable map byte
for byte.

- [Source map notes](../legacy/docs/reference/early-source-map.md)
- [Source map data](../legacy/docs/reference/early-source-map.json)

Source mapping is not a completed reference playthrough. A fresh local test
session passed the original creator and welcome sequence, selected Early
Poptropica on the map and reached City2 Main Street. Its guest checkpoint was
exported through the visible Save tools panel as
`early-poptropica-maroon-chicken-entry.save.json`; a screenshot is saved in
`evidence/early-reference-fresh-main-street.png`.
The full quest, intermediate-save continuation, completed-save persistence and
broader source/native movement comparisons are still open. Existing earlier navigation
and guest-restore observations retain their limited scope.

Important recovered save behavior: consumed items remain in a removed-item list
as well as their quest flags, preventing them from respawning on revisits. The
native save schema must retain that distinction when M2 begins.

## M1 Native fidelity

Implemented in the existing native game:

- Filled platform/rope polygons, original wall regions, slope speed projection
  and narrow-body wall contacts/pushing.
- Source-derived rope capture, 8-unit ascent, 12-unit descent, top guard, hold and
  sideways release, with the recovered climb and push poses.
- Source-derived pupil tracking, gaze-driven eyelids, idle blinking and persistent
  mouth transitions, with independent character-instance state.
- Source-configured entry and base ground, replacing the first demo's flat
  floor and inset conveniences. Unported destinations have an explicit demo
  return notice.
- Native world-input recording, player/camera snapshots, source hashes,
  deterministic replay verification and JSON export behind `?debug=1`.

Fifty focused regression checks pass across movement, collision,
climbing, camera, face behavior and input replay. Character state advances on
every source tick, retaining transitions even during rendering catch-up.

Browser diagnostics observed climbing to y734.26, holding on release, and exiting
sideways to land on the original blimp deck at y758. A 51-tick climb recording
replayed with identical player and camera states. This used the isolated rope
fixture and single-tick controls, not a normal quest playthrough. An automated
regression separately traverses from the actual street onto the rope and deck.
After fixed-tick character integration, another 13-tick browser trace matched.
The browser download event timed out, so JSON file download remains unverified.

### Second build increment: measured motion and down-arrow behavior

Crouching and duckroll now use source poses, held frames, face actions, recovery
and the reduced collision body. Drop-through remains script-gated; City2 does
not enable it. Actual native pointer input triggered duckroll in the browser.

A separate, explicitly labeled local diagnostic reference collects read-only
AS2 state. The original library is unchanged. Its derived binaries and probe
manifest have pinned hashes and reproducible exports; ten offline guardrail
tests pass in addition to the reference adapter's 35 existing tests.

Actual reference captures now cover a rightward run/release, a partial leftward
run and a jump. The source sequence is parent movement, collision, camera, then
the child jump callback. Native simulation now splits those phases, preserving
the first jump displacement on the fourth held-input tick and using cached
pointer offsets for the impulse.

The run revealed horizontal MovieClip position quantization. Before correction,
35/348 accepted one-step predictions and 43 cumulative predictions had deltas.
After correction, all 367 compared ticks across the two grounded recordings
match their captured numeric/state values, including cumulative runs. One
additional tick is explicitly skipped because its source state is undefined.
See [comparison scope](../native/docs/source-comparison.md).

Trace schema 2 marks the post-avatar-timeline boundary and includes room and
character provenance. The visible JSON view was exported and parsed, and an
eight-tick crouch recording replayed exactly. File download remains unverified.

The fidelity gate is still open. Climbing/roof comparisons, documented visual
tolerances, remaining Flash event phases, all required mechanics and final
visual review remain work.
The new room boundary notice is intentionally not an authentic room transition.

## Current next milestones

The old full-Early gate is superseded, not completed. M2 reusable interactions
and local saving are implemented, with a normal UI quest/reload run on the local
production build and room/dialogue/save smoke checks on the private hosted build. M3 classic shell/creator/map/blimp and later own
accounts/cloud saves remain open. Country authoring can start after usable M2
contracts, alongside M3. The United States/San Francisco setting is selected;
its Out of Memory premise is approved and its first playable slice is specified. Specialized old
mechanics are added when needed rather than blocking new content in advance.
