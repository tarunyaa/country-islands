import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { islands, islandForRoom, migrateProfileToWorld, travelToIsland, worldAdventure, worldRooms } from '../src/content/islands.ts';
import { earlyAdventure, PIG_ITEM_ID, PIG_OWNER_ID, PIG_PICKUP_ID, PIG_QUEST_ID } from '../src/content/early/adventure.ts';
import { SF_EVENTS, SF_ITEMS, SF_QUEST, sfAdventure } from '../src/content/san-francisco/adventure.ts';
import { collectItem, createProfile, interactNpc, moveProfile, useItem, validateProfile } from '../src/saves/adventure-state.ts';
import { validateProfileWrite } from '../src/saves/profile-store.ts';
import { controllerRoom } from '../src/content/world.ts';
import { createPlayer, stepPlayer } from '../src/engine/controller.ts';

test('one world registry installs both islands with unique content IDs and valid arrivals', () => {
  assert.equal(worldAdventure.id, 'classic-islands');
  assert.deepEqual(Object.keys(islands), ['early', 'san-francisco']);
  assert.equal(worldAdventure.rooms.length, earlyAdventure.rooms.length + sfAdventure.rooms.length);
  assert.deepEqual(new Set(worldAdventure.rooms), new Set(Object.keys(worldRooms)));
  for (const island of Object.values(islands)) {
    assert.ok(island.mapImage.startsWith('/assets/'));
    assert.ok(existsSync(new URL(`../public${island.mapImage}`, import.meta.url)), island.mapImage);
    assert.equal(islandForRoom(island.arrival.roomId), island);
    assert.equal(islandForRoom(island.blimp.roomId), island);
    assert.ok(island.arrival.spawn.x >= 0 && island.arrival.spawn.x <= worldRooms[island.arrival.roomId].width);
    assert.ok(island.arrival.spawn.y >= 0 && island.arrival.spawn.y <= worldRooms[island.arrival.roomId].height);
    for (const room of Object.values(island.rooms)) {
      assert.equal(islandForRoom(room.id), island);
      for (const exit of room.exits) assert.ok(Object.hasOwn(worldRooms, exit.destination.roomId));
    }
  }
  for (const item of Object.values(worldAdventure.items)) {
    assert.ok(item.iconSprite.startsWith('/assets/'), 'Item art is owned by content, without shell-specific path rules');
    assert.ok(existsSync(new URL(`../public${item.iconSprite}`, import.meta.url)), item.iconSprite);
  }
  assert.equal(islandForRoom('missing'), undefined);
  assert.equal(islandForRoom('toString'), undefined);
  for (const field of ['items', 'pickups', 'npcs', 'props', 'quests'] as const) {
    const ids = Object.values(islands).flatMap(island => Object.keys(island.adventure[field] ?? {}));
    assert.equal(new Set(ids).size, ids.length, `${field} IDs must be globally unique`);
    assert.deepEqual(new Set(Object.keys(worldAdventure[field] ?? {})), new Set(ids));
  }
});

test('Early blimp arrival rests on the actual preserved deck under the real controller', () => {
  const destination = islands.early.arrival;
  const player = createPlayer({ x: destination.spawn.x, y: destination.spawn.y - 1 });
  player.grounded = false;
  const room = controllerRoom(worldRooms[destination.roomId]);
  for (let tick = 0; tick < 15; tick++) stepPlayer(player, { x: player.x, y: player.y - 65, held: false }, room);
  assert.equal(player.grounded, true);
  assert.equal(player.y, destination.spawn.y);
  assert.equal(player.x, destination.spawn.x);
});

