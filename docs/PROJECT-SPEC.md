# Country Islands implementation specification

Updated November 27, 2026, for the user's revised scope: build the classic
foundation needed for new country islands, without completing all of Early
Poptropica first. This supersedes the full-old-island completion gate.

## 1. Delivery sequence

| Stage | Deliverable | Acceptance |
| --- | --- | --- |
| M0 Reference baseline | Pinned AS2 source, room/state inventory and focused gameplay captures. | Used assets/rules have traceable source IDs; observations and assumptions are distinguished. |
| M1 Movement and appearance | Classic rig, face, pointer controls, collision, climbing and camera. | Repeatable source/native comparisons, regressions and documented differences for the mechanics used. |
| M2 Reusable adventure | Data-driven rooms/exits, NPC/dialogue, pickups, inventory/use, quest state and local guest saves. | A normal UI route enters and leaves a building, collects and returns an item, and survives reload without duplication or progress loss. |
| M3 Classic journey | Loading, bounded avatar creation, guest continuation, inventory cards, map and working blimp travel. Own accounts/cloud saves follow. | New/returning players enter, travel and resume through real UI; failures remain visible. |
| M4 Country pilot | One researched original country plot, using the shared runtime and authoring interfaces. | A fresh player completes it; room links, puzzle dependencies, saves and revisits pass. |
| M5 Expansion | Repeatable research, writing, art, validation and release workflow. | Each country passes playthrough and save checks before joining the map. |

The bounded M2 foundation and parts of M3 are implemented: connected rooms,
dialogue/items, browser guests, title/loading and shared map/blimp travel.
Current work stabilizes that native foundation and the one-street SF pilot;
M1 fidelity review continues alongside it. A full creator, game accounts/cloud
saves and the complete M4 country story remain future work. A public country
release still needs a working player journey and stable saves. A complete old
Early Poptropica quest is optional future work, not an expansion prerequisite.

## 2. Reference and runtime contracts

Use the preserved AS2 package in `legacy/`, island `Early`, initial scene
`City2`. Keep source hashes, extraction steps, coordinate mapping and comparison
evidence. The native project is `native/`: TypeScript, Canvas2D, Vite,
ordinary SVG/image/JSON assets, a 640 by 480 logical viewport, and 31 simulation
ticks per second. Feet are the character registration point. Rendering and CSS
scaling must not change simulation or pointer coordinates.

SWFs and FFDec are offline tooling inputs. No Flash interpreter, Ruffle or SWF
execution belongs in the native deployment. Technical extraction does not settle
distribution rights. Preserve asset provenance.

The full historical reference playthrough remains incomplete. Its checklist is
useful evidence planning; do not mark unobserved quests or saves verified.
Source mapping has identified the real scene, item, NPC and state IDs. Save
semantics distinguish held inventory, consumed/removed items and persistent events.

## 3. Immediate connected reference adventure

Connect Main Street (`City2`), Museum, village (`Jamestown`) and Pit. The test
story is the authentic partial pig recovery loop: find item 6 in the Pit, return
it to its settler owner, remove it from inventory, retain its removed-item state,
and set `returnPig`. Completing this task is not full island/medallion completion.

Use original exported scenery, source collision geometry and pixel settler/pig
art. The test museum guide uses an exported settler while the Museum's dynamic
costume rig cast is deferred. Dialogue text is authored for the test. Historical
advertising corridors are skipped. Unimplemented routes must be visibly marked;
no apparently usable door may silently fail. Document frozen scenery or missing
moving-platform/enemy behavior rather than claiming full source parity.

Interaction clicks approach using normal movement before activating. Manual
input cancels an approach. An unreachable target stops with useful feedback;
interactions must not teleport players through the scene. Room loading must
finish before committing a transition; errors should permit retry/recovery.

## 4. Runtime and content architecture

| Layer | Responsibility |
| --- | --- |
| Application | Boot/loading, current room, player session and travel orchestration. |
| Runtime | Fixed-step movement, collision, camera, interaction targeting and transitions. |
| Rendering | Layered scenery, independent avatar/NPC poses, sprites and pointer cues. |
| Island content | Stable room/spawn/asset/NPC/item IDs, dialogue branches, puzzle conditions and effects. |
| Persistence | Versioned profiles, room/spawn, appearance, inventory, removed items, events and task completion. |
| Offline tools | Extraction, normalization, provenance, content validation and previews. |
| Verification | Focused behavior tests, source comparisons and normal-UI play/save evidence. |

