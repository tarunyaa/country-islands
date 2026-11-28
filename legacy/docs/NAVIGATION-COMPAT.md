# AS2 navigation compatibility patch

**Deployment update:** the private host returned 401 for the service-worker script during registration. The replacement browser host uses an in-page adapter for known same-origin PHP services and full-page navigation to the root with validated room/island/startup query parameters. It requires no service worker. The patched `POSTToBase` callback remains the compatibility boundary; the host no longer needs a production POST to a PHP endpoint. Gameplay/save regression is pending. See [PRIVATE-HOST-COMPAT.md](PRIVATE-HOST-COMPAT.md).

The original `char.swf` assigns `room` and `island` to a newly created `loader_mc`, then calls that MovieClip's `getURL('base.php', '_self', 'POST')`. This path is not an ExternalInterface call. Blocking navigation prevents the room change even though the world-map animation has finished.

The original path was tested with pinned Ruffle 0.8.0. After the world-map island click logged `GA :: Logging IslandStarted`, the first receiving document exposed `legacy-launch: null`; a later response was served by a stale service worker and lacked the bootstrap script. Launch parameters were absent, but exact native request-body capture remains pending. Do not describe the browser evidence as a verified empty POST body.

The pinned [MovieClip `getURL` implementation](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/globals/movie_clip.rs#L1555-L1565) serializes [activation locals](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/activation.rs#L2570-L2578) instead of the receiving MovieClip's properties; the original code placed `room` and `island` on that MovieClip. This source-level difference motivates the explicit compatibility bridge, independently of the incomplete request-body capture.

`scripts/patch_navigation.py` creates a separate derivative using trusted local JPEXS 26.5.0 and Java. It verifies the exact original SHA-256, exports AS1/2 pcode, substitutes one call, reassembles the pcode, and independently decompiles the derivative to check the result:

```as
flash.external.ExternalInterface.call("POSTToBase", room, island, "gameplay");
```

The original preservation SWF is unchanged. No quest or save flags are edited. The existing AS3 branch is unchanged. The adapter must validate and handle the existing `POSTToBase` callback. The initial artifact was verified by decompilation; the original map-to-island path and one room transition have now been observed in the browser as described below. Other navigation paths remain unverified.

In an earlier test, the bridge reached the original `createUser.swf`, then gameplay displayed the original lost-look warning. Its source guard checks for missing/invalid `Char.data.gender`; this did not establish a quest or navigation fault. See the separate [save-format diagnosis and compatibility bridge](SAVE-COMPAT.md). The preserved wrapper submits a form and unloads the document between the world map and the create-user helper. The replacement root-query adapter must preserve that full-document unload boundary; a same-page room swap would not establish equivalent helper/save behavior.

## Historical local native-POST observations

On November 26, 2026, fresh guest **Super Ghost** was created through the original UI on an isolated `127.0.0.1` origin. The original native POST bootstrap fields `room`, `island`, and `startup_path` were observed, followed by entry into **Early/City2** with the avatar's appearance retained and no recovery warning. Navigating to the clean root `/?qa=controls` also reloaded Super Ghost in City2 with its appearance intact. Movement and camera scrolling were visible through ordinary pointer controls.

The original right-edge **GO RIGHT** control in City2 was subsequently clicked through native input. It produced a native POST to `/base.php` and loaded the original **Early/Jamestown** village. A UI-exported backup's `lastScene` also identified Jamestown. Clicking an original pilgrim NPC produced automatic approach/camera movement and a welcome speech bubble; the original empty inventory panel opened and closed.

The [City2 screenshot](reference/evidence/early-city2-super-ghost.jpg), [village screenshot](reference/evidence/early-jamestown-super-ghost.jpg), and [actual session record](../tests/reference/early-poptropica-super-ghost.session.json) support the recorded scope. Native well entry also loaded Early/Balance, where rope descent and swimming were observed without item pickup or measured jump parity. A local UI restore of a prior village export and subsequent root reload retained guest appearance and Jamestown. Remaining traversal, quest items, quest-state export/import restoration, and the medallion are unverified. This is not a full-island or quest-persistence pass.

Structural verification found 945 tags in both files, with the same SWF version and stage header. Only tag index 12 (`DoAction`) differs, growing from 79,311 to 79,371 bytes. Every other tag body is byte-identical. The script enforces this constraint and refuses an output path that would overwrite the preserved source.

Run `python3 scripts/patch_navigation.py`; use `--java`, `--ffdec`, and `--output` to select trusted local tool paths/output. The default curated derivative is `compat/char.swf`, with `compat/char.manifest.json` recording source-archive and SWF hashes. No binary downloads or installations occur in this script. The production build must overlay this derivative only after checking its manifest hash; the acquisition library remains intact.

Original SHA-256: `cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa`.

Initial derivative SHA-256: `def979af717e0ff1887fb0b3ca929a5fba89ecc10ca7340d1deea3e2926b9064`.
