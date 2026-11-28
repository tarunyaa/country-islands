# M1: San Francisco playable foundation

## Purpose

Prove the classic-style adventure loop in a modern browser: arrive somewhere, explore, meet characters, collect an object, use it to help someone, unlock the next action, and earn a souvenir. It must be playable end to end and provide a stable base for future destinations.

This first slice is a fictional, compressed North Beach/waterfront-inspired SF neighborhood. It is not an exact map or a finished representation of San Francisco. The story is **The Rooftop Radio**.

## Player journey

1. Read the introduction about the neighborhood's silent rooftop radio, then arrive at the waterfront.
2. Explore the waterfront, jump onto the ledge, and collect a copper-wire spool.
3. Meet Dev along the waterfront and trade the spool for a replacement fuse.
4. Visit June in June's Workshop for rooftop directions, then reach the rooftops and interact with the radio.
5. Fit the fuse, restore the signal, and receive a San Francisco postcard. The journal records completion.

The radio and characters respond sensibly when visited early. The player can return to earlier scenes, inspect inventory, and resume after closing the browser.

## Included

| Feature | M1 behavior |
| --- | --- |
| Three connected scenes | Waterfront, workshop, and rooftops, with visible exits and meaningful spawn positions. |
| Traversal | Mouse-directed walking/running and jumping; keyboard A/D or arrow keys to move and Space to jump. Physics and camera run locally in the browser. |
| Classic avatar | A modular, expressive 2D character using extracted original character geometry, with facing direction and movement animation. |
| Interaction | Clear prompts near characters, collectible items, the radio, and exits. Dialogue explains the current obstacle. |
| Inventory | Collectible cards provide contextual USE; copper-wire spool and fuse appear/are consumed at the right steps; the completion postcard persists. |
| Progress | Collect spool → trade with Dev → repair radio → complete. Repeating actions cannot duplicate rewards or skip required steps. |
| Customization | Copy Dev’s or June’s outfit through the Costume tool; choices persist. Full part-by-part Costumizer is later work. |
| Journal | Current objective, acquired clues, and completed postcard. |
| Atlas | Shows SF as the current playable destination and makes future destinations distinguishable from playable ones. |
| Persistence | Versioned localStorage save containing progress, inventory, scene, player position, and outfit; reset supported. |
| Delivery | Vite development server and production bundle; original static SVG/PNG/TTF exports load without a Flash runtime. |

## Completion checklist

- [ ] `npm install`, `npm run dev`, `npm test`, and `npm run build` are documented and work in the supported environment.
- [ ] A new player can visit all three scenes and finish the quest through the visible interface.
- [ ] The avatar walks, runs, jumps, lands, and faces the travel direction without falling through the ground or spawning inside a solid object.
- [ ] June and Dev have useful dialogue before and after their relevant quest steps.
- [ ] A player who reaches the radio without a fuse receives a useful clue and can return later.
- [ ] Spool collection and trading happen once; repairing the radio consumes the fuse and grants one postcard.
- [ ] Reload after collection, trade, and completion preserves the correct objective, inventory, and outfit.
- [ ] Corrupt, missing, or unsupported saved data safely starts a fresh game instead of preventing startup.
- [ ] Atlas, journal, inventory, and outfit controls remain usable while dialogue is open or after a scene transition.
- [ ] A browser playthrough and console check accompany state tests and the production build.

Record actual pass/fail results in the implementation handoff; these boxes describe the acceptance target, not an assertion that checks have run.

## Verification cases

State tests cover the full quest, invalid out-of-order actions, duplicate actions, save round-tripping, and bad save data. Content checks cover scene exits and references to defined items/interactions. Manual browser verification covers controls, platform reachability, dialogue, overlay behavior, visual clarity, and refresh/resume.

One complete browser journey is essential: waterfront → collect spool → trade with Dev → June's Workshop → rooftops → repair → postcard → reload. Screenshots establish the current visual baseline for later art and movement review.

## Deferred

Exact GIS-derived streets, live external data, final environment art, recorded sound/music, a long mystery, cloud accounts, multiplayer, localization, full mobile control support, a public launch, and a country production editor follow in later milestones. Local saves are tied to the current browser and origin; they do not yet sync across devices.

## Handoff requirements

Deliver the source, run commands, production build result, test result, browser URL when running, and a candid list of limitations. Keep content definitions separate from movement/rendering so the next adventure reuses the same systems. The user has authorized selected original assets in this private prototype. Keep their URLs, export steps, checksums, and unresolved rights status in the asset manifests. No Flash runtime, game scripts, or full game archive is bundled.