```text
native/
  src/main.ts              native application bootstrap
  src/app/shell.ts         shared title, loading, HUD, menu and map
  src/app/shell.css        integrated shell presentation
  src/app/game.ts          guest session, input, loop, rooms and travel
  src/engine/              movement, camera, collision and interactions
  src/render/              native rigs, faces and sprite composition
  src/content/             shared room schemas and island definitions
    early/                 bounded reference adventure
    san-francisco/         one landing street; future Out of Memory story
    islands.ts             installed island registry and shared world
  src/saves/               versioned state, rules and persistence adapters
  src/ui/                  conversations, backpack and journal
  src/dev/                 input traces and diagnostics
  public/assets/           browser-ready assets
  tools/                   offline conversion and validation
  tests/                   behavior, content and save regression checks
  docs/                    source notes and verification limits
```

The workspace keeps the original preserved package and Ruffle reference host in
`legacy/`, and the earlier Phaser experiment in `archive/earth-prototype/`.
Only `native/dist/` is the active game's deployable output. The title, loading,
menus, world map and gameplay belong to the same native application; they do not
launch the legacy host. See [the native architecture](../native/docs/architecture.md)
for the player journey and source/runtime boundary.

Expand the working project incrementally. General mechanics must not depend on
Early-specific IDs. Declarative conditions/effects handle items, dialogue and
quests. Add custom mechanics through explicit runtime capabilities only when a
story needs them. Stable IDs and schema versions permit content growth and save
migration; avoid silently resetting unsupported saves.

## 5. Saving and identity

Start with local guest profiles in IndexedDB. Commit inventory and task changes
atomically, save at interactions/transitions and safe position checkpoints, and
show success only after a real commit. Duplicate pickups, repeat item use,
revisits and reloads must not duplicate items or rewards. Serialize queued writes.

Corrupt, unsupported or blocked saves remain visible and are not erased. Provide
an explicit new-guest action separate from continuing. Keep original profiles
when making another guest. Later cloud saves use the same state contract, with
server ownership validation and visible local/cloud conflict handling.

Hosting sign-in protects this private demo. It is not an implemented game login.
The future game uses its own account system, not historical Poptropica passwords.

## 6. Classic journey and country authoring

Match the selected classic title/loading, creator, dialogue, inventory, map and
blimp experience with bounded supported appearances. Loading reflects actual
readiness. Blimp boarding, map selection, departure, destination loading and
arrival must be functional; artwork alone is insufficient.

The user selected United States — San Francisco and approved the
[Out of Memory story direction](islands/SAN-FRANCISCO-PLOT.md) on November 27, 2026.
It follows a comic RAM shortage through the Mission, Golden Gate and Alcatraz,
with fictional AI/public-figure appearances. MORROW recursively improves itself;
its successors inherit authority to approve larger upgrades and memory orders.
The finale holds new jobs/orders, safely releases the upgrade rack's memory and
returns it, while preserving the last stable AI version. The standalone SF implementation was rejected. The immediate accepted scope is
one SF landing street in the same game and world map as Early Poptropica, with
shared character rig, camera, movement, UI, blimp and guest progress. Compare the
two islands visually before adding the other SF rooms and quest systems. Research places/culture,
create original content and apply the established visual/animation rules. Do not simply rename the old
quest. Validate links, prerequisites, unreachable items and task dead ends.

## 7. Verification and release

Compare controls, timing, animation and camera against source captures for the
mechanics in use. Record tolerances and intentional differences. Existing
367-tick grounded comparisons are narrow movement evidence, not complete parity.

For M2, use normal pointer/UI controls to enter and leave Museum, talk, collect
the pig, reload with it, return it, reload/revisit and verify it stays returned.
No debug teleport or injected state may count as the playthrough. Tests should
also cover immutable/idempotent state, invalid profiles, target approach and
content links. Verify the actual hosted build and resource loading.

Target desktop Chrome, Firefox and Safari; record which were actually tested.
Check scaling, pointer cancellation, focus/background behavior and load/save
failure paths. Do not claim browser coverage from a single browser session.
Keep the release owner-private. Broader publication is a separate decision.

Use up to three scoped implementation agents with file ownership and shared
contracts; the coordinator owns integration, browser play, release and status.
Each increment ends with a playable build, evidence and an honest remaining-work
list. Agent parallelism does not remove sequential integration and playtesting.
