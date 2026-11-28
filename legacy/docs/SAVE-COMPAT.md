# AS3 helper → AS2 save compatibility

Updated November 26, 2026. This describes a compatibility boundary in pinned **Ruffle 0.8.0**, not a change to original character or quest logic. A fresh guest has entered and reloaded into the original island with its appearance retained. A local UI restore/reload retained guest appearance and Jamestown. Quest-state persistence remains unverified; Stage 1 is incomplete.

## Diagnosis and evidence

The preserved AS3 save helper requests `objectEncoding = 0`. Ruffle 0.8.0's [AS3 SharedObject implementation](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm2/globals/flash/net/shared_object.rs) stubs that setter and writes its LSO using AMF3. The subsequent original AS2 game reads the same saved character through AVM1. Its [AMF deserializer](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/amf.rs) does not handle AMF3 integer values and does not restore an AMF3 array's dense portion through the ECMA-array path. Unsupported values become `undefined`; strings can survive. This explains a partial character rather than a wholly unreadable save.

In the coordinator's earlier browser diagnosis of the **Lone Lion** test character, the name strings survived while gender, age, and hair fields became `undefined`. This is an observed symptom from that test, separate from the source-derived explanation above. It does not establish quest or persistence correctness.

Poptropica Love's publicly served [`legacy-sol.mjs`](https://poptropica.love/cloud/legacy-sol.mjs) and [`game-loader.js`](https://poptropica.love/cloud/game-loader.js) were diagnostic references for the encoding boundary and timing. Their implementation was not copied. No reuse license was verified; their behavior is not a substitute for testing this project's pinned Ruffle build.

## Bridge and safety boundary

The independently implemented [`amf-compat.js`](../src/runtime/amf-compat.js) converts AMF3 LSO data into AMF0 for the current-host `Char` and `TransitToken` only. The runtime invokes it before loading the AS2 framework, after removing the AS3 helper and yielding for player teardown. The AS3 `Backup` object remains untouched.

The converter follows Adobe's [AMF 0 specification](https://ossrs.io/lts/en-us/assets/files/amf0_spec_121207-ac97fd4db9408706cd816b681ca3918c.pdf) and [AMF 3 specification](https://ossrs.io/lts/en-us/assets/files/amf3_spec_121207-5ec039969edc9d9b7cd53607ec3253d9.pdf). LSO framing is checked against the [upstream LSO parser/writer](https://github.com/ruffle-rs/rust-flash-lso/tree/master/flash-lso/src); output reference numbering follows the pinned [AVM1 SharedObject reader](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/globals/shared_object.rs), including its implicit root slot.

It retains the first raw pre-conversion bytes under an adapter recovery key before replacement, validates object names and framing, preserves supported values/references, and leaves already-AMF0 bytes unchanged. It does not synthesize character fields, inventory, or quest flags. Unsupported types fail closed rather than being silently flattened. Storage errors trigger rollback; if rollback itself fails, the runtime reports that failure explicitly. Recovery copies are separate from the normal save export.

## Current verification and remaining gates

The local results below were recorded on the earlier native-POST launch path. After the private host returned 401 for the service-worker script, the runtime is switching to known-service in-page fetch handling and full-page root-query launches. The new path must preserve document/helper unload and repeat appearance/room restore plus quest-state checks. Earlier local results do not establish a gameplay pass for this replacement; see [PRIVATE-HOST-COMPAT.md](PRIVATE-HOST-COMPAT.md).

Seven [binary-fixture tests](../tests/amf-compat.test.mjs) cover primitive values and signed integers, explicit `undefined`, nested/dense/associative arrays, aliases and cycles, string/trait/date references, UTF-8 and long strings, unchanged AMF0 input, and malformed/unsupported input. Their separate AMF0 consumer checks the resulting graph. These fixtures establish format behavior, not a real-gameplay round-trip.

The coordinator created fresh guest **Super Ghost** through the original UI on an isolated `127.0.0.1` origin. The original native POST bootstrap carried `room`, `island`, and `startup_path`; entry into **Early/City2** was observed with medium brown skin, orange hair, a yellow/red striped shirt, and gray pants retained, with no recovery warning. Movement and camera scrolling were observed through native drag input. Navigating to the clean root `/?qa=controls` reloaded Super Ghost in City2 with its appearance intact and no recovery warning. Repeated ordinary DOM pointer holds through the local QA panel visibly advanced the avatar and camera right with the original running animation. See the [actual screenshot](reference/evidence/early-city2-super-ghost.jpg) and [separate session record](../tests/reference/early-poptropica-super-ghost.session.json).

A later native click on the original GO RIGHT control loaded Early/Jamestown via POST to `/base.php`. UI-exported backup metadata then identified `lastScene` as Jamestown. A first settler's welcome dialogue and the empty original inventory panel were observed. These checks establish navigation and UI behavior, not quest progress.

The visible Restore backup chooser imported the actual prior UI export `evidence/private/super-ghost-village.json`. The UI reported `Backup restored`; opening clean root `/` loaded original Jamestown and the same Super Ghost appearance. Another root reload retained both, with only the Ruffle unmute overlay. See the [restore screenshot](reference/evidence/early-local-restore-jamestown.jpg). This passes a local guest appearance/room backup-restore-reload smoke check, not quest-item or completed-state persistence.

Native well entry into Early/Balance, rope descent, and swimming were also observed. No item was picked up and no jump-parity measurement was made.

A genuine UI export exists at `evidence/private/super-ghost-working.json`; it is ignored and its contents are not published. Exporting does not prove restoration. No quest item or medallion has yet been verified in this session. Appearance and room retention after reload are visual evidence, not a complete saved-field or quest-state comparison.

Next, verify quest-state backup/restore and complete the [intermediate and medallion save checks](reference/EARLY-POPTROPICA-PLAYTHROUGH.md) and the private hosted run. Record the actual browser/build and failures before marking quest persistence or Stage 1 complete.
