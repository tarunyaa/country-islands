# Classic Poptropica → native browser → San Francisco

Approved sequence, updated November 26, 2026. **Stage 1 is active and incomplete.** The original title, creator, and map have been observed locally; full quest and persistence proof remain pending. The earlier Phaser SF prototype is an experiment, not the fidelity baseline.

Local navigation and guest appearance/room restore checks passed on the earlier native-POST path. Private hosting then returned 401 for the service-worker registration script. A replacement in-page service adapter and full-page root-query launch path removes that requirement; gameplay/save regression and private-host acceptance remain pending. Track the incident in [PRIVATE-HOST-COMPAT.md](PRIVATE-HOST-COMPAT.md). Existing local observations do not pass this new gate.

## Evidence before replacement

Keep the selected AS2 archive, Ruffle version, launch parameters, and browser/build identity pinned in every reference record. Separate source-derived facts, observed emulator behavior, historical-player evidence, and assumptions. A successful Ruffle run establishes an emulator baseline; it does not prove every detail matches the original Flash player.

Use the [library audit](LIBRARY-AUDIT.md), [quest route and acceptance checks](reference/EARLY-POPTROPICA-PLAYTHROUGH.md), and `tests/reference/early-poptropica-session.template.json`. Extraction tools can recover assets and scripts; a faithful native port still requires engineering and comparison. There is no assumed automatic SWF-to-TypeScript conversion.

## Stages and gates

| Stage | Deliverable | Gate before proceeding |
| --- | --- | --- |
| **1. Original Early Poptropica in the browser** | Original AS2 content through self-hosted Ruffle, with required preservation services and guest save backup/restore. | Record a fresh-player quest through the medallion using normal controls. Verify intermediate and completed progress after reload, including a real backup/restore round-trip. Repeat essential gameplay and persistence on the private hosted build; record unresolved required-resource failures. Title/map loading alone cannot pass. |
| **2. Measured native comparison slice** | Source-linked controller, character timeline/rig, camera, and interaction specification; one representative native room and traversal sequence alongside the baseline. | Compare repeatable input traces for walking, stopping, jumping, landing, climbing, camera movement, and an interaction. Preserve update order, pivots, frame labels, transforms, masks, and state transitions where used. Establish tolerances from measured repeatability, then assess them. Static character parts alone do not preserve animation. |
| **3. Complete native Early Poptropica** | The required rooms, quest, inventory, hazards, jet pack, relevant UI, and versioned native saves. | Complete the same quest and persistence checks in the native build, with documented behavior comparisons. Choose explicitly between a fresh native save format and a separately verified legacy-save importer. Remove Ruffle only when the native build needs no SWF execution and passes the agreed parity checks. |
| **4. New San Francisco island** | A complete original SF quest using the validated native controller, rig, room format, and content tools. | A fresh player can discover, solve, finish, save, and resume the adventure. Review original art, writing, accessibility, performance, and asset provenance before release. Use one coherent island to validate authoring before scaling countries. |

An original-engine editor producing SWFs can help investigate or prototype content during restoration. That output still depends on a SWF runtime. Native SF production needs a room/quest/animation authoring workflow that exports data and assets consumed directly by the native engine; these are distinct deliverables.

## Work division

- **Integration owner:** owns shared contracts, stage decisions, reviews, browser operation, release builds, and deployment. Resolves discrepancies before merging dependent work.
- **Runtime/port agent:** owns boot/services/saves initially, then source analysis and native controller, timeline, collision, and camera implementation.
- **Reference/QA agent:** owns provenance, repeatable input records, screenshots, quest checkpoints, persistence evidence, and comparison reports. Labels unmeasured behavior explicitly.
- **Content/tools agent:** owns asset manifests and extraction, room/quest authoring, validation, and later SF art/writing. Works against agreed runtime contracts.

Assign agents separate files and interfaces. Review a small integrated slice at each gate; parallel work does not replace a playable acceptance run.

## Planning estimates and later scope

Initial planning ranges are **2–5 focused working days for Stage 1 validation/repairs, 1–3 weeks for Stage 2, 6–12 additional weeks for Stage 3, and 3–6 additional weeks for Stage 4**. These are engineering-effort estimates, not delivery dates or promises about agent speed. Re-estimate after Stages 1 and 2. Missing source semantics, emulator defects, or a need to rebuild general Flash behavior can increase scope substantially; review that cost before committing to complete Ruffle removal.

After SF, establish country research packs with citations and local review, reusable quest/room validation, and a second island that proves the pipeline scales. Add CDN delivery and content packs, then accounts and cloud saves after guest persistence is reliable. Multiplayer is a separate product decision. Public distribution of original game assets requires a rights decision; private prototype authorization does not settle that question.
