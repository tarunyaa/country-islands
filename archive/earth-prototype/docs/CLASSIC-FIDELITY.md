# Classic Poptropica fidelity specification

Updated: November 26, 2026. This is an acceptance target, not a claim that all features are implemented or verified.

## Target

The reference is the classic side-view island adventure: an expressive, customizable avatar moves through connected illustrated scenes, talks to characters, collects item cards, uses items, and solves a story. Earth geography supplies new locations and quests. It should preserve the recognizable controls, character language, speech bubbles, inventory interaction, and compact game interface.

Do not silently substitute the separate **Poptropica Worlds** game, a modern dashboard, a tourism website, or current HTML5 menus for the classic reference. Classic releases also differ from one another; this document defines the intended behavior where no particular release has been selected. Final claims of exact visual or timing fidelity require a recorded reference session and side-by-side review.

The user subsequently authorized use of original assets for this private prototype. Selected original character and interface vectors may therefore be exported to SVG and incorporated with source/checksum records and an unresolved-rights flag. New SF scenery, quest dialogue, and game code remain project-created. See `ASSET-AUDIT.md` and the legacy asset manifests for the actual provenance of each adopted file.

## M1 acceptance criteria

### Entry and loading screen

- [ ] Startup presents a colorful game title/entry screen with an illustrated world and clear play/continue control, rather than a website landing page.
- [ ] Loading feedback reflects actual readiness and never leaves the player stuck behind the entry overlay. A returning player can continue the saved adventure.
- [ ] Lettering, frame, character art, and button treatment use the same flat cartoon vocabulary as the game. Adopted original logo/loading artwork is recorded in the legacy asset manifest.
- [ ] The exact classic title-screen layout, lettering, and loading animation remain a comparison task until a specific reference version is chosen. A new blue panel alone does not establish exact reproduction.

### Avatar and animation

- [ ] The avatar reads as a classic cartoon adventure character at normal play scale: oversized oval head, large expressive eyes, compact torso, thin limbs, simple hands and shoes, strong dark outlines, and clean flat color.
- [ ] The simplified character has no visible nose or neck; eyes protrude above the head rather than sitting entirely inside a conventional human face. Hands are simple round shapes and shoes elongated ovals.
- [ ] Eyes, pupils, mouth, hair, and outfit remain legible in both facing directions; facing follows movement without mirroring text or attached UI.
- [ ] Idle, walking, running, airborne, and landing poses are visibly different. Limbs animate independently; movement does not resemble sliding a static icon.
- [ ] Hair and clothing use the same shape and outline language as the face. Player and NPCs share one modular character construction.
- [ ] Feet visually meet the collision surface. The character does not sink into platforms, float above the floor, or jitter when standing still.
- [ ] Every adopted original character component has its source, export transformation, checksum, and private-prototype rights status recorded; new component drawings are marked separately.

These are visual design targets. Pixel dimensions, proportions, and animation timing have not yet been measured against a selected classic build.

### Pointer controls

- [ ] The entire quest is playable with the pointer. Keyboard controls are an additional option.
- [ ] Holding the pointer to the left/right moves in that direction. A nearby pointer walks; a more distant pointer runs. Direction and speed update as the held pointer moves.
- [ ] Pointing above the avatar and pressing/holding produces an upward or directional jump. Directional control remains available in the air.
- [ ] Releasing stops pointer-driven horizontal movement; the player does not continue walking toward an old clicked coordinate. Any tap-to-destination accessibility option is explicit and separately selectable.
- [ ] A jump command does not turn into an unintended second jump on landing. Keyboard repeat and modal dismissal do not trigger jumps.
- [ ] Pointer position is converted through the camera correctly after scrolling, zoom changes, and resizing.
- [ ] Clicking a nearby character, item, door, or exit interacts with it. Interaction takes precedence over movement for the same click.
- [ ] Clicking a distant interactable either approaches safely or gives an understandable proximity response. It cannot teleport, activate through a wall, or skip an elevated route.
- [ ] Game input stops when inventory/map is open, when the window loses focus, and when a pointer is cancelled.

The public instructions support distance-based walk/run, upward jumping, and held movement/longer jumps. Release behavior and precise acceleration/jump curves are this project's classic-target decisions until measured against the chosen reference.

### Camera and scene composition

- [ ] The world is a playable side view with continuous horizontal space and meaningful vertical routes.
- [ ] Camera movement follows the avatar smoothly, clamps to scene bounds, and exposes enough space to anticipate a jump.
- [ ] A standing player does not cause camera drift. Moving near an edge does not expose unpainted space.
- [ ] Background scenery, foreground platforms, character scale, and ground line belong to one illustrated scene.
- [ ] Buildings provide readable doors, roofs, windows, and platforms; a player can distinguish a collision surface from background decoration.
- [ ] The playfield dominates the screen. Controls remain small and game-like; large website headers, persistent inventory strips, editorial location cards, and a permanent quest sidebar do not frame the scene.
- [ ] A resize preserves player/world alignment and usable controls. Narrow-screen adaptation does not establish exact classic-desktop composition.

### Dialogue and interaction

- [ ] NPC dialogue appears in a white, dark-outlined speech bubble with a tail toward the speaker. It is visually attached to the scene rather than a fixed bottom dialogue panel.
- [ ] Bubbles stay readable and within the viewport when the speaker stands near the edge. They do not cover the NPC's face unnecessarily.
- [ ] Text appears at a readable size; advance/dismiss behavior is consistent. A player can read at their own pace.
- [ ] The chosen response or action is obvious and usable with a pointer. Closing a conversation does not activate the world behind it.
- [ ] Each quest NPC responds correctly before, during, and after their relevant quest step.
- [ ] Hovering actionable characters/objects provides a hand or equivalent interaction cue. Scenery does not falsely advertise interaction.

