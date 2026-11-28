# Earth Islands roadmap

Updated: November 26, 2026. Working title; public name is undecided.

## Product direction

A recreation of classic Poptropica’s game experience, with Earth-based locations: expressive modular avatars, side-view exploration, jumping between rooftops, short character conversations, inventory puzzles, and satisfying island endings. Countries eventually contain several regional adventures. The first destination is San Francisco, within a future United States collection.

The runtime uses TypeScript, Phaser, and Vite. It runs directly in a modern browser, without Flash, SWF files, Ruffle, or an original-game installation. The runtime and SF content are project-created. Selected original character/UI assets are exported into browser-native formats for the user-authorized private prototype, with source records. The runtime does not execute original Flash files. Wider-release asset rights are a later review item.

## Milestones and gates

Estimates are focused project effort ranges with parallel agent assistance. They are planning assumptions, not delivery guarantees; revise them after measuring the first working slice.

| Phase | Deliverable and exit gate | Dependencies | Initial effort range |
| --- | --- | --- | --- |
| M1: playable foundation | A complete short SF adventure: three scenes, movement, two characters, an inventory quest, outfit changes, journal, atlas, and local save/resume. Build and state tests pass; a browser playthrough reaches the postcard ending. | Current work; see [first milestone](FIRST-MILESTONE.md). | First rough build in the current implementation pass; allow 1–3 focused days for iteration and fidelity tuning. |
| M1b: classic feature fidelity | Record a chosen classic reference build and compare title/loading, animation/physics, dialogue, card inventory, character creation, modular Costumizer, blimp/map and medallion flows. Implement and verify each against the reference; do not call the prototype exact based only on screenshots. | M1; original vector/font export pipeline now working. | Estimate after reference capture and feature inventory; several focused implementation passes. |
| M2: researched SF destination | Reviewable SF source pack, original environment art and sound, longer mystery, and documented geography/culture review. Every imported asset or dataset has provenance. Players can finish without developer explanation. | M1 systems validated; chosen neighborhood and story scope. | 1–2 weeks. |
| M3: repeatable island production | Validated destination schema, content preview, scene assembly/export, asset processing, and quest validation. A second author can build a small scene from documentation. | M1 content boundaries; lessons from M2. | 1–2 weeks, partly parallel with M2. |
| M4: accounts and cloud saves | Optional Supabase login; versioned PostgreSQL saves; per-user access controls; guest-to-account migration; tested recovery from sync failure. | Stable local save format; hosted build. | 3–7 focused days. |
| M5: pilot quality | Responsive layout, explicit touch controls, keyboard navigation, readable dialogue, audio settings, performance checks, onboarding, and feedback from actual players. Release build has a source/asset register and naming review. | Playable researched adventure and reliable saves. | 1–2 weeks plus player feedback turnaround. |
| M6: prove country expansion | A short adventure in a very different country built on shared systems. Regional contributors review it; adding content does not require copying the engine. | M2–M3 production process; country selection. | 1–2 weeks for an initial slice; polish depends on scope. |
| M7: optional social rooms | Shared non-quest common rooms with a server-authoritative Node.js/Colyseus service. Identity, moderation, privacy, reconnect behavior, and operating cost are designed before public launch. | Evidence players want shared spaces; account system. | Estimate after scope and audience are established. |

M2–M5 together aim toward one polished 15–20 minute adventure. They should not be added together as a fixed launch date because authoring, review, and testing overlap. Worldwide coverage is an ongoing content program after M6 demonstrates reuse.

## Codebase boundaries

| Area | Responsibility | Rule |
| --- | --- | --- |
| `src/game/` | Phaser scenes, character rig, movement, camera, collisions, interaction, dialogue presentation. | Reads destination definitions; does not embed country research. |
| `src/content/` | Typed scene definitions, dialogue, quest events, destination metadata. | A country supplies content rather than a fork of the runtime. |
| `src/state/` | Quest transitions, inventory, outfits, save format, local persistence. | Progress rules are testable independently of rendering. |
| `src/ui/` or the app shell | Journal, atlas, inventory, settings, navigation. | UI reads the same progress state as the game. |
| `public/` | Asset packs, including provenance-tracked original-game exports for the private prototype and original SF artwork/audio and versioned destination packs. | Preserve editable source assets and provenance outside generated build output. |
| `tests/` | Quest transitions, save migration, invalid state recovery, content validation. | Test player-visible behavior and failure cases. |
| `docs/` | Decisions, source register, fidelity notes, authoring and release instructions. | Separate planned capabilities from verified ones. |

M1 may use a smaller layout; these are ownership boundaries, not a requirement to create empty abstraction layers. Use Phaser for the playfield and ordinary HTML/CSS for the first menus. Add React only when interface complexity justifies it.

## Parallel work and integration

The lead owns shared interfaces, the app shell, integration, the build, and acceptance. Agents receive bounded tasks and distinct files:

- Runtime agent: movement, camera, modular avatar, scenes, collision, interaction presentation.
- Content/state agent: SF scene data, character dialogue, deterministic quest rules, saves, state tests.
- Documentation/design agent: roadmap, milestone acceptance, source register and content requirements.

Agree on scene IDs, item IDs, progression events, and save structure before implementation diverges. Integrate early. Each handoff includes changed files, how to run it, what was verified, and remaining limitations. Agent research is provisional until the lead checks sources or runs the build.

## Fidelity and durability

Evaluate movement, jumping, room transitions, dialogue pacing, inventory use, and silhouette readability against recorded observations of classic gameplay. Establish measurable tuning values in the code and collect playtester feedback. A short prototype can demonstrate the interaction loop; it does not establish final visual fidelity.

Keep browser delivery portable: static production files, lockfile, documented build commands, versioned content/save schemas, editable art sources, and database migrations. Load destination assets as needed. Research APIs are build-time inputs, so an unavailable source cannot interrupt a player's quest.

## Data and release decisions

M1 uses a fictional, compressed SF setting and original procedural placeholder art. It does not claim street-level mapping or use imported map data. [SOURCES.md](SOURCES.md) records the planned source pack and current import status.

Before a public launch, review the actual name, logo, finished art, and any original-game similarities; document permission for third-party assets. This review does not block building original prototype code and assets. A claim of affiliation with Poptropica is outside the current scope.
