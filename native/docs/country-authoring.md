# Adding an original country island

The country island is a content package using the existing native runtime.
A full port of Early Poptropica is not required first. Start with one original
adventure, not an entire country catalog.

## 1. Write the playable story

Choose the country with the user. Define the central problem, the arrival scene,
three to five connected places, characters, and a satisfying ending. Research
real places and cultural details to inform the setting. Draw the puzzle
prerequisites before producing art: who needs which item, where it comes from,
what changes after it is used, and how the player learns that connection.

## 2. Define rooms and art

Use `src/content/types.ts` for world size, source-like camera settings, layers,
surface endpoints and polygons, walls/ropes, spawns, exits, NPCs and pickups.
Character and entity coordinates use their registration points. Sprites supply
width/height and registration origins. Keep scenery and interactive actors
separate so dialogue, item removal and story changes do not require repainting
an entire background.

Each exit references a real destination and a safe spawn. Room-local IDs are
stable. Content coordinates use the same units as the 640×480 viewport and
native avatar. Preserve the established outline weights, proportions, scale,
layering, color, and movement timing when producing original artwork.

## 3. Define the adventure rules

Use `AdventureDefinition` in `src/saves/adventure-state.ts`. It supplies rooms,
initial arrival, items, pickups, NPC dialogue branches/choices, item-use rules,
and task completion conditions. Conditions can combine items, events, task
completion and collected-pickup state. Effects grant/consume/remove items, set
events and complete tasks. See `src/content/early/adventure.ts` for a bounded
example; the state tests also run a second independent adventure.

Do not add country IDs to the controller or persistence modules. If a story
needs a new capability such as a vehicle or moving platform, introduce and test
that capability explicitly, then reference it from content. Keep adventure
state and effects independent of rendering.

## 4. Validate and play

Check all destinations, item/NPC/pickup references, spawn safety and the puzzle
graph. Test repeated interaction, returning through rooms, item consumption,
intermediate reload and completed reload. A scene that looks right but has an
unreachable item is not finished. Run a normal UI playthrough on the hosted build.

The current reference fixture proves a small loop; it is not yet a complete
country authoring editor. The native title, guest continuation, world map and
blimp travel already connect Early and one SF landing street through the same
session. Register new islands in `src/content/islands.ts` with their room map,
adventure rules, map position, arrival and blimp data. Reuse the shared shell
rather than creating an island-specific landing page. See
[the architecture](architecture.md) for the player journey and remaining limits.
