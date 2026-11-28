# Connected adventure verification

November 26, 2026. This records the bounded foundation increment, not a full
Early Poptropica island port or exact source parity.

## Automated checks

79 tests pass. Strict TypeScript and the Vite production build pass.
`python3 tools/adventure-extract.py --check` verifies three room exports,
geometry counts, return links, ten SVG hashes, internal references and absence
of executable/external SVG dependencies. Content checks resolve room, NPC, item,
pickup and browser-asset references. The deployed runtime contains no SWF/WASM.

The route regression traverses from the pig floor to the entrance rope with
ordinary controller input clamped to the moving 640×480 viewport. Every jump,
collision and rope catch after the initial fixture position is simulated; there
are no resets/teleports. This is reachability evidence, not a reference replay.

## Local production build, actual in-app browser

The browser ran the compiled production bundle on localhost. Visible diagnostics
provided coordinates; all gameplay used pointer drags/clicks and game buttons.
No debug movement buttons, teleports, inventory injection or hidden state edits
were used for this route.

1. Continued a local guest, jumped/left the Main Street rope and clicked Museum.
2. Entered Museum, approached the guide, selected a dialogue choice, and clicked
   its exit to return to Main Street.
3. Clicked the Pit entrance, climbed down, crossed the ledges and collected the
   Prized Porker by clicking its sprite. Items showed one card and an active task.
4. Reloaded, chose Continue, and verified the Pit position and pig card persisted.
5. Jumped up the Pit's shelves/ropes and clicked GO UP to return to Main Street.
6. Walked east through the normal boundary transition to Jamestown, approached
   the owner, selected the inventory card's Use action, and clicked the owner.
7. The owner thanked the player, the item count became zero, and saving committed.
8. Reloaded again, chose Continue, and opened Items: the bag was empty and
   “Return the missing pig — Complete!” remained. Talking to the owner after
   reload acknowledged the pig was home. No browser warnings/errors were recorded.

Screenshots are in the parent workspace's `evidence/` directory:

- `native-adventure-pig-inventory.png`
- `native-adventure-pig-returned.png`
- `native-adventure-complete-reload.png`

A second full Pit revisit after completing the return was not performed in the
browser. State tests separately verify repeated collection/use is a no-op and
removed/collected items cannot respawn. Hosted smoke checks and the publication
receipt are recorded in the parent `docs/PROJECT-STATUS.md` after deployment.

## Remaining limits

Only the desktop in-app browser was tested this increment. Safari/Firefox/mobile,
full visual/timing parity, dynamic NPC rig cast, scenery/enemy/moving-platform
behavior, every historical room/quest, creator, classic map/blimp travel and
accounts/cloud saves remain open. Local guest persistence works on this browser
and origin; it is not cross-device storage or an original Poptropica account.
