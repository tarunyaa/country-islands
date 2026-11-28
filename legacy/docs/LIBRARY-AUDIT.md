# AS2 preservation library

Downloaded and verified November 26, 2026. This is original game data, not a native port.

Source: [Flashpoint's preserved guide](https://flashpointarchive.org/datahub/Legacy_Poptropica_Support); artifact [AS2 ZIP](https://archive.org/download/poptropica-gamezips/AS2/83e1b5e7-4282-4bbd-868e-dcfa965e4abf.zip). Archive size 218,834,123; MD5 and SHA-1 match metadata. SHA-256: `9d17bce55743ccef694f6ebb92ade30bfae17073ef1b6c12463e5e66186cc1cd`.

Reproduce with `sh scripts/download-library.sh`. The verifier rejects traversal, links, and executables, validates every ZIP CRC, then extracts to `library/`. No bundled executable or installer runs. The archive contains 4,825 files and 218,743,480 uncompressed bytes.

## Entry and boot

The origin root is `library/content/www.poptropica.com`. Preserve paths relative to that root when serving: SWFs load additional files by those paths.

`base.php` is the preservation wrapper. For an initialized character, its standard scene loads `framework.swf` at 1010×645 with `desc=City2`, `island=Early`, `startup_path=gameplay`, `state=return_user_standard`. Config independently confirms Early's main scene is City2, coordinates 897/560, medallion 1001.

An empty profile should take the Home helper flow first. `saveData.swf`/`createUser.swf` manage character data; directly loading City2 with no character is not equivalent to an initialized save.

## Services

- `base.php`: GET/POST parameters become JSON and drive room/island/startup_path. `POSTToBase` submits those three fields.
- `index.php`: redirects to base.php.
- `time.php`: Unix time. Inventory menu and redeemable store items also generate PHP responses.
- Other PHP paths mostly return static preservation stubs. A browser server must return their content rather than expose unexecuted PHP.
- Multiplayer is explicitly unavailable in the preserved wrapper. Offline helper scenes skip advertisements or restart quests.

## Save data

`PopUtils.as` confirms AMF0 `Char` at local root `/`; `flashpointReady` is readiness. Do not mistake localStorage `lastScene` for progress. `PopBundler.as` defines an export container; restoring Ruffle state is a separate integration concern.

All fields and per-file CRCs are in `library-manifest.json`.
