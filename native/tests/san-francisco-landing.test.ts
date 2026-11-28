import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { city2 } from '../src/data/city2.ts';
import { sfRooms } from '../src/content/san-francisco/index.ts';
import { sfAdventure, SF_EVENTS, SF_ITEMS } from '../src/content/san-francisco/adventure.ts';
import { controllerRoom } from '../src/content/world.ts';
import { createPlayer, stepPlayer } from '../src/engine/controller.ts';
import { createProfile, interactNpc, validateProfile } from '../src/saves/adventure-state.ts';

test('SF street uses the shared Early camera/controller contract and passive local art', () => {
  assert.deepEqual(Object.keys(sfRooms), ['sf-waterfront']);
  const street = sfRooms['sf-waterfront'];
  assert.equal(street.camera, city2.camera);
  assert.equal(street.gravity, city2.gravity);
  assert.equal(street.viewport, city2.viewport);
  assert.equal(street.npcs[0].avatar, 'sf-sam');
  assert.equal(street.npcs[0].sprite.src, '/assets/character/head-skin.svg');
  assert.equal(street.exits.length, 0, 'Unbuilt districts are not presented as working exits');
  const assets = [...street.layers.map(x => x.src), ...(street.props ?? []).map(x => x.sprite.src),
    ...Object.values(sfAdventure.items).map(x => x.iconSprite), '/assets/islands/san-francisco/map-island.svg'];
  for (const asset of assets) {
    const svg = readFileSync(new URL(`../public${asset}`, import.meta.url), 'utf8');
    assert.ok(/<(?:\w+:)?svg\b/.test(svg), `${asset} is an SVG`);
    assert.doesNotMatch(svg, /<(script|foreignObject)\b|(?:href|src)=["']https?:/i);
  }
  assert.equal(existsSync(new URL('../public/assets/sf/', import.meta.url)), false, 'Rejected standalone art is removed');
});

test('the real classic controller can jump from the street onto the visible Ferry Building roof', () => {
  const room = controllerRoom(sfRooms['sf-waterfront']);
  const player = createPlayer({ x: 520, y: 560 });
  stepPlayer(player, { x: 520, y: 495, held: false }, room);
  assert.equal(player.grounded, true);
  for (let tick = 0; tick < 12; tick++) stepPlayer(player, { x: 520, y: 300, held: true }, room);
  assert.equal(player.grounded, false);
  for (let tick = 0; tick < 70; tick++) stepPlayer(player, { x: 520, y: 300, held: false }, room);
  assert.equal(player.grounded, true);
  assert.equal(player.y, 405);
});

test('Sam awards one festival pass; repeated conversation and reload keep its identity', () => {
  const initial = createProfile(sfAdventure, { id: 'look-test' });
  const awarded = interactNpc(initial, sfAdventure, 'sf-sam', 'take-case').profile;
  assert.deepEqual(awarded.inventory, [SF_ITEMS.pass]);
  assert.ok(awarded.events.includes(SF_EVENTS.welcomed));
  assert.equal(interactNpc(awarded, sfAdventure, 'sf-sam', 'take-case').profile, awarded);
  assert.deepEqual(validateProfile(JSON.parse(JSON.stringify(awarded)), sfAdventure), awarded);
});
