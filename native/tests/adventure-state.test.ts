import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProfile, collectItem, interactNpc, useItem, questSummary, moveProfile,
  validateProfile, applyEffects, matchesCondition, type AdventureDefinition,
} from '../src/saves/adventure-state.ts';
import { createProfileStore, getProfile, ProfileStorageError, validateProfileWrite } from '../src/saves/profile-store.ts';
import { earlyAdventure, PIG_ITEM_ID, PIG_PICKUP_ID, PIG_OWNER_ID, PIG_QUEST_ID } from '../src/content/early/adventure.ts';

function guest() { return createProfile(earlyAdventure, { id: 'test-guest', name: '  Curious Fox  ', equipment: { shirt: 'classic-shirt', skin: '#ddaa77' } }); }
function inRoom(profile: ReturnType<typeof guest>, roomId: string) {
  return moveProfile(profile, { roomId, spawn: { x: 120, y: 300 }, facing: -1 }, earlyAdventure);
}

test('new guest identity, appearance and resume coordinates survive a detached JSON round trip', () => {
  const profile = guest();
  assert.equal(profile.name, 'Curious Fox');
  assert.equal(profile.currentRoom, 'City2');
  assert.deepEqual(profile.inventory, []);
  const moved = inRoom(profile, 'Jamestown');
  const loaded = validateProfile(JSON.parse(JSON.stringify(moved)), earlyAdventure);
  assert.deepEqual(loaded, moved);
  loaded.spawn.x = 999; loaded.equipment.shirt = 'other';
  assert.equal(moved.spawn.x, 120);
  assert.equal(moved.equipment.shirt, 'classic-shirt');
  assert.equal(profile.currentRoom, 'City2');
});

test('NPC choices are selectable and repeated ask/grant effects do not duplicate state', () => {
  const original = inRoom(guest(), 'Jamestown');
  const snapshot = structuredClone(original);
  const opened = interactNpc(original, earlyAdventure, PIG_OWNER_ID);
  assert.equal(opened.changed, false);
  assert.ok(opened.dialogue?.choices.some(choice => choice.id === 'ask-pig'));
  const asked = interactNpc(original, earlyAdventure, PIG_OWNER_ID, 'ask-pig');
  assert.deepEqual(asked.profile.events, ['askedAboutPig']);
  assert.ok(asked.dialogue?.lines[0].includes('Main Street'));
  const repeated = interactNpc(asked.profile, earlyAdventure, PIG_OWNER_ID, 'ask-pig');
  assert.equal(repeated.changed, false);
  assert.equal(repeated.profile, asked.profile);
  assert.deepEqual(original, snapshot);
  const granted = applyEffects(original, earlyAdventure, [{ type: 'grantItem', itemId: PIG_ITEM_ID }]);
  const twice = applyEffects(granted.profile, earlyAdventure, [{ type: 'grantItem', itemId: PIG_ITEM_ID }]);
  assert.deepEqual(twice.profile.inventory, ['6']);
  assert.equal(twice.changed, false);
});

test('pig is collected only in the Pit, survives resume, and can only be collected once', () => {
  const original = guest();
  assert.equal(collectItem(original, earlyAdventure, PIG_PICKUP_ID).outcome, 'unavailable');
  const pit = inRoom(original, 'Pit');
  const collected = collectItem(pit, earlyAdventure, PIG_PICKUP_ID);
  assert.equal(collected.changed, true);
  assert.equal(collected.profile.revision, pit.revision + 1);
  assert.deepEqual(collected.profile.inventory, ['6']);
  assert.deepEqual(collected.profile.collectedPickups, [PIG_PICKUP_ID]);
  assert.deepEqual(pit.inventory, []);
  const resumed = validateProfile(JSON.parse(JSON.stringify(collected.profile)), earlyAdventure);
  const repeated = collectItem(resumed, earlyAdventure, PIG_PICKUP_ID);
  assert.equal(repeated.outcome, 'already-collected');
  assert.equal(repeated.profile, resumed);
  assert.deepEqual(resumed.inventory, ['6']);
});

