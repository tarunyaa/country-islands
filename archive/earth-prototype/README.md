# Poptropica · Earth Edition — San Francisco

A private recreation of the classic Poptropica experience in TypeScript/Phaser, with new Earth-based adventures. The first playable milestone is **The Rooftop Radio**, set in a fictional, compressed neighborhood inspired by North Beach and San Francisco's waterfront.

## Run

Requires Node.js 22.18+ (Node 24 recommended).

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Production and checks:

```sh
npm test
npm run build
npm run preview
```

## Play

Hold in the scene to move: near the avatar walks, farther away runs; click above the avatar to jump. Release to stop. A/D or left/right arrows move; Space, W, or Up jump; E interacts with nearby characters, items, and exits. Clicking a character/sign approaches it automatically. Escape dismisses panels and dialogue.

Find Dev's copper-wire spool on the waterfront ledge, trade it for a fuse, visit June's workshop, then repair the rooftop radio to collect a postcard. The original satchel menu opens Items, Map, Quests, Costume, and Sound. Items are cards with contextual USE; Costume copies Dev’s or June’s outfit. Quests tracks progress and offers a restart; Map returns to the waterfront. Sound enables synthesized interaction chimes.

Progress is saved locally in the current browser and origin. Storage failures do not block play and are reported in the status. Accounts/cloud sync are a later milestone.

## Source layout

- `src/main.ts`: Phaser adventure scene and HTML interface integration.
- `src/game/art.ts`: SF scenery, original character-part textures, and the animated modular rig.
- `src/game/types.ts`: shared scene, quest, and save contracts.
- `src/content/sanFrancisco.ts`: location layouts, platforms, exits, and characters.
- `src/state/progress.ts`: validated saves, inventory transitions, objectives, dialogue.
- `tests/progress.test.ts`: quest prerequisites, replay prevention, corruption recovery and storage failure checks.
- `docs/ROADMAP.md`: milestones and ownership.
- `docs/FIRST-MILESTONE.md`: player journey and acceptance.
- `docs/SOURCES.md`: future geographic research and provenance.

## Boundaries

This milestone uses fictional SF layouts and project-created scenery/quests. It imports selected original logo, HUD, character geometry, cursors, and embedded dialogue font for this user-authorized private prototype. `public/assets/legacy/` holds static SVG/PNG/TTF exports with provenance; it contains no executable SWF and the browser has no Flash/Ruffle dependency. Rights for a wider release remain unresolved. No map datasets have been imported.

This is a foundation, not a complete feature-parity release. Exact reference timing, the full character creator and Costumizer parts, classic travel map/blimp, account UI/backend, medallions, deeper quests, and common rooms remain open. See `docs/CLASSIC-FIDELITY.md`.

The production output is a static `dist/` directory, portable to a static host/CDN. The current private preview is deployed through Sites.
