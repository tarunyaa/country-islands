# Guest adventure state

The native foundation keeps the player profile and quest rules independent of Canvas, movement, asset URLs, and browser storage. `src/saves/adventure-state.ts` contains immutable transitions; `src/content/early/adventure.ts` supplies the initial declarative content. A country island can provide another `AdventureDefinition` and use the same functions.

## Profile v1

`GuestProfile` stores `schemaVersion`, a stable `id`, guest `name`, `adventureId`, monotonic `revision`, `currentRoom`, feet-position `spawn`, `facing`, `equipment`, unique `inventory`, unique `removedItems`, `collectedPickups`, `events`, and per-quest `active`/`complete` states. Equipment is a map of renderer-defined slot IDs to appearance values. Item and room IDs are strings; original item `6` remains the pig.

The model has local guests only. It contains no account, password, login, or cloud-save claim. A native profile is a new format; it does not import original Flash SharedObjects automatically.

## API

```ts
import {
  createProfile, validateProfile, moveProfile, collectItem,
  interactNpc, useItem, questSummary, createProfileStore,
} from '../saves/index.ts';
import { earlyAdventure } from '../content/early/adventure.ts';

const store = createProfileStore();
let profile = await store.load(earlyAdventure);
let persistedRevision = profile?.revision ?? null;
if (!profile) {
  profile = createProfile(earlyAdventure, { name: 'Curious Fox' });
  await store.save(profile, earlyAdventure, { expectedRevision: persistedRevision });
  persistedRevision = profile.revision;
}
const result = collectItem(profile, earlyAdventure, 'early-pig');
profile = result.profile;
await store.save(profile, earlyAdventure, { expectedRevision: persistedRevision });
persistedRevision = profile.revision; // "Saved" is valid only after the write resolves.
```

The UI must catch load/save failures and show them. It must not replace a failed load with a new profile or report a failed save as successful. The example's pickup is unavailable until the profile is in `Pit`; room transitions call `moveProfile(profile, {roomId, spawn, facing}, adventure)`.

All transitions leave the input profile untouched. A changed action returns a detached profile with `revision + 1`. A no-op returns the original profile, `changed: false`, and a reason in `outcome`. Callers assign `result.profile` explicitly. Opening dialogue returns `dialogue: {speaker, lines, choices}`; selecting a visible choice passes its ID to `interactNpc`. Invalid/stale choices have no effects. Item use must pass the selected item and nearby target to `useItem`.

`matchesCondition` supports nested `all`, `any`, `not`, events, held items, completed quests, and collected pickups. Effects can grant an item, consume it, permanently remove it, record an event, or complete a quest. Effects apply atomically to a copy; impossible effects throw without partially changing the source. Completing a quest requires its declared completion evidence. The engine checks the current room; geometric proximity/hit testing belongs to the interaction layer.

Inventory is unique by item ID. Repeating a grant does not duplicate a card; a permanently removed item cannot be granted again. `consumeItem` removes a held card, while `removeItem` additionally records permanent removal. Repeating a completed permanent-removal effect sequence is a no-op; consuming an absent, never-removed item throws. Pickups also have their own collected IDs so consumed pickups never respawn. Rules that can legitimately grant more than one copy or replenish a consumable need a later model extension.

## Initial proving loop

The installed adventure contains `City2`, `Museum`, `Jamestown`, and `Pit`.

1. In Jamestown, `pig-owner` asks about the missing pig. Selecting `ask-pig` records `askedAboutPig` once.
2. In Pit, pickup `early-pig` grants item `6` (`Prized Porker`) and records the pickup once. Asking the owner first is optional.
3. Back in Jamestown, use item `6` on `pig-owner`. The rule consumes the card, adds `6` to `removedItems`, records `returnPig`, and completes only quest `early.return-pig`.
4. Further collection/use attempts do not grant or consume anything again. The owner then acknowledges its return.

This is a partial authentic pig recovery loop, not completion of the whole original Early Poptropica island. It grants no medallion or island-completion event. The original pig ID/name and quest relationship are preserved; the dialogue prose in this module is newly authored, including the museum guide's selectable conversation. `iconSprite: 'item-6'` is an asset key resolved by the renderer.

## Persistence and failure behavior

`src/saves/profile-store.ts` opens IndexedDB database `poptropica-native-guests` at version `1`. It stores profiles by stable ID and an `activeProfile` reference in a separate metadata store. Both writes share one transaction. `load()` returns `null` only when no active profile exists. A missing referenced profile, invalid payload, unsupported schema, unavailable/denied storage, blocked database upgrade, or interrupted transaction rejects visibly. The adapter never deletes or silently repairs a failed save.

`save()` validates and detaches before writing, then resolves only on transaction completion. Repeated identical saves are allowed. An older revision or different data at the same revision is rejected. Supply its optional third argument `{expectedRevision}` for a compare-and-set guard: `null` requires that no profile with this ID exists; a number requires exact equality with the stored revision. The read, comparison, profile write, and active-profile write all occur in one IndexedDB read/write transaction. A stale tab is rejected even when it has accumulated a higher local revision. Callers serialize writes, track the last loaded/committed revision per profile, and update that value only after a successful commit. A conflict requires reloading or explicit user reconciliation, not an automatic retry with the current stored revision.

The existing two-argument save API remains compatible, but provides only revision ordering; it cannot detect a stale base with a higher revision. Use the third argument for the game integration. This guard preserves data rather than synchronizing tabs live. Reads and writes may accept an `AdventureDefinition` for installed-room, item, pickup, and quest validation; the game should always pass its current adventure. `close()` releases the connection and prevents further use of that store instance.

There is no silent schema migration. A future incompatible profile format needs an explicit reviewed migration before the version is changed. Browser storage is local to this site/browser and may be cleared by the user or browser. No backup/export UI is supplied by this state module.

## Verification

`tests/adventure-state.test.ts` covers identity/appearance/position round trips, immutable transitions, selectable dialogue, grant/consume/pickup idempotence, return completion without a medallion, another declarative country-style adventure, strict malformed-save rejection, atomic failure, compare-and-set revision guards (including a stale higher local revision), and unavailable/denied IndexedDB. It does not emulate IndexedDB transactions. Browser integration must verify actual reload/resume and real IndexedDB commit/failure reporting.
