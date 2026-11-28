# Classic Poptropica browser baseline

Preserved reference host, updated November 26, 2026. The active browser game now lives in [`../native/`](../native/); see its [architecture](../native/docs/architecture.md) and the [current project status](../docs/PROJECT-STATUS.md). The staged checks below describe this legacy host and its own verification limits.

This project runs preserved **original AS2 game SWFs through self-hosted Ruffle 0.8.0**. It is separate from the earlier [`../archive/earth-prototype/`](../archive/earth-prototype/) Phaser prototype. Original movement, character creation, animation, scenes, and inventory execute inside Ruffle; authored JavaScript supplies the browser host, preservation callbacks, resource routing, and save backup controls. This is not yet the native port.

The build uses `compat/char.swf`, a derivative with one AS2 navigation call changed for compatibility. The original library file remains unchanged, and the build verifies the derivative's manifest hash. See [the navigation compatibility record](docs/NAVIGATION-COMPAT.md) for hashes and the observed map entry and City2-to-Jamestown transition; only the recorded routes have been checked.

The coordinator has observed the original title, creator, map, and a fresh Super Ghost profile entering Early/City2 and reloading from the clean root with its appearance intact. Pointer walking, camera scrolling, the transition to Jamestown, a settler's welcome, the empty inventory controls, and well entry into Balance with rope descent/swimming were observed locally. A real UI backup restore and subsequent root reload retained the same guest appearance and Jamestown. **Stage 1 remains incomplete:** the full quest, intermediate and completed quest-state reload/restore, and the private deployed build still need the recorded gameplay checks.

Those local observations used the earlier native-POST launch path. On the private deployed site, the service-worker script request returned **401** during registration. The replacement uses an in-page fetch adapter for known same-origin preservation services and full-page root-query navigation for room launches, so it requires no service-worker registration. Gameplay/save regression is pending. See [the private-host incident and checks](docs/PRIVATE-HOST-COMPAT.md).

## Run locally

Prerequisites: Node.js **22.18 or newer**, npm, Python 3, curl, and network access for the initial dependency/library downloads. No Adobe plugin, PHP installation, or system Java runtime is required.

From this directory:

```sh
npm ci
sh scripts/download-library.sh
npm test
npm run build
npm run dev
```

Open [http://127.0.0.1:4174](http://127.0.0.1:4174). The server serves `dist/`; it is not a source watcher. Rebuild and reload after source changes. The current **26 passing tests** cover translated services, launch request handling, save validation/backup/restore and rollback, and AMF conversion; they do not constitute a full island playthrough.

The library command downloads the approximately 219 MB AS2 archive when absent, verifies its size/hashes and ZIP CRCs, rejects unsafe entries, and extracts it without running bundled executables. `library/`, `.downloads/`, dependencies, and build output are ignored by Git.

## What is implemented

- `src/runtime/`: Ruffle loading with explicit `noScale` matching the preserved embed, original character-helper startup, room-change callbacks, saved-room selection, same-origin URL rewrites, and JSON backup/restore of Ruffle SharedObjects.
- `src/services/legacy-services.js`: translated preservation PHP responses. The private-host replacement routes known same-origin requests through an in-page adapter; historical `service-worker.js`/native-POST handling is not the required production path. This does not restore the original production backend.
- `tools/build.mjs`: copies the installed Early/Home/Global scene directories, shared resources, pinned Ruffle JavaScript/WASM, navigation derivative, and authored host into `dist/`. The original map may show other islands whose rooms are not installed.
- `tools/dev-server.mjs`: local static server with matching legacy-service and native POST launch handling. Root-SWF loading messages are deliberately not proof that a room or quest is playable.

The build emits `dist/build-info.json` and a deployment manifest. The replacement deployment path requires HTTPS, working JavaScript/WASM MIME types, and files at the origin root; it does not require a service worker. Opening `index.html` with `file://` is insufficient. Test the private deployed origin separately; earlier local POST results do not validate the replacement adapter.

## Provenance and saves

The [Flashpoint preservation guide](https://flashpointarchive.org/datahub/Legacy_Poptropica_Support) links the [AS2 archive](https://archive.org/download/poptropica-gamezips/AS2/83e1b5e7-4282-4bbd-868e-dcfa965e4abf.zip). Verified SHA-256:

```text
9d17bce55743ccef694f6ebb92ade30bfae17073ef1b6c12463e5e66186cc1cd
```

See `library-manifest.json`, `source-audit.json`, and [the library audit](docs/LIBRARY-AUDIT.md) for verified entry points, file inventory, and callbacks. Ruffle is pinned in `package.json` and `package-lock.json`; changing its version requires compatibility and save checks.

The independently implemented [AMF compatibility bridge](src/runtime/amf-compat.js) follows Adobe's [AMF 0](https://ossrs.io/lts/en-us/assets/files/amf0_spec_121207-ac97fd4db9408706cd816b681ca3918c.pdf) and [AMF 3](https://ossrs.io/lts/en-us/assets/files/amf3_spec_121207-5ec039969edc9d9b7cd53607ec3253d9.pdf) specifications and Ruffle's LSO/reference handling. At the AS3 helper → AS2 handoff it converts `Char` and `TransitToken` SharedObjects from AMF3 to AMF0, retaining the first original bytes separately for recovery. It preserves supported application values, rejects unsupported types, and does not create character or quest fields. Fresh Super Ghost entry and clean-root reload retained the avatar's appearance without a recovery warning; a UI backup restore plus clean-root reload also retained guest appearance and Jamestown. Quest-item and completed-state persistence remain unverified. See [the save compatibility evidence](docs/SAVE-COMPAT.md) and [actual local session record](tests/reference/early-poptropica-super-ghost.session.json).

Guest progress uses Ruffle SharedObjects in browser localStorage. Last-room metadata alone is not quest progress. Backup/restore preserves the current SharedObject bytes and validates the archive identity; a local UI restore/reload smoke check retained guest appearance and Jamestown, while quest progress remains unverified. Storage is local to the browser/origin, clearing site data can erase it, and no accounts/cloud sync are implemented. Credits, advertising, and social/network services are preserved stubs or unavailable. Original-game redistribution rights remain unresolved; this is the authorized private prototype.

## Acceptance and next stage

Follow [the concrete Early Poptropica route](docs/reference/EARLY-POPTROPICA-PLAYTHROUGH.md); fill `tests/reference/early-poptropica-session.template.json` with actual screenshots, state, reload results, and diagnostics. A visible title/map or successful build does not complete that gate.

The original restoration plan used this host as its first reference stage. The current [project specification](../docs/PROJECT-SPEC.md) supersedes full historical-island completion as a prerequisite: the native TypeScript/Canvas2D game uses bounded source comparisons while building reusable country-island systems. Legacy emulator observations are not automatically exact original-Flash measurements. This host remains a separate reference and does not run inside the native game.