### Inventory cards and item use

- [ ] A compact bag control opens inventory. The default scene does not display three permanent backpack slots.
- [ ] Each acquired object has a collectible card with a substantial illustration, a clear name, and the relevant action such as **USE** or **EXAMINE**.
- [ ] Opening an empty inventory shows an intentional empty state. Closing returns to the same scene and position.
- [ ] Clicking **USE** runs the item's contextual game action. A card cannot merely repeat a hint while a different interaction silently performs every item-use step.
- [ ] Using the spool near Dev trades it for the fuse. Using the fuse near the rooftop radio repairs it. Using either elsewhere gives a specific response without consuming it.
- [ ] Acquisition, consumption, and rewards update the inventory once. Reopening a card or repeating an action cannot duplicate items or advance out of order.
- [ ] The completion souvenir can be examined after the ending and after a reload.
- [ ] Quest state and inventory state agree after saving/resuming. The next objective remains discoverable through characters or an optional journal.

Classic item behavior varies: some cards can be used explicitly, some examined or equipped, and some objects are handled automatically by particular quests. M1 explicitly supports contextual USE for its two functional objects; it does not claim all classic item types exist.

### Transitions and world map

- [ ] Scene exits are readable parts of the world: a doorway, edge, passage, or appropriate transition marker. Large modern sign-button widgets are avoided.
- [ ] Entering an exit produces a brief transition and a sensible destination spawn. The previous scene cannot overwrite that spawn during saving.
- [ ] All three M1 scenes can be revisited. Platform height and spawn position cannot strand the player.
- [ ] A compact map control opens an illustrated destination map. The playable San Francisco destination is visually distinct from future destinations.
- [ ] Selecting San Francisco enters its arrival scene and retains progress and appearance. A future destination cannot be mistaken for a finished quest.
- [ ] Map close and inventory close work reliably with the pointer and Escape; the interface does not retain an invisible input-blocking layer.

An illustrated Earth map is an original adaptation of the island-selection role. The original logo and HUD map icon are imported. The classic interactive blimp, exact travel-map art, and original island layouts remain open work.

### Clothing and customization

- [ ] The outfit control has a recognizable clothing icon and opens an understandable customization interaction.
- [ ] Available choices visibly alter the avatar immediately, persist after reload, and never affect quest inventory.
- [ ] Any implemented color-only selector is described as an outfit-color selector, not a complete Costumizer.
- [ ] Full classic-style customization remains open work until separate clothing/accessory parts can be selected, previewed, applied, and saved.
- [ ] Copying an original NPC's individual clothing/accessory parts is a later classic-feature target. NPC copying is not represented by a three-color cycle.

### Quest feel

- [ ] There is a visible reason to explore, a character with a problem, an object to discover, a trade, a blocked goal that becomes possible, and an ending in the world.
- [ ] The rooftop route requires actual movement and jumping. Talking and clicking menus cannot complete the whole quest from one position.
- [ ] Visiting the radio early gives a useful clue; returning with the fuse changes the outcome.
- [ ] Completing the radio visibly changes it and changes relevant dialogue. The ending acknowledges the player and grants one persistent souvenir.
- [ ] The current short quest is described as a foundation. It does not establish the puzzle depth or duration of a finished classic island.

## Verification and reporting

For this correction, record the following independently rather than asserting a single undifferentiated “exact Poptropica” pass:

1. Desktop screenshots: arrival scene, moving avatar, NPC speech bubble, inventory card, map, and repaired radio.
2. Pointer playthrough: walk, run, jump, release, click NPC, collect spool, use spool near Dev, reach roof, use fuse, examine reward.
3. Negative checks: use each item in the wrong location; open/close overlays while moving; resize; reload after collection, trade, and completion.
4. Automated quest/save tests and production build.
5. A remaining-features list: measured reference timing, full costume parts/NPC copying, country map content, deeper puzzles, and anything else not implemented.

The existing `VERIFICATION.md` documents the earlier foundation. Its passes do not automatically verify this new visual and control target.

## Primary research references

Read November 26, 2026. Selected original assets were subsequently imported at the user’s request; see the manifests.

- [Official Coolmath Poptropica controls and tips](https://www.coolmathgames.com/0-poptropica): distance-based movement, jumping, held input, exploration, NPCs, and island travel. This is the current game's help, used only for the mechanics it explicitly describes.
- [Official Poptropica FAQ](https://www.coolmathgames.com/0-poptropica/faq): inventory cards and island-specific abilities, retained Costumizer instructions, dialogue speed, and the distinction between Poptropica and Poptropica Worlds. Retained help is not proof that all classic features remain in the current runtime.
- [Poptropica staff's 24 Carrot island tour](https://www.coolmathgames.com/0-poptropica/island-tour/24-carrot-island): a concrete example of a favor leading to a tool reward, access to a new area, and a larger mystery. Its plot and assets are references, not content for this project.
- [Christopher A. Barney, Poptropica systems engineer/game designer, GDC 2013 presentation](https://media.gdcvault.com/gdc2013/slides/822751%20Christopher_Barney_100000000_Friends_You.pdf): describes classic Poptropica as a web side-scrolling adventure platformer with a narrative per island and modular costumes; includes period screenshots for later visual comparison.

Unmeasured details in this specification are explicit design targets. A selected classic playable reference is still needed to validate exact character proportions, jump curves, camera behavior, dialogue timing, and UI layout.
