# M1 verification — November 26, 2026

## Automated

- Eight state tests pass: complete quest, out-of-order actions, duplicate actions, save round-trips at every stage, corrupt/inconsistent data, unavailable/full storage, save success reporting, and contextual dialogue actions.
- Strict TypeScript checking and Vite production build pass.
- Build contains the Phaser runtime; Vite reports a large-chunk advisory. The current compressed JavaScript is approximately 376 KB. Performance budgets and asset splitting belong to the pilot-quality milestone.

## Browser playthrough

Verified in the Codex in-app browser using actual pointer and keyboard interaction:

- Walked along the waterfront, jumped onto both ledges, inspected and collected the copper-wire spool.
- Reloaded; spool and objective persisted.
- Approached Dev, traded the spool, received the fuse, and entered June's workshop.
- Spoke with June; used E for interaction and Escape for dismissal.
- Jumped through the workshop and entered the rooftops.
- Used Space to jump, then climbed the rooftop route and reached the radio.
- Fitted the fuse; the completion panel appeared and a postcard replaced the fuse.
- Reloaded after completion; postcard and completed objective persisted.
- Changed jacket color and reloaded; the appearance persisted.
- Opened the journal and checked all completed quest steps.
- Used Space to activate a focused dialog close button.
- Used Atlas to return to the waterfront while retaining completion.
- Used Start a new adventure; objective and backpack reset correctly.
- Checked desktop 1280×800 and narrow 390×844 layouts, including the journal.
- No browser console errors observed in the checked log.

## Fixes found during verification

- Replaced fixed landscape letterboxing with a height-scaled responsive game camera.
- Added tap-to-walk alongside hold-to-move.
- Aligned the workshop exit with its illustrated door.
- Prevented old scene position from overwriting the destination save during a transition.
- Preserved native Space activation on focused HTML buttons.
- Added storage-failure status and guarded a delayed completion panel against reset.
- Moved location captions below the playfield and fixed narrow-screen HUD overlap.

## Limits

This verifies a short complete adventure and baseline controls. It does not establish finished classic-Poptropica fidelity, exact San Francisco geography, touch-device performance, assistive-technology completeness, cloud saves, multiplayer, or real-player usability. Artwork and layouts are original procedural placeholders. Source data import begins in M2.


## Classic recreation correction — November 26, 2026

The prior pass is superseded visually. The current private prototype imports original avatar head/eyes/body/hands/feet, HUD symbols, cursors, loading artwork, and CreativeBlock BB font from the source-pinned small-vector bundle. Original source vectors are exported to static SVG/PNG/TTF; no executable SWF or Flash runtime is shipped. See the legacy manifests. SF scenery and quest content remain project-created.

Browser checks in the revised build:

- New Player starts the waterfront; Returning Player resumes the saved stage and scene. Original logo/title and loading assets render.
- Held pointer movement, release-to-stop, directional jumps, elevated spool route, approach-to-NPC, room exits, and workshop platforms exercised.
- Spool collected, received card shown, Items reopened, and contextual USE near Dev exchanges it for the fuse.
- Original character textures load; feet align with platforms. New scenery appears in all three scenes. Dialogue uses the extracted font in an anchored speech bubble.
- Waterfront → workshop → rooftops exercised. Fuse USE near the radio completes the quest, consumes the fuse, and grants one postcard. Completion survives reload and the postcard card can be reopened.
- Pointer state now clears when a modal opens, so closing menus does not resume an old held run. Resume avoids embedding the physics body in low platforms.
- Inventory checked at 1024×768 and 390×844. Full classic mobile composition is not asserted; narrow views expose less of the world.

The route was exercised in segments with reloads during asset integration, rather than claimed as one uninterrupted final-session run. Quest/save tests remain the independent progression check. Original avatar parts do not establish exact animation timing; hair, poses, scene art, title backdrop, and the short SF story still need comparison/polish. Full character creation, part-by-part Costumizer, blimp travel, medallions and accounts are unfinished.