test('blimp travel preserves one identity, appearance and independent island progress', () => {
  const initial = createProfile(worldAdventure, { id: 'world-guest', name: 'Traveler', equipment: { shirt: 'classic-shirt' } });
  const pit = moveProfile(initial, { roomId: 'Pit', spawn: { x: 840, y: 1696.75 } }, worldAdventure);
  const collected = collectItem(pit, worldAdventure, PIG_PICKUP_ID).profile;
  const before = structuredClone(collected);
  const sf = travelToIsland(collected, 'san-francisco');
  assert.equal(sf.id, initial.id);
  assert.equal(sf.name, initial.name);
  assert.deepEqual(sf.equipment, initial.equipment);
  assert.deepEqual(sf.inventory, [PIG_ITEM_ID]);
  assert.equal(sf.revision, collected.revision + 1);
  assert.deepEqual(collected, before);
  const welcomed = interactNpc(sf, worldAdventure, 'sf-sam', 'take-case').profile;
  assert.ok(welcomed.inventory.includes(SF_ITEMS.pass));
  assert.ok(welcomed.events.includes(SF_EVENTS.welcomed));
  const early = travelToIsland(welcomed, 'early');
  const village = moveProfile(early, { roomId: 'Jamestown', spawn: { x: 2020, y: 807.5 } }, worldAdventure);
  const returned = useItem(village, worldAdventure, PIG_ITEM_ID, PIG_OWNER_ID).profile;
  assert.equal(returned.quests[PIG_QUEST_ID], 'complete');
  assert.equal(returned.quests[SF_QUEST], 'complete');
  const back = travelToIsland(returned, 'san-francisco');
  assert.ok(back.inventory.includes(SF_ITEMS.pass));
  assert.ok(back.events.includes(SF_EVENTS.welcomed));
  assert.ok(back.removedItems.includes(PIG_ITEM_ID));
  assert.ok(back.collectedPickups.includes(PIG_PICKUP_ID));
  assert.equal(back.quests[PIG_QUEST_ID], 'complete');
  assert.deepEqual(validateProfile(JSON.parse(JSON.stringify(back)), worldAdventure), back);
  assert.equal(travelToIsland(back, 'san-francisco'), back, 'repeat arrival at the same hub is idempotent');
  assert.throws(() => travelToIsland(back, 'toString'), /Unknown island/);
});

test('single-island profiles migrate explicitly without losing progress or changing their source', () => {
  const original = createProfile(earlyAdventure, { id: 'legacy-early', equipment: { skin: '#ddaa77' } });
  const pit = moveProfile(original, { roomId: 'Pit', spawn: { x: 840, y: 1696.75 } }, earlyAdventure);
  const collected = collectItem(pit, earlyAdventure, PIG_PICKUP_ID).profile;
  const village = moveProfile(collected, { roomId: 'Jamestown', spawn: { x: 2020, y: 807.5 } }, earlyAdventure);
  const legacy = useItem(village, earlyAdventure, PIG_ITEM_ID, PIG_OWNER_ID).profile;
  const before = structuredClone(legacy);
  const migrated = migrateProfileToWorld(legacy);
  assert.equal(migrated.id, legacy.id);
  assert.equal(migrated.adventureId, 'classic-islands');
  assert.equal(migrated.currentRoom, legacy.currentRoom);
  assert.deepEqual(migrated.spawn, legacy.spawn);
  assert.deepEqual(migrated.equipment, legacy.equipment);
  assert.deepEqual(migrated.events, legacy.events);
  assert.deepEqual(migrated.collectedPickups, legacy.collectedPickups);
  assert.deepEqual(migrated.removedItems, legacy.removedItems);
  assert.equal(migrated.quests[PIG_QUEST_ID], 'complete');
  assert.equal(migrated.quests[SF_QUEST], 'active');
  assert.equal(migrated.revision, legacy.revision + 1);
  assert.deepEqual(legacy, before);
  assert.deepEqual(migrateProfileToWorld(migrated), migrated, 'world imports do not increment the revision again');
  // The validated migration write compares against the legacy revision before
  // normal world-scoped writes can use the new adventure ID.
  assert.deepEqual(validateProfileWrite(migrated, legacy, undefined, { expectedRevision: legacy.revision }), migrated);
});

test('SF imports retain their inventory, while unknown or invalid imports preserve their input', () => {
  const sf = createProfile(sfAdventure, { id: 'legacy-sf' });
  const welcomed = interactNpc(sf, sfAdventure, 'sf-sam', 'take-case').profile;
  const migrated = migrateProfileToWorld(welcomed);
  assert.deepEqual(migrated.inventory, welcomed.inventory);
  assert.deepEqual(migrated.events, welcomed.events);
  assert.equal(migrated.currentRoom, welcomed.currentRoom);
  assert.equal(migrated.quests[SF_QUEST], 'complete');
  assert.equal(migrated.quests[PIG_QUEST_ID], 'active');
  for (const invalid of [{ ...sf, adventureId: 'unknown-adventure' }, { ...sf, quests: {} }, { ...sf, extra: true }]) {
    const before = structuredClone(invalid);
    assert.throws(() => migrateProfileToWorld(invalid));
    assert.deepEqual(invalid, before);
  }
});
