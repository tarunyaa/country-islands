# Country Islands

A native browser adventure with classic Poptropica movement and presentation,
and original country islands. The active game connects four Early Poptropica
rooms and one San Francisco landing street through the same world map, blimp,
character, backpack and browser guest save.

**Handing this project to another model? Start with [HANDOFF.md](HANDOFF.md)**
for the goal, current state, implementation plan, screenplay and resource catalog.

[Play the private game](https://classic-native-city2.sugarystrawberry6.chatgpt.site/).
San Francisco currently includes Sam's introduction and a Festival Pass. The
other districts and the full [Out of Memory story](docs/islands/SAN-FRANCISCO-PLOT.md)
remain future content.

## Workspace

```text
Poptropica/
├── native/                  active TypeScript browser game
│   ├── src/main.ts          entry point
│   ├── src/app/             title, loading, menus and game session
│   ├── src/engine/          movement, collision, camera and interaction
│   ├── src/render/          classic character rig and animation
│   ├── src/content/         island registry, rooms and stories
│   ├── src/saves/           guest state and browser storage
│   ├── src/ui/              conversations, backpack and journal
│   ├── public/assets/       browser-ready artwork and provenance
│   ├── tools/               offline extraction and art preparation
│   └── tests/
├── legacy/                  preserved Flash package and Ruffle reference host
├── archive/earth-prototype/ earlier Phaser experiment
├── docs/                    current goal, specification, plot and status
└── evidence/                screenshots and comparison records
```

`native/` is the product. Its landing/title screen, loading, map and gameplay
belong to one application. `legacy/` supplies reference files and offline
extraction inputs; its Flash engine and Ruffle host are separate from the native
deployment. The archive is historical. The top-level Git repository tracks the source,
artwork and documentation across these folders. Existing local project histories
remain intact for deployment and reference work.

## Run the active game

Install its dependencies once:

```sh
npm --prefix native ci
```

Run these commands from the workspace root:

```sh
npm run dev
npm test
npm run build
npm run preview
```

Development and preview use [http://127.0.0.1:4176/](http://127.0.0.1:4176/).
The production output is `native/dist/`. The root commands forward to the native
project; they do not build or bundle the legacy host. `npm run test:legacy` runs
its separate reference-host tests after its dependencies are installed.

## Project documents

- [Architecture](native/docs/architecture.md): native app structure, player journey and island contract.
- [Goal](docs/PROJECT-GOAL.md): the intended game and success criteria.
- [Specification](docs/PROJECT-SPEC.md): scope, milestones and acceptance criteria.
- [Status](docs/PROJECT-STATUS.md): implementation, verification and remaining work.
- [Country authoring](native/docs/country-authoring.md): adding content to the shared game.
- [Legacy reference](legacy/README.md): preservation files, Ruffle host and its verification limits.

The native app uses TypeScript, Canvas2D, HTML/CSS and SVG/JSON assets. It runs
without Flash or Ruffle. Guest progress currently stays in the browser; game
accounts, cloud saves and multiplayer are not implemented. Hosting sign-in
protects the private demo and is separate from game identity.

## Version control

Commit project changes from this workspace root. The repository contains normal
files under `native/`, `legacy/` and `archive/`; these are not Git submodules and
a fresh clone does not require separate checkouts. Nested local `.git` histories
are excluded from the root snapshot and preserved on this machine.

Dependencies, builds, caches, private/raw diagnostics and downloaded preservation
packages are ignored. The native game can be installed and built from the tracked
source and browser-ready assets. The legacy reference additionally requires its
local preserved library, as described in [its README](legacy/README.md).
