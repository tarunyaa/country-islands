# Early Poptropica AS2: first complete browser run

Prepared November 26, 2026. **Not executed.** The route below comes from the [Poptropica Help Blog guide by Slanted Fish](https://poptropi.ca/island-help/early-poptropica/). It is an operator aid, not measured evidence about our selected build. The [first-person Poptropican Aid guide by Lone Rider](https://poptropicanaid.wordpress.com/island-walkthroughs/early-poptropica-guide/) independently corroborates the upper-world route and return sequence. The [staff island tour](https://www.coolmathgames.com/0-poptropica/island-tour/early-poptropica-island) corroborates the setting, not timing or compatibility. The historical video in the project README was not viewable through the research tool and is not treated as inspected evidence.

## Before starting

The coordinator alone operates the browser. Start a genuinely fresh guest, retain its empty starting save, and record the exact game-package hash, entry/launch parameters, Ruffle release/hash, browser/version, viewport, device-pixel ratio, audio setting, and URL origin. Do not reset a valuable player save. Confirm this is the selected AS2 build rather than the prior SF prototype or an AS3 rendition.

Use `tests/reference/early-poptropica-session.template.json` as the evidence record. Fill identifiers only from the library or actual runtime. Human-readable location names below are guide labels, not claimed internal IDs.

## Library identifiers verified before boot

`library/content/www.poptropica.com/framework/data/config.xml` identifies island `Early`, main scene `City2`, medallion `1001`, and configured initial coordinates `897,560`. These are source-derived values, not an observed launch or position trace. The directory contains `sceneBalance.swf` as well as the city/village/pit/dark/sky files; do not accidentally omit it from required-resource investigation.

See `library-identifiers.json` for the config checksum and actual scene-file list. Guide labels, quest-item IDs, NPC IDs, flags, and save callbacks remain unmapped until scripts/runtime establish them. File naming alone does not prove the mapping.

## Minimal route

Skip optional costumes, museum, shops, multiplayer, ads, and cosmetic changes.

| Checkpoint | Manual action |
| --- | --- |
| EP00 | From Main Street, go right to the village. Hear the three settlers' missing-object requests. |
| EP01 | Descend the well. Cross the green tilting platforms leftward, use the left brown platform/rope, and reach the upper-left **Glow Stick**. Return outside. |
| EP02 | Go left to Main Street; descend the manhole beside Soda Pop Shop. Reach the pit's bottom-right **Prized Porker**, avoiding spiders. |
| EP03 | Continue left into darkness. Find the **Golden Egg**, then exit upward to Poptropica Towers. Make the intermediate-save check here. |
| EP04 | Scale the far-left blue building; climb the rooftop vine. Talk to the giant and exchange the egg for passage. |
| EP05 | Continue right through the garden; climb shovel/vine, cross vegetables, and collect the **Water Bucket**. |
| EP06 | Continue right to Aircraft Graveyard. Cross aircraft/propellers; collect and equip the **Jet Pack** on the yellow table. |
| EP07 | Fly left to the garden's cloud exit. Descend onto Main Street's water tower; collect **Signal Flag**. |
| EP08 | Return the pig, bucket, then flag to their settlers. Let each transfer finish before moving. |
| EP09 | Board the arrived ship and speak to its settler for the medallion. Make the completed-save check. |

**Dark-room navigation aid:** From the entrance, reach the far-left rope, ascend, then head right past the first rope to the dead-end rope. Ascend, go left, and climb the next rope; follow the warmer clue toward the egg. Exit toward the upper ropes. These are guide directions; inspect the selected build rather than forcing them if geometry differs.

## Evidence and persistence checks

Capture a screenshot and checkpoint record at EP00, EP03 before/after reload, EP04 after the exchange, EP06 with the jet pack equipped, EP08 after the last transfer, and EP09 before/after reload. Screenshots must show the browser's actual visible runtime. Do not substitute extracted art or screenshots from a different release.

At EP03, first record the inventory cards and observable quest state. Trigger the selected preservation package's actual save mechanism, record its result, then reload normally at the same origin. Reopen inventory and verify the collected items/state survive. Continue through the giant interaction; this demonstrates that restored ownership is functional. Record actual resume room/position without imposing the earlier prototype's spawn rules. If saving requires an account or a callback we lack, mark the checkpoint failed/blocked with the specific dependency; do not silently inject quest flags.

At EP08, inspect the returned objects in the world and inventory. If the boat does not arrive, check all three transfers completed; a thank-you line alone is insufficient evidence of the state change. Investigate failed callbacks/resources before changing gameplay code.

At EP09, record the medallion award/card and completion state. Reload, reopen the relevant card/map/completion UI, and revisit the village. Verify completion persists and revisiting cannot duplicate the award. Record credit behavior as version/service-dependent; do not assert a fixed reward amount or let a fake balance stand in for island completion.

For each failure, record room, previous action, screenshot, browser error, failed required URL/status, and last working checkpoint. Preserve the input path; a teleport or debug state change must be labeled and cannot count as a normal full playthrough.

## Stage 1 browser proof

- One recorded fresh-guest route reaches the original medallion through visible pointer controls. If interrupted or continued from a checkpoint, report those segments accurately.
- The route demonstrates tilting platforms, ropes/vines, spider contact/avoidance, dark-room lighting, roof traversal, giant passage, propeller lift, jet-pack flight, item transfers, and room transitions. Mark failures individually.
- Intermediate and completed saves pass the checks above.
- Required resource/network failures are resolved or documented as remaining gate failures. Optional dead advertising/social endpoints are classified by observed effect. Do not invent a clean console result when only the rendered screen was inspected.
- Repeat the essential route and both reload checks on the private hosted build; local success alone does not establish deployed success. Record the deployed origin/build hash.
- A working Ruffle run establishes this emulator baseline. Original Flash fidelity stays unverified for behavior not compared against the same-build original player or reliable historical capture.

## Motion evidence for Stage 2

Keep a separate stationary test segment before the quest: idle; near/far pointer holds in both directions; pointer movement while held; release; vertical/directional jump; air steering; landing; rope entry/exit; camera pan. Record raw timestamped pointer/button inputs and screen/world coordinate mapping. If the engine exposes positions, frames, state labels, or camera values through an inspected bridge, record them with their source. Otherwise mark estimates as screen-derived.

Measure repeatability before setting tolerances. The previous prototype's speeds, gravity, head scale, jump impulse, camera smoothing, and animation formula are not reference measurements.