test('returning the pig consumes item6 exactly once and completes only the partial quest', () => {
  const collected = collectItem(inRoom(guest(), 'Pit'), earlyAdventure, PIG_PICKUP_ID).profile;
  assert.equal(useItem(collected, earlyAdventure, PIG_ITEM_ID, PIG_OWNER_ID).changed, false);
  const village = inRoom(collected, 'Jamestown');
  const wrongTarget = useItem(village, earlyAdventure, PIG_ITEM_ID, 'museum-guide');
  assert.equal(wrongTarget.outcome, 'no-match');
  assert.deepEqual(wrongTarget.profile.inventory, ['6']);
  const returned = useItem(village, earlyAdventure, PIG_ITEM_ID, PIG_OWNER_ID);
  assert.equal(returned.changed, true);
  assert.deepEqual(returned.profile.inventory, []);
  assert.deepEqual(returned.profile.removedItems, ['6']);
  assert.deepEqual(returned.profile.events, ['returnPig']);
  assert.equal(returned.profile.quests[PIG_QUEST_ID], 'complete');
  assert.deepEqual(Object.keys(returned.profile.quests), [PIG_QUEST_ID]);
  assert.ok(!returned.profile.inventory.includes('1001'));
  assert.equal(questSummary(returned.profile, earlyAdventure)[0].complete, true);
  assert.equal(useItem(returned.profile, earlyAdventure, PIG_ITEM_ID, PIG_OWNER_ID).changed, false);
  const repeatedEffects = applyEffects(returned.profile, earlyAdventure, earlyAdventure.itemUses[0].effects);
  assert.equal(repeatedEffects.changed, false);
  assert.equal(repeatedEffects.profile, returned.profile);
  const backInPit = inRoom(returned.profile, 'Pit');
  assert.equal(collectItem(backInPit, earlyAdventure, PIG_PICKUP_ID).outcome, 'already-collected');
  assert.equal(applyEffects(returned.profile, earlyAdventure, [{ type: 'grantItem', itemId: '6' }]).changed, false);
  assert.ok(interactNpc(returned.profile, earlyAdventure, PIG_OWNER_ID).dialogue?.lines[0].includes('home'));
});

test('museum dialogue and declarative conditions need no island-specific engine branch', () => {
  const museum = inRoom(guest(), 'Museum');
  const conversation = interactNpc(museum, earlyAdventure, 'museum-guide');
  assert.equal(conversation.dialogue?.choices.length, 3);
  const choice = interactNpc(museum, earlyAdventure, 'museum-guide', 'about-art');
  assert.ok(choice.dialogue?.lines[0].includes('story'));
  assert.equal(choice.changed, false);
  assert.ok(matchesCondition(museum, { all: [{ not: { event: 'returnPig' } }, { any: [{ hasItem: '6' }, { not: { pickupCollected: PIG_PICKUP_ID } }] }] }));
  const country: AdventureDefinition = {
    id: 'country-example', rooms: ['Town'], initial: { roomId: 'Town', spawn: { x: 10, y: 20 }, facing: 1 },
    items: { key: { id: 'key', name: 'Key', description: 'An example.', iconSprite: 'key-card' } },
    pickups: { foundKey: { id: 'foundKey', itemId: 'key', roomId: 'Town' } },
    npcs: { keeper: { id: 'keeper', name: 'Keeper', roomId: 'Town', dialogue: [{ lines: ['Hello.'] }] } },
    quests: { keyQuest: { id: 'keyQuest', title: 'Return the key', description: 'Example country content.', completeWhen: { event: 'keyReturned' } } },
    itemUses: [{ itemId: 'key', targetId: 'keeper', when: { not: { event: 'keyReturned' } }, effects: [
      { type: 'consumeItem', itemId: 'key' }, { type: 'removeItem', itemId: 'key' },
      { type: 'event', eventId: 'keyReturned' }, { type: 'completeQuest', questId: 'keyQuest' },
    ], lines: ['Thank you.'] }],
  };
  const profile = createProfile(country, { id: 'country-guest' });
  const collected = collectItem(profile, country, 'foundKey');
  const returned = useItem(collected.profile, country, 'key', 'keeper');
  assert.equal(questSummary(returned.profile, country)[0].complete, true);
  assert.deepEqual(returned.profile.removedItems, ['key']);
});

