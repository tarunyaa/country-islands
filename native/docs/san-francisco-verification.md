# Shared world and San Francisco landing street — verification

Updated November 27, 2026. **Current scope: one shared game with five rooms.**
All **98 automated tests pass**, and the TypeScript/Vite production build passes.
The compiled-build normal browser travel/reload route passed. Prior evidence
from the removed standalone SF build remains historical and is not used here.

## Implemented scope

| Island | Installed rooms | Supported activity |
| --- | --- | --- |
| Early Poptropica | `City2`, `Museum`, `Jamestown`, `Pit` | Preserved movement and the partial pig-return task. |
| San Francisco | `sf-waterfront` | One landing street, Sam's conversation, festival-pass card and blimp access. |

New guests begin on Early Poptropica. Both islands appear on one world map and
use the same player, room renderer, controller, camera and inventory. Blimp travel
returns the player to each island's landing point. Returning preserves task and
item state; there is no separate last-position bookmark for every island.

The approved Out of Memory plot remains in the
[future story reference](../../docs/islands/SAN-FRANCISCO-PLOT.md). The Mission,
Golden Gate and Alcatraz rooms, RAM-return puzzles, finale and medallion are not
active in this bounded build.

## Art and character limits

The shell's logo, loading, map and blimp art come from preserved AS2 assets.
Selected HUD controls and the embedded font come from the earlier AS3/Sunrise
export. Native map interactions are newly implemented; extracted art does not
imply the complete historical shell behavior has been ported. Exact source
families, symbols and hashes are in [shell provenance](../public/assets/classic-shell/provenance.json).

The landing street combines preserved Early scenery with new Ferry Building
paths. The SF marker combines unchanged classic island/cloud paths with new
landmarks. The [street provenance](../public/assets/islands/san-francisco/source-provenance.json)
and [map-marker provenance](../public/assets/islands/san-francisco/map-island-provenance.json)
distinguish reused and newly drawn geometry.

Sam uses the same extracted rig, face and animation timelines as the player.
Cached SVG part palettes recolor skin, hair, shirt and pants without changing
body geometry or applying a whole-character filter. His inherited hair and
palette are a visual test, not a finished Sam likeness. The default player keeps
the original assets. Other named renderer palettes are not additional characters
installed in this street.

## Normal browser route verified

Codex in-app Chromium browser, compiled Vite preview at
`http://127.0.0.1:4180/`, approximately 738 × 863 viewport. All gameplay used
normal pointer drags/clicks and visible game UI; no debug controls, teleport or
injected state were used.

- Started a new player on Early Main Street and opened the shared map.
- Travelled to SF with the same player appearance; jumped from its pavement onto
  the visible Ferry Building roof and walked off onto the street.
- Spoke to Sam, received one pass and opened its backpack card.
- Returned to Early, where the same SF pass remained in the backpack.
- Reloaded through Returning Player on Early and verified the pass persisted.
- Clicked the actual Early blimp basket to open the shared map; travelled back
  to SF. The pass remained present without duplication.
- Clicked the SF blimp to open that same map. No browser warnings/errors were
  recorded in the checked session.

Evidence in the parent workspace: `evidence/shared-world-map-local.jpg`,
`evidence/shared-sf-roof-local.jpg`, `evidence/shared-sf-street-local.jpg`, and
`evidence/shared-backpack-return-local.jpg`. Early's internal Museum/Pit/village
quest route was not repeated in full for this shell change; its existing source,
controller and state regression tests still pass. Mobile/fullscreen interaction
has not been reverified in this increment.

## Persistence and failure checks

The shared profile uses adventure ID `classic-islands` in IndexedDB database
`poptropica-classic-world-guests`. On an empty world database, a valid saved Early
guest can be copied from `poptropica-native-guests`, preserving identity, room,
equipment and pig-task evidence while adding the SF host task. The old record is
not deleted. The standalone SF database is intentionally not imported.

Island tests cover registry composition, valid arrivals, the real-controller
landing on Early's original blimp deck, travel state preservation, migration and
repeat-arrival idempotence. Character tests cover shared transforms, unchanged
default-player images, cached palettes and preserved SVG geometry. These checks
complement a browser run; they do not execute the complete UI lifecycle.

Read-only lifecycle review verified guards that prevent travel after failed
departure saves, delay the arrival-profile commit until images load, and block
overlapping trips before the first await. Failed title/Continue loading keeps
the title visible and saving disabled. Browser failure injection was not used.
The existing storage tests cover corrupt records, revision conflicts and writes
that preserve original records on rejection.

## Final run record

- Automated suite: 98 tests passed.
- TypeScript/Vite production build: passed.
- Normal browser travel and reload: passed on the compiled local build.
- Deployment and hosted smoke check: pending; record separately from local QA.

This is a bounded shared-world and art slice. It does not claim a complete Early
island, complete SF adventure, full creator, cloud accounts, multiplayer or exact
parity with every historical behavior.
