import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { earlyRooms } from '../src/content/early/index.ts';
import { earlyAdventure } from '../src/content/early/adventure.ts';

test('playable content links rooms, actors, pickups and browser assets without dangling IDs', () => {
  assert.deepEqual(Object.keys(earlyRooms).sort(), [...earlyAdventure.rooms].sort());
  for (const [id, room] of Object.entries(earlyRooms)) {
    assert.equal(room.id, id);
    for (const exit of room.exits) {
      const destination = earlyRooms[exit.destination.roomId]; assert.ok(destination, `${id}/${exit.id}`);
      assert.ok(exit.destination.spawn.x >= 0 && exit.destination.spawn.x <= destination.width);
      assert.ok(exit.destination.spawn.y >= 0 && exit.destination.spawn.y <= destination.baseGround);
    }
    for (const npc of room.npcs) assert.equal(earlyAdventure.npcs[npc.dialogueId].roomId, id);
    for (const pickup of room.pickups) {
      assert.equal(earlyAdventure.pickups[pickup.id].roomId, id);
      assert.equal(earlyAdventure.pickups[pickup.id].itemId, pickup.itemId);
      assert.ok(earlyAdventure.items[pickup.itemId]);
    }
    for (const src of [...room.layers.map(layer => layer.src), ...room.npcs.map(npc => npc.sprite.src), ...room.pickups.map(item => item.sprite.src)]) {
      assert.ok(existsSync(`public${src}`), src);
      const svg = readFileSync(`public${src}`, 'utf8');
      assert.ok(!/<script\b|<foreignObject\b/i.test(svg), `Active content in ${src}`);
      assert.ok(!/(?:href|url)\s*[=(]\s*["']?https?:/i.test(svg), `Remote dependency in ${src}`);
    }
  }
});