test('unsupported, corrupt or mismatched profiles fail validation without altering their input', () => {
  const valid = guest();
  const invalids = [
    { ...valid, schemaVersion: 2 }, { ...valid, currentRoom: 'Uninstalled' },
    { ...valid, spawn: { x: NaN, y: 3 } }, { ...valid, facing: 0 },
    { ...valid, inventory: ['6', '6'] }, { ...valid, inventory: ['6'], removedItems: ['6'] },
    { ...valid, inventory: ['1001'] }, { ...valid, adventureId: 'other' },
    { ...valid, quests: { [PIG_QUEST_ID]: 'complete' } },
    { ...valid, unexpected: true }, { ...valid, collectedPickups: ['not-a-pickup'] },
    { ...valid, events: new Array(1) }, { ...valid, collectedPickups: new Array(1) },
    { ...valid, inventory: new Array(1) }, { ...valid, removedItems: new Array(1) },
    { ...valid, events: Object.assign(['event'], { extra: 'not-an-index' }) },
  ];
  for (const data of invalids) {
    const before = structuredClone(data);
    assert.throws(() => validateProfile(data, earlyAdventure), /Invalid guest profile/);
    assert.deepEqual(data, before);
  }
  for (const key of ['events', 'collectedPickups', 'inventory', 'removedItems']) {
    assert.throws(() => validateProfile({ ...valid, [key]: new Array(1) }), /Invalid guest profile/);
  }
  assert.throws(() => collectItem(valid, earlyAdventure, 'toString'), /Unknown pickup/);
  assert.throws(() => interactNpc(valid, earlyAdventure, 'toString'), /Unknown NPC/);
});

test('an impossible multi-effect action cannot partially grant or mutate the source profile', () => {
  const profile = guest();
  const before = structuredClone(profile);
  assert.throws(() => applyEffects(profile, earlyAdventure, [
    { type: 'event', eventId: 'shouldNotPersist' }, { type: 'consumeItem', itemId: '6' },
  ]), /Cannot consume/);
  assert.deepEqual(profile, before);
});

test('compare-and-set rejects a stale base even when its local revision is higher', () => {
  const base = guest();
  const tabB = collectItem(inRoom(base, 'Pit'), earlyAdventure, PIG_PICKUP_ID).profile;
  const tabA = inRoom(inRoom(inRoom(base, 'Museum'), 'City2'), 'Jamestown');
  assert.ok(tabA.revision > tabB.revision);
  assert.deepEqual(tabA.inventory, []);
  const before = structuredClone(tabB);
  assert.throws(() => validateProfileWrite(tabA, tabB, earlyAdventure, { expectedRevision: base.revision }), /changed in another tab/);
  assert.deepEqual(tabB, before);
  assert.deepEqual(validateProfileWrite(tabB, base, earlyAdventure, { expectedRevision: base.revision }), tabB);
  assert.deepEqual(validateProfileWrite(tabB, tabB, earlyAdventure, { expectedRevision: tabB.revision }), tabB);
  assert.deepEqual(validateProfileWrite(base, undefined, earlyAdventure, { expectedRevision: null }), base);
  assert.throws(() => validateProfileWrite(base, base, earlyAdventure, { expectedRevision: null }), /changed in another tab/);
  assert.throws(() => validateProfileWrite(tabB, undefined, earlyAdventure, { expectedRevision: 0 }), /changed in another tab/);
  assert.throws(() => validateProfileWrite(tabB, base, earlyAdventure, { expectedRevision: -1 }), /expected save revision is invalid/);
  // The original two-argument API remains available; it has only revision ordering.
  assert.deepEqual(validateProfileWrite(tabA, tabB, earlyAdventure), tabA);
});

test('unavailable or denied IndexedDB reports failure instead of a successful save', async () => {
  const unavailable = createProfileStore();
  await assert.rejects(getProfile(unavailable, earlyAdventure), ProfileStorageError);
  await assert.rejects(unavailable.save(guest(), earlyAdventure), /not been saved/);
  await unavailable.close();
  const denied = createProfileStore({ indexedDB: { open() { throw new DOMException('Denied', 'SecurityError'); } } as unknown as IDBFactory });
  await assert.rejects(denied.save(guest(), earlyAdventure), /could not open/);
  await assert.rejects(denied.load(earlyAdventure), /could not open/);
  await denied.close();
  await assert.rejects(denied.load(), /closed/);
});
