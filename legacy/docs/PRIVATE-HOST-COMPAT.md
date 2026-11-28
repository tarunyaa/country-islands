# Private-host service compatibility

Recorded November 26, 2026. **Replacement startup and one local exit observed; hosted regression pending. Stage 1 remains incomplete.**

## Observed incident

The user-visible private deployment failed while registering the module service worker. The script request for `/service-worker.js` with its version query returned **401** at the private host's gate. The earlier host boot required registration/control before starting the game, so this blocked startup.

This establishes that script request's status in this deployment. The precise authentication/session mechanism is unconfirmed; it does not establish a universal private-host or service-worker limitation. A coordinator's successful session does not prove the user's access path will succeed.

## Replacement path

The runtime uses a scoped **in-page fetch adapter for known same-origin preservation PHP routes**, using the existing translated service handlers and retaining their exact responses. Unknown PHP routes return 404; assets and other origins use ordinary fetching. This does not restore the production backend or bypass private-site access controls.

The patched `POSTToBase` callback validates room/island/startup values, then performs **full-page navigation to the site root with query parameters**. The old document/helper unload before startup resumes. This avoids a hosted PHP POST requirement while preserving the lifecycle boundary relevant to SharedObjects. Service-worker registration is not required by this design.

Browser modules use a content-versioned directory so cached imports cannot keep registering the retired worker. Previously controlled sessions unregister only this site's legacy worker and navigate with a root GET, preserving their launch destination and save data.

## Replacement observations

On a plain Python static server at `http://127.0.0.1:4175`, the original title and a direct Early/Jamestown launch rendered. A native click on the original left exit performed root-query navigation through `AdGroundH` and rendered City2. No PHP server or service worker was used. The initial virtual-room reload exposed a consumed-token issue; the corrected build canonicalizes the URL to City2 and a subsequent full reload rendered City2 with the same default avatar.

Tested browser app identity: `fc56e7215c21b4b5`. [Reload screenshot](reference/evidence/early-static-query-reload.png). This was a default local test character, not the earlier Super Ghost save-restore test.

The adapter/launch/save test suite passes 35 tests. These include POST category bodies, exact delegation of asset requests, aborts, response URLs, unknown PHP 404s, and invalid launch parameters. This does not establish complete island gameplay or quest-state persistence.

## Pending regression gate

The [Super Ghost session](../tests/reference/early-poptropica-super-ghost.session.json) records local navigation and guest appearance/room restore on the **earlier native-POST path**. It does not validate the replacement.

- Start the affected private deployment without service-worker registration, including the user's access path.
- Create a fresh guest through the original UI and enter City2 through the root-query handoff with appearance intact.
- Repeat original room exits, NPC/inventory interaction, well/rope/swimming checks, and document/helper unload across launches.
- Repeat genuine UI backup import and root reload for appearance/room; separately verify intermediate and completed **quest-state** persistence.
- Verify known service responses, unknown PHP rejection, asset-request delegation, and rejection of invalid launch parameters.

No full quest, replacement-path backup restore, or completed-state persistence pass is claimed here. Hosted startup is pending publication and browser verification.
