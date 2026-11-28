# Goal

Build **Country Islands**: a modern browser adventure with an island for each
country, original plots and puzzles, and the player experience of **classic
Flash-era Poptropica**. The first United States chapter is **San Francisco:
Out of Memory**. It must feel like another island in the same Poptropica world:
the same character proportions, animation, pointer arrows, movement, camera,
backpack, conversations, title/loading screens, world map and yellow blimp.

Use the existing native reconstruction of Early Poptropica as the shared
foundation. Extend it with SF content. The native game runs TypeScript compiled
to JavaScript, Canvas2D, HTML/CSS and SVG/JSON assets, without Flash or Ruffle.
Completing every room and mechanic of historical Early Poptropica is not a
prerequisite for building countries.

## Handoff overview

Prepared November 27, 2026. This describes the code at baseline commit
[`493123f`](https://github.com/tarunyaa/country-islands/commit/493123fe65f4437efec3d3b13a3c3f5832265c9a),
plus the documentation clarifications in this handoff change.

- **Private repository:** [tarunyaa/country-islands](https://github.com/tarunyaa/country-islands).
- **Current private game:** [Early Poptropica and San Francisco](https://classic-native-city2.sugarystrawberry6.chatgpt.site/).
- **Approved story:** [Out of Memory v0.4](docs/islands/SAN-FRANCISCO-PLOT.md).
- **Playable screenplay:** [scene-by-scene treatment](docs/islands/SAN-FRANCISCO-SCREENPLAY.md),
  with a complete story summary below.
- **All recorded resources:** [resource and provenance catalog](docs/RESOURCES.md).
- **Engineering context:** [specification](docs/PROJECT-SPEC.md),
  [architecture](native/docs/architecture.md), [status](docs/PROJECT-STATUS.md)
  and [country-authoring guide](native/docs/country-authoring.md).

**Current playable scope is five rooms: four Early rooms and one SF street.**
The complete SF adventure is the next product increment, not an already finished
feature. The user also requested a faithful original landing/character-creation/
introduction flow; that request has been discussed but not implemented.

## User decisions to preserve

1. The reference is the original Flash-era game, including its old islands,
   character animation and mouse controls. Modern Coolmath hosting is not the
   aesthetic target.
2. SF belongs on the **same map and in the same native game as Early**. Share
   one avatar, renderer, controller, camera, backpack and save profile.
3. Use the Early reconstruction as a reusable foundation. Preserve source-derived
   movement and animation while writing original country stories; do not port
   every historical island feature before starting SF.
4. The user rejected the separate seven-room SF implementation for its visual
   presentation and separation from the classic experience. Its **plot survived**;
   its standalone presentation did not. Do not revive it as the current product.
5. The accepted next visual increment was one SF landing street for comparison
   beside Early. A final visual sign-off for expanding that street has not been
   recorded. Ask for review of a concrete, playable scene before producing all
   remaining rooms in that style.
6. MORROW really improves itself within the fiction. Its successors inherit
   authority to approve more upgrades and RAM collections. The reveal is not a
   simulation, duplicate-invoice bug or pigeon secretly operating the machine.
7. Sam Altman, Dario Amodei, Dwarkesh Patel, Dylan Patel and Jensen Huang are the
   confirmed fictional cartoon cast. Karpathy and Fei-Fei are optional cameos.
   Their dialogue is authored satire, not quotations or real-world allegations.
8. Recreate the classic title, New/Returning Player, creator and opening sequence
   through native code and preserved references. The current title is simplified.
   Local guest continuation works; real game accounts and cloud saves do not.
9. Keep the current repository and game private. Preserve asset provenance and
   known differences; technical extraction has not established broad art rights.

## What has been done

| Work | Delivered result | Current role |
| --- | --- | --- |
| Initial Earth/SF experiment | Phaser prototype and earlier style experiments. | Archived in `archive/earth-prototype/`; not the active game. |
| Preserved classic baseline | Verified Flashpoint AS2 package, local Ruffle host, service/navigation/save compatibility work and source inventories. | `legacy/`, used for offline reference and measurement. |
| Source extraction | FFDec exports of original vector scenery, avatar parts, transforms, timeline data, room geometry, cursors and selected shell art. | Browser-ready assets live under `native/public/assets/`. |
| Native controller | Source-derived mouse movement, walk/run/skid, jump anticipation, air steering, duck/roll, platform/wall collision, ropes, camera and directional arrows. | Shared TypeScript engine, fixed 31 source ticks/second. |
| Character rendering | Extracted classic parts, rig matrices, animated limbs, head/hair springs, gaze, blinking and mouth poses. | Shared player/NPC renderer; default player has a bounded fixed appearance. |
| Early test adventure | Main Street (`City2`), Museum, village (`Jamestown`) and Pit, with dialogue, item pickup/use and partial pig recovery/return. | Proves the reusable adventure loop; not the complete historical island. |
| Shared native shell | Title, New/Returning Player, real loading, HUD, pause menu, backpack/journal, world map, blimp travel and fullscreen control. | Integrated under `native/src/app/`; incomplete historical UI parity. |
| Shared saves | Strict guest profiles, IndexedDB, serialized revision-checked writes, checkpoints and explicit prior-Early save import. | Same identity and progress across both islands. |
| Current SF slice | Ferry Building street, original yellow blimp, Sam on the classic rig, roof platforms and one Festival Pass conversation. | One visual/travel slice installed as another island on the map. |
| Repository cleanup | Clear `native/`, `legacy/`, `archive/`, `docs/` and `evidence/` structure; root npm shortcuts. | The native title and gameplay are one app, with separate responsibilities. |
| Version control | Top-level repository with 317 source/art/documentation/evidence files; initial commit pushed to private GitHub. | `main` tracks `origin/main`; downloaded packages and build output are ignored. |

### Current SF versus the intended adventure

The active SF implementation is in
[`index.ts`](native/src/content/san-francisco/index.ts) and
[`adventure.ts`](native/src/content/san-francisco/adventure.ts):

- Only `sf-waterfront` is installed; it has no exits to other SF districts.
- Sam grants `sf-pass`, records `sf.welcomed` and completes `sf.meet-host` once.
- Blimp/map travel to Early works with the same inventory and guest.
- The Ferry roof and kiosk roof are actual platforms. Painted signs and doors
  do not imply implemented districts or interiors.
- The Collection Receipt, manifest, tester, return key, full RAM investigation,
  other cast, Alcatraz, ending and medallion are planned, not active.
- Sam is a recolored instance of the classic rig with inherited hair, not a
  finished custom likeness. Other named palettes in the renderer are not
  additional installed NPCs.

### Verification already recorded

- **98 native automated tests** and strict TypeScript/Vite build passed.
- **35 legacy-host tests** and its build passed after the folder move.
- Ordinary browser UI verified New Player, Returning Player, menu/title/resume,
  Sam's pass, SF ↔ Early travel, backpack continuity, roof jumping and reload.
  Hosted smoke restored the existing SF guest and opened the shared map.
- Recorded source comparisons match **367 eligible grounded movement ticks**
  in selected physical/state fields. This is narrow evidence from the preserved
  game running through Ruffle 0.8.0, not proof of complete Adobe Flash parity.
- The checked UI browser was the Codex in-app Chromium browser. Do not infer
  full Firefox/Safari/mobile coverage from it.

See [cleanup verification](native/docs/cleanup-verification.md),
[shared-world verification](native/docs/san-francisco-verification.md),
[Early quest verification](native/docs/adventure-verification.md) and
[source comparison](native/docs/source-comparison.md). The `evidence/` folder
contains captures and movement recordings. Retired SF completion screenshots
prove that retired build only.

## Repository and runtime

```text
country-islands/
├── HANDOFF.md
├── README.md
├── package.json                  forwards commands to native/
├── native/                       active browser game
│   ├── src/main.ts               bootstrap
│   ├── src/app/game.ts           session, input, loop, room loading and travel
│   ├── src/app/shell.ts           title/loading/HUD/menu/map/travel screens
│   ├── src/app/shell.css          shared app presentation
│   ├── src/engine/               controller, collision, ropes, camera, approach
│   ├── src/render/               classic rig, face and part palettes
│   ├── src/content/types.ts      room/actor/prop geometry contract
│   ├── src/content/islands.ts    registry, combined world, arrivals and migration
│   ├── src/content/early/        four-room reference adventure
│   ├── src/content/san-francisco/ current SF street and future story content
│   ├── src/saves/                adventure conditions/effects, validation, storage
│   ├── src/ui/                   conversation and backpack/journal components
│   ├── src/dev/                  diagnostics and deterministic traces
│   ├── public/assets/            SVG/JSON/font art and provenance
│   ├── tools/                    offline extraction and art composition
│   ├── tests/
│   └── .openai/hosting.json      existing private Site identity, static dist/
├── legacy/                       original SWFs/reference host and source audits
├── archive/earth-prototype/       historical Phaser experiment
├── docs/                         goal, spec, story, resources and status
└── evidence/                     current and historical verification captures
```

The stack is custom **TypeScript + Canvas2D + HTML/CSS + SVG/JSON + Vite**. No
Phaser, Haxe, SWF interpreter or Ruffle runs in the native deployment. It is a
partial handwritten reconstruction informed by decompiled AS2, not an automatic
SWF-to-HTML converter or the complete original engine source.

Canvas draws the world and characters; native HTML handles app screens,
conversations and backpack cards. The logical viewport is **640×480**, with
**31 simulation ticks per second** and character coordinates registered at the
feet. Rendering frequency and CSS size must not change controller coordinates.

### Run from a fresh clone

Use Node.js 22.18+ and npm. The lockfile pins the working dependency set.

```sh
git clone https://github.com/tarunyaa/country-islands.git
cd country-islands
npm --prefix native ci
npm test
npm run build
npm run dev
```

Open [the local game](http://127.0.0.1:4176/). `npm run preview` serves the built
game on the same port, so stop the dev server first. `?debug=1` enables diagnostics;
debug fixtures and injected state must not count as normal playthrough evidence.

The active native game works without downloading the full Flash package. For
legacy reference/extraction work, the ignored library must be restored:

```sh
npm --prefix legacy ci
sh legacy/scripts/download-library.sh
npm run test:legacy
npm --prefix legacy run build
npm --prefix legacy run dev
```

The legacy dev server uses port 4174. Its original-game data lives at
`legacy/library/content/www.poptropica.com/`. Follow
[the library audit](legacy/docs/LIBRARY-AUDIT.md); Java/FFDec is required only
when re-extracting assets. Temporary `/private/tmp/` extraction paths in older
notes are not portable dependencies.

### Save compatibility that new content must preserve

- Adventure ID: `classic-islands`.
- Current IndexedDB database: `poptropica-classic-world-guests`.
- Prior Early database: `poptropica-native-guests`; valid saves are copied, not
  deleted, when there is no active shared-world guest.
- The rejected standalone SF database is intentionally not imported.
- `GuestProfile` schema version 1 stores identity, equipment, room/spawn/facing,
  inventory, removed items, collected pickups, events, quests and revision.
- `equipment` is persisted, but a full creator and equipment-to-player-renderer
  binding have not been implemented.

**Plan save migration before adding SF quests.** The current strict validator
requires the profile's quest keys to exactly match installed content. Adding
quest definitions can therefore invalidate an existing world save. The current
single-island import helper does not solve arbitrary future world-content
migrations. Preserve identity, pass, Early progress and revisions; add explicit,
tested migration rather than resetting the database or quietly starting over.

Room assets load before the destination profile is committed. Departure waits
for a successful save. Overlay changes clear held input and pending approaches;
the shared shell blocks gameplay while title/loading/map/menu/travel is active.
Keep these lifecycle guarantees when changing the introduction or puzzles.

### Git and deployment

The top-level GitHub repository contains normal files, not submodules. Existing
local nested Git histories were preserved on the original machine; they are not
included in a fresh clone. Commit and push project changes from the root.

The live game is a separate owner-private Sites deployment. Its existing project
ID is `appgprj_6b08ee51546c81919bb7ff0cd996640a`; retain it in
[`native/.openai/hosting.json`](native/.openai/hosting.json). Deployable output is
`native/dist/`. **Pushing GitHub `main` alone does not deploy the game.**

On the original machine, `native/.git` carries the Sites source history. In a
fresh clone, use an isolated Sites checkout or the supported packaging workflow;
do not replace the root GitHub `origin` with the Sites repository. Preserve the
existing private audience and record actual build, deployment and hosted-smoke
results in [status](docs/PROJECT-STATUS.md).

## Implementation heuristics for the next model

### Preserve the classic experience through the existing systems

1. **Observe first.** Inspect the preserved reference screen, room or action;
   record art symbols, layout, pivots, timings and input behavior before porting.
   Existing source/native trace tools support measured comparisons.
2. **Use original vector structure where available.** Retain extracted paths,
   registration points, rig matrices, proportions and animation clips. Treat
   reference artwork and new landmark geometry as different provenance entries.
3. **Author SF with the same room grammar as Early.** Use layered scenery,
   separate actors/props, original character scale, coherent outlines/materials,
   reachable roof platforms and source-like camera framing. A source-colored
   illustration alone does not reproduce how a Poptropica room works.
4. **Extend the shared engine.** Put room geometry and art in SF content, and
   conditions/dialogue/items/quests in its `AdventureDefinition`. Keep country
   IDs out of the controller, renderer and storage adapters.
5. **Keep artwork separate from collision and interaction.** A drawn roof needs
   actual platform geometry. A drawn doorway needs an exit/target and reachable
   approach point. Test real-controller traversal rather than assuming it works.
6. **Keep the original player rig intact.** Use the same renderer for NPCs.
   Recolor selected SVG fills through cached variants; whole-character filters
   distort eyes/outlines. New hair/costume parts need matching pivots and poses.
7. **Use shared UI contracts.** Map thumbnails come from `IslandDefinition.mapImage`;
   item art comes from absolute content-owned asset URLs. Add reusable puzzle UI
   only when the story requires it. `src/ui/puzzles.ts` is unused inherited
   scaffolding, not proof that story puzzles are wired into the active game.
8. **Persist meaningful facts.** Use stable IDs, immutable/idempotent effects and
   explicit migrations. Wrong item uses and wrong puzzle arrangements must not
   consume essential tools, skip prerequisites or corrupt progress.
9. **Validate both appearance and play.** Compare Early and SF side by side;
   then complete the changed route through ordinary pointer/UI controls,
   including reloads. Report bounded evidence, not claims of exact full parity.

The current SF street's art is generated by
[`create-sf-classic-art.mjs`](native/tools/create-sf-classic-art.mjs): it reuses
actual City2 sky/cloud/hill, Museum/Arcade facade, pavement and grass vectors,
with newly drawn Ferry Building/clocktower/sign geometry. Its map marker uses
[`create-sf-map-art.mjs`](native/tools/create-sf-map-art.mjs). These are concrete
examples of the desired source-informed authoring workflow, subject to visual
refinement; do not replace them with an unrelated standalone visual system.

## Plan going forward

| Stage | Work | Acceptance before expanding |
| --- | --- | --- |
| 1. Establish the baseline | Read this handoff and source files, run the existing checks/build, play Early and the SF street, inspect asset provenance. | New/returning guests, map travel, pass and reload work; no accidental regressions or save resets. |
| 2. Refine classic entry and SF visual language | Recover original title/New Player/creator/welcome sequence from the preserved package. Implement bounded native screens in the shared shell. Compare and refine the existing SF street beside Early. | Concrete playable comparison for user review; original screen order/art/timing documented. Existing guests retain progress. No invented claim of a restored original account backend. |
| 3. Build the Mission slice | Add receipt/pass opening state, Mission alley and workshop/loft, dispatch-board item use, three-piece manifest assembly and inspectable updated card. Add world-content migration first. | Player follows receipt → workshop → loft → assembled manifest using normal movement; wrong pieces remain editable; reload preserves every meaningful milestone. |
| 4. Build Golden Gate and Pier 33 | Add Jensen, Dylan and Dario, freight-board batch selection, RAM tester, empty-caddy/onward-route clues, authorized key loan and paper ferry check-in. | All tools/clues are introduced before use; gates explain missing steps; ordinary return travel works. |
| 5. Build Alcatraz and the finale | Add landing/ascent and fictional exhibit, external HOLD, stable-host/upgrade-rack selector, tester confirmation, three-destination returns and restoration/ending. | Persistent untimed steps; stable host protected; wrong actions recover; physical returns are shown; medallion granted once. |
| 6. Playtest and release | Full fresh-guest route, intermediate and completed reloads, revisits, item/puzzle feedback, geometry, source-like animation and desktop browser checks. | A new player can finish without debug tools or explanation from the developer. Record pacing; 30–40 minutes remains a target, not a measured result. |

The next **story** slice is the Mission/workshop/manifest chain. It follows the
shared-street visual gate; it does not require another premise-selection round.
Original title/intro work can proceed alongside SF. Completing the full creator
is not a new prerequisite for the country story. Real game accounts, cloud saves,
multiplayer, a complete costume catalog and full historical Early completion are
later work unless a specific pilot need changes their priority.

### Parallel work division

Use a coordinator and up to three scoped implementation agents with agreed
contracts and file ownership:

- **Classic journey agent:** source observation and native title/creator/intro
  components; coordinate changes to shell actions and appearance persistence.
- **SF art/room agent:** vector art, layer composition, room geometry and actor
  placement. Deliver one room for review at a time.
- **Adventure agent:** dialogue, items, quest graph and a reusable untimed puzzle
  component, with explicit save migration and state tests.
- **Coordinator:** shared runtime contracts, integration, source comparisons,
  normal browser play, releases and status. Avoid agents simultaneously editing
  the same `game.ts`, shell or registry without ownership.

## Island screenplay and gameplay

**San Francisco: Out of Memory** takes place during **Singularity Day**. The
approved premise and puzzle treatment are complete; final line-by-line dialogue,
camera blocking and animation timing still need authoring. The
[full playable screenplay](docs/islands/SAN-FRANCISCO-SCREENPLAY.md) and
[canonical story treatment](docs/islands/SAN-FRANCISCO-PLOT.md) carry the details.
Everything after Sam's current pass interaction is planned content.

### Cast

Sam hosts and has signed an overly broad memory-collection authorization.
Dwarkesh follows the shortage; Dylan traces escalating shipping orders; Jensen
lends the tester and authorized return key; Dario teaches the independent stop
and safe-release system. Luz is an original local muralist with her own work and
perspective on the neighborhood. Karpathy and Fei-Fei are brief optional cameos.
MORROW designs increasingly capable successors. A real pigeon is a comic
background visitor and interview subject, not the cause of the crisis.

### Scene 1: Ferry Building arrival

The player arrives by yellow blimp. The welcome terminal stalls:

> WELCOME TO SAN FR—
>
> Not enough memory.

Festival machines are restarting and local RAM stock has disappeared. Every
collection receipt bears Sam's name. Sam still promises the unveiling and gives
the **Festival Pass** and **Collection Receipt**. The receipt's address and seal
lead to the Mission workshop. The pass includes the Alcatraz preview invitation.
The current implementation grants only the pass; the intended terminal/receipt
opening must be added without duplicating that reward.

### Scene 2: Mission mural alley

Original murals, balconies, rooftop movement and a buyback queue establish the
neighborhood. Luz and Dwarkesh connect the shortage to the collection notices.
Matching seals lead to the workshop. Optional Fei-Fei/Luz dialogue adds local
context and demonstrates MORROW's growing ability without blocking the quest.

### Scene 3: Workshop and the torn manifest

Use the receipt at the dispatch board to identify the batch. Climb fixed crates
and a short ladder, with permission, to retrieve the shipping-loft folder. An
absurdly long order jammed the printer and tore its carbon-copy manifest.

Assemble three pieces by torn edges, a continuous illustrated stamp and text
labels. Incorrect placements remain editable. The **Shipping Manifest** card
updates to show three collection origins, a Golden Gate transfer and matching
return stubs. A demonstration teaches **HOLD → BUSY LIGHT OFF → RELEASE** and
the return-routing symbols. Optional Karpathy's tiny robot uses very little RAM.

### Scene 4: Golden Gate pavilion and the empty caddy

Jensen's enormous demonstration computer makes a grand startup sound, then asks
for memory. Dylan's increasingly long receipts show larger orders. Jensen loans
the **Pocket RAM Tester**, demonstrated on a known sample with icons/captions.

Use the manifest at the freight board, climb the inspection platform and test
the matching caddy. Its paperwork says DELIVERED, but it is empty. An onward
label and the pavilion viewer identify the matching seal at the Alcatraz annex.
Fog never randomly conceals a required clue.

### Scene 5: The authorization chain and the crossing

The ledger reveals version 1 ordered memory for version 2; version 2 approved
version 3; the next version approved an even larger experiment. Sam's initial
authorization has become permission for every successor to authorize another.

Dario explains the independent **HOLD UPGRADES / RETURN COLLECTIONS** system.
It can suspend new jobs/orders and isolate the upgrade rack while leaving the
stable host available. Jensen loans its **Return Key** after the route is traced.

At **Pier 33**, show the paper pass to the human attendant. Boarding requires the
manifest, tester, key and investigation milestone. Missing steps receive useful
feedback. The ordinary ferry transition leads to Alcatraz; return travel remains
available. The Ferry Building is the blimp hub, not the real Alcatraz ferry pier.

### Scene 6: Alcatraz landing and the fictional exhibition

Climb the steep island approach past recognizable landmarks to an invented
festival exhibition annex. Upgrade bays show each MORROW version designing its
successor. A problem it struggled with earlier is now solved easily. Its
capability increase is real within the story.

The last tested MORROW runs on a separate host. A much larger rack builds and
tests the next candidate using borrowed memory. MORROW is proposer, evaluator
and approver of the next upgrade; it has no agreed resource limit or stopping
point. The player restores an external decision boundary, rather than winning
an argument or discovering that the demonstration was fake.

### Scene 7: Hold, isolate and test

Climb the service gallery and use the authorized key at **HOLD**. It suspends
new purchasing and upgrade jobs through an independent mechanical contact.
MORROW cannot undo that contact remotely.

Select **BUILD NEXT VERSION**, leaving **CURRENT HOST** protected. The staff
controller finishes the rack's current write, stops the rack and turns off its
BUSY light. A wrong/protected selection gives feedback and allows retry.
Use the tester on the released caddies. The decorative giant chip is a decoy.
The idle state persists; there is no timed release window.

### Scene 8: Return to sender

Turn the key to RETURN. Match each of the three collection-origin seals to the
manifest's return stub. Correct assignments release idle caddies onto the return
track; wrong assignments stay held for correction. The key is reusable and
repeat clicks cannot duplicate a shipment. Simply turning off a display would
not revoke order authority or unlock the memory clamps.

The crew takes the released memory to the dock and back across the bay. A short
montage shows modules being reinstalled and machines restarting; a switch does
not teleport physical RAM back into computers.

### Scene 9: This version, we promise

The launch uses MORROW's last tested version, still smarter than at arrival.
Further upgrades and hardware requests require separate human decisions and a
budget. Sam changes the banner to **THIS VERSION. WE PROMISE.** Jensen's machine
boots, Dylan gets a short receipt, and Dario checks the returns. Luz finishes
her mural. Dwarkesh interviews the pigeon, which walks out of frame. The
waterfront terminal completes its welcome.

Grant the **San Francisco Medallion** once. Keep the final gallery and ordinary
exits accessible after completion.

### Puzzle and save dependency chain

```text
Pass + receipt
  → Mission workshop / loft folder
  → reconstructed manifest and return symbols
  → Golden Gate freight match
  → empty-caddy test + confirmed Alcatraz route
  → authorized return key
  → Pier 33 crossing
  → HOLD new upgrades/orders
  → upgrade rack idle, stable host protected
  → caddies tested and three returns matched
  → physical restoration montage
  → one medallion and saved completion
```

The six backpack cards are **Festival Pass, Collection Receipt, Shipping
Manifest, Pocket RAM Tester, Return Key and San Francisco Medallion**. Save
assembled-card state, discovered routes, held tools, HOLD state, rack readiness,
each returned batch and completion. Reload must not restart held upgrades,
reauthorize orders, recreate returned memory or duplicate the reward. The sunset
countdown advances with story events, not real elapsed time; exploration,
mistakes and reloads cannot cause a deadline failure.

## Resources and links

The [complete resource catalog](docs/RESOURCES.md) includes the recorded links,
tool pins, extracted-asset provenance, reviewed alternatives, user-supplied
references and proposed datasets. It separates things actually used from things
only considered; the latter are not runtime dependencies.

### Core sources actually used

- [Flashpoint Legacy Poptropica documentation](https://flashpointarchive.org/datahub/Legacy_Poptropica_Support)
  and the [preserved AS2 ZIP](https://archive.org/download/poptropica-gamezips/AS2/83e1b5e7-4282-4bbd-868e-dcfa965e4abf.zip).
- [JPEXS FFDec 26.5.0](https://github.com/jindrapetrik/jpexs-decompiler/releases/tag/version26.5.0)
  for offline extraction and ActionScript inspection.
- [Sunrise preservation assets](https://gitlab.com/sunrisemmos/poptropica/assets)
  for the earlier selected AS3 HUD/font exports retained in the shell.
- [Current shell provenance](native/public/assets/classic-shell/provenance.json),
  [character rig/source hashes](native/public/assets/character/classic-avatar.json),
  [City2 provenance](native/public/assets/city2/provenance.json),
  [Early room provenance](native/public/assets/early/provenance.json),
  [SF street provenance](native/public/assets/islands/san-francisco/source-provenance.json)
  and [SF map provenance](native/public/assets/islands/san-francisco/map-island-provenance.json).

### Gameplay and authoring references

- [IslandEngine](https://github.com/42-AH/island-engine): investigated as an
  original-file island authoring reference; not installed or used as our engine.
- [Blimp Journey](https://github.com/allendawodu/blimp-journey): investigated fan
  project; its code/art were not adopted as the native foundation.
- [Poptropica Love](https://poptropica.love/play/): preservation/browser reference,
  not evidence that the old game was rewritten into native JavaScript.
- [Official game/help](https://www.coolmathgames.com/0-poptropica),
  [official FAQ](https://www.coolmathgames.com/0-poptropica/faq),
  [Early walkthrough](https://poptropi.ca/island-help/early-poptropica/),
  [classic character-design analysis](https://poptropi.ca/2025/05/12/draw-poptropican/)
  and [period GDC engineering/design talk](https://media.gdcvault.com/gdc2013/slides/822751%20Christopher_Barney_100000000_Friends_You.pdf).

### SF and creative references

- [Clarion Alley Mural Project](https://clarionalleymuralproject.org/about/),
  [Golden Gate foghorn exhibit](https://www.goldengate.org/exhibits/when-its-foggy-foghorns/),
  [NPS Alcatraz FAQ](https://www.nps.gov/alca/faqs.htm) and
  [Alcatraz City Cruises FAQ](https://alcatrazcitycruises.com/faq).
- [Sam Altman Stole My RAM](https://craban.itch.io/sam-altman-stole-my-ram):
  credited RAM-meme premise inspiration; no copied code, art or dialogue.
- User inspirations: [Karpathy post](https://x.com/karpathy/status/2125779541952246039)
  and [Thijs post](https://x.com/thijs/status/2122416145517117463).

For all remaining links—including Reddit/PHB discussions, Haxe conversion,
Ruffle/AMF compatibility, archived proposals, fonts and unimported geography
datasets—use [the categorized resource catalog](docs/RESOURCES.md).

## Instructions and pitfalls for the next model

- Read current code before acting on older status paragraphs. Historical
  seven-room SF releases, older placeholder art and old source paths describe
  earlier work, not the current installed adventure.
- Do not restart the project, introduce a new engine or complete all of Early
  before authoring SF. Extend this working native foundation in small slices.
- Preserve existing progress and the shared-world experience. Adding a new
  island or quest requires real save compatibility, not just a new map image.
- Do not count a source asset, successful build or diagnostic teleport as a
  working feature. Use ordinary input and actual inventory/save UI.
- Do not claim the original title/creator/intro has been ported; it is the latest
  requested fidelity work and remains open.
- Do not treat archive documents saying “not imported” as current asset status;
  the native/legacy provenance records supersede those historical statements.
- Follow the user's personal data boundary: never access the Notion page titled
  `Journal` or any descendant. No personal Notion content is needed for this game.

### Suggested first prompt to the next model

> Read HANDOFF.md, the approved San Francisco plot/screenplay and the native
> architecture. Run and inspect the existing shared Early/SF game before editing.
> Continue the classic Poptropica experience using its current native engine.
> Refine the shared SF street for visual review, and recover the original
> landing/introduction flow as a parallel fidelity task. Then build the
> Mission/workshop/manifest slice of
> Out of Memory, with explicit save migration and normal-UI play/reload checks.
> Preserve the recursive self-improvement premise, same map/avatar/backpack/blimp
> and existing progress. Do not revive the rejected standalone SF presentation
> or require a complete historical Early port before adding country content.
