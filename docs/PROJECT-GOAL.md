# Country Islands project goal

Build a browser adventure with an island for each country, original stories and
puzzles, and the look and feel of classic Flash era Poptropica. Players create a
character, travel by blimp, explore places, talk to characters, collect and use
items, solve a story, and resume their progress between visits.

## Foundation before expansion

Use Early Poptropica as the reference and a small test adventure. We do **not**
need to port its entire historical quest before creating countries. The user
explicitly revised this scope on November 26, 2026. Build and verify the shared
mechanics needed to author new islands, then develop one original country pilot.

Preserve classic character proportions, vector art, animation, pointer arrows,
movement, camera, dialogue, inventory cards, loading, creator, returning-player
flow, map and blimp travel. Compare behavior and timing as well as screenshots.
Known differences must be documented; a similar screenshot is not exact parity.

The browser runs JavaScript and Canvas. Original SWFs are offline reference and
extraction inputs; the native release executes no SWFs and needs no Flash or
Ruffle. Haxe is not required for the current TypeScript implementation.

## What success looks like

**Reusable adventure systems.** A player can enter connected rooms, approach and
talk to an NPC, collect an item, use it in a puzzle, complete a task, and reload
with the right room, inventory and quest state. A bounded reference adventure
proves these systems without requiring the entire old island or its medallion.

**A classic player journey.** Actual loading, character creation or guest
continuation, inventory, map and blimp travel work through the UI. Our own game
accounts and cloud saves follow local guest persistence. Hosting access control
is separate from player identity; no old Poptropica accounts are used.

**An original country adventure.** One country has a new plot, characters, art,
exploration and puzzles built from the same content interfaces. Research informs
the setting without turning it into a quiz. Its authoring should not require
rewriting movement or adding country IDs to the engine.

**A growing world.** Expand through a repeatable writing, art, implementation and
playtesting process once the pilot establishes quality and effort.

## Boundaries

The shared foundation includes movement, avatar animation, rooms, interactions,
dialogue, inventory/use, quest state, saving and travel. Add specialized mechanics
when an adventure needs them; old darkness, spiders, jetpacks and every historical
room are not prerequisites for country authoring. Advertising, membership,
multiplayer, chat, every costume and legacy save compatibility are excluded.

The first country setting is selected: United States, beginning in San Francisco.
The user approved the [Out of Memory story direction](islands/SAN-FRANCISCO-PLOT.md),
a comic RAM-shortage mystery through the Mission, Golden Gate and Alcatraz.
MORROW's recursive self-improvement drives the escalating hardware orders.
The standalone seven-room SF build was rejected. The current implementation
gate is one SF landing street as another island on the same Poptropica world map.
It shares the native Early renderer, character rig, controller, UI and guest
profile. Validate the look beside Early before expanding the approved plot. The working control target is desktop pointer play; touch-specific controls can follow after classic controls are stable.

See [the specification](PROJECT-SPEC.md) for acceptance criteria and
[implementation status](PROJECT-STATUS.md) for delivered features and evidence.
