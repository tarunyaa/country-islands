import test from 'node:test';
import assert from 'node:assert/strict';
import type { WorldRoom } from '../src/content/types.ts';
import { createPlayer } from '../src/engine/controller.ts';
import { approachReached, createApproach, hitInteraction, interactionSpriteBounds } from '../src/engine/interactions.ts';
import {
  applyEffects, createProfile, interactNpc, interactProp, moveProfile, resolveItem, useItem, validateProfile,
  type AdventureDefinition,
} from '../src/saves/adventure-state.ts';

const adventure: AdventureDefinition = {
  id: 'props-example', rooms: ['Workshop', 'Town'],
  initial: { roomId: 'Workshop', spawn: { x: 100, y: 500 }, facing: 1 },
  items: {
    key: {
      id: 'key', name: 'Service key', description: 'A reusable key.', iconSprite: 'key',
      variants: [
        { when: { event: 'panelReady' }, name: 'Calibrated key', iconSprite: 'ready-key' },
        { when: { event: 'inspected' }, description: 'Its number matches the panel.' },
      ],
    },
    coin: { id: 'coin', name: 'Coin', description: 'An ordinary coin.', iconSprite: 'coin' },
  },
  pickups: {},
  npcs: {
    keeper: { id: 'keeper', name: 'Keeper', roomId: 'Workshop', when: { event: 'accessible' }, dialogue: [{ lines: ['Hello.'] }] },
  },
  props: {
    panel: {
      id: 'panel', name: 'Service panel', roomId: 'Workshop', when: { event: 'accessible' },
      itemUseNoMatch: ['The panel needs the numbered service key.'],
      dialogue: [{
        lines: ['Read the number, then insert its key.'],
        choices: [
          { id: 'inspect', label: 'Read the number', effects: [{ type: 'event', eventId: 'inspected' }, { type: 'grantItem', itemId: 'key' }], lines: ['The key number matches.'] },
          { id: 'release', label: 'Release memory', when: { event: 'panelReady' }, effects: [{ type: 'event', eventId: 'released' }, { type: 'completeQuest', questId: 'releaseMemory' }] },
        ],
      }],
    },
    remote: { id: 'remote', name: 'Town terminal', roomId: 'Town', dialogue: [{ lines: ['Town records.'] }] },
  },
  itemUses: [
    { itemId: 'key', targetId: 'panel', when: { all: [{ event: 'inspected' }, { not: { event: 'panelReady' } }] }, effects: [{ type: 'event', eventId: 'panelReady' }], lines: ['The key turns.'] },
    { itemId: 'key', targetId: 'remote', effects: [{ type: 'event', eventId: 'remoteUnlocked' }], lines: ['Town records open.'] },
    { itemId: 'key', targetId: 'keeper', effects: [{ type: 'event', eventId: 'keeperSawKey' }], lines: ['That is the right key.'] },
  ],
  quests: {
    releaseMemory: { id: 'releaseMemory', title: 'Release memory', description: 'Use the service panel.', completeWhen: { event: 'released' } },
  },
};

function guest() { return createProfile(adventure, { id: 'prop-guest' }); }
function accessible() { return applyEffects(guest(), adventure, [{ type: 'event', eventId: 'accessible' }]).profile; }

test('prop choices apply atomic saved effects without changing their input, and repeat idempotently', () => {
  const initial = accessible();
  const before = structuredClone(initial);
  const shown = interactProp(initial, adventure, 'panel');
  assert.deepEqual(shown.dialogue?.choices, [{ id: 'inspect', label: 'Read the number' }]);
  assert.equal(shown.profile, initial);
  const inspected = interactProp(initial, adventure, 'panel', 'inspect');
  assert.equal(inspected.changed, true);
  assert.equal(inspected.profile.revision, initial.revision + 1);
  assert.deepEqual(inspected.profile.inventory, ['key']);
  assert.deepEqual(inspected.profile.events, ['accessible', 'inspected']);
  assert.deepEqual(inspected.dialogue, { speaker: 'Service panel', lines: ['The key number matches.'], choices: [] });
  assert.deepEqual(initial, before);
  const repeated = interactProp(inspected.profile, adventure, 'panel', 'inspect');
  assert.equal(repeated.changed, false);
  assert.equal(repeated.profile, inspected.profile);
});

test('prop room, presence and choice prerequisites reject direct bypass calls', () => {
  const hidden = guest();
  assert.equal(interactProp(hidden, adventure, 'panel', 'inspect').outcome, 'unavailable');
  const initial = accessible();
  const elsewhere = moveProfile(initial, { roomId: 'Town', spawn: { x: 20, y: 30 } }, adventure);
  const before = structuredClone(elsewhere);
  assert.equal(interactProp(elsewhere, adventure, 'panel', 'inspect').outcome, 'unavailable');
  assert.equal(interactProp(initial, adventure, 'panel', 'release').outcome, 'unavailable');
  assert.equal(interactProp(initial, adventure, 'panel', 'missing-choice').outcome, 'unavailable');
  assert.deepEqual(elsewhere, before);
  assert.throws(() => interactProp(initial, adventure, 'toString'), /Unknown prop/);
  assert.throws(() => interactProp(initial, { ...adventure, props: undefined }, 'panel'), /Unknown prop/);
});

test('inventory use reaches props and NPCs, respecting target rooms and presence', () => {
  const inspected = interactProp(accessible(), adventure, 'panel', 'inspect').profile;
  const remote = useItem(inspected, adventure, 'key', 'remote');
  assert.equal(remote.outcome, 'no-match');
  assert.equal(remote.profile, inspected);
  const ready = useItem(inspected, adventure, 'key', 'panel');
  assert.equal(ready.changed, true);
  assert.deepEqual(ready.profile.inventory, ['key'], 'the reusable key is retained');
  assert.ok(ready.profile.events.includes('panelReady'));
  assert.deepEqual(ready.dialogue?.lines, ['The key turns.']);
  assert.equal(useItem(ready.profile, adventure, 'key', 'panel').profile, ready.profile);
  const acknowledged = useItem(ready.profile, adventure, 'key', 'keeper');
  assert.ok(acknowledged.profile.events.includes('keeperSawKey'));
  const hidden = applyEffects(guest(), adventure, [{ type: 'grantItem', itemId: 'key' }, { type: 'event', eventId: 'inspected' }]).profile;
  assert.equal(useItem(hidden, adventure, 'key', 'panel').changed, false);
  assert.equal(useItem(hidden, adventure, 'key', 'keeper').changed, false);
  assert.equal(interactNpc(hidden, adventure, 'keeper').outcome, 'unavailable');
  assert.equal(useItem(inspected, adventure, 'coin', 'panel').outcome, 'unavailable');
});

test('prop completion survives strict save reload and cannot grant the quest twice', () => {
  const inspected = interactProp(accessible(), adventure, 'panel', 'inspect').profile;
  const ready = useItem(inspected, adventure, 'key', 'panel').profile;
  assert.ok(interactProp(ready, adventure, 'panel').dialogue?.choices.some(choice => choice.id === 'release'));
  const complete = interactProp(ready, adventure, 'panel', 'release');
  assert.equal(complete.profile.quests.releaseMemory, 'complete');
  const resumed = validateProfile(JSON.parse(JSON.stringify(complete.profile)), adventure);
  assert.deepEqual(resumed, complete.profile);
  assert.deepEqual(Object.keys(resumed), Object.keys(guest()), 'props add no save schema fields');
  const repeated = interactProp(resumed, adventure, 'panel', 'release');
  assert.equal(repeated.changed, false);
  assert.equal(repeated.profile, resumed);
  assert.equal(resumed.events.filter(event => event === 'released').length, 1);
});

test('wrong inventory cards produce authored prop feedback without applying or consuming anything', () => {
  const initial = applyEffects(accessible(), adventure, [{ type: 'grantItem', itemId: 'coin' }]).profile;
  const mismatch = useItem(initial, adventure, 'coin', 'panel');
  assert.equal(mismatch.outcome, 'no-match');
  assert.equal(mismatch.profile, initial);
  assert.deepEqual(mismatch.dialogue?.lines, ['The panel needs the numbered service key.']);
  const town = moveProfile(initial, { roomId: 'Town', spawn: { x: 10, y: 30 } }, adventure);
  assert.deepEqual(useItem(town, adventure, 'coin', 'remote').dialogue?.lines, ['That item does not fit here.']);
  assert.deepEqual(initial.inventory, ['coin']);
});

test('item variants select the first matching presentation and preserve saved identity and base fields', () => {
  const initial = accessible();
  const base = resolveItem(initial, adventure, 'key');
  assert.equal(base.name, 'Service key');
  const inspected = interactProp(initial, adventure, 'panel', 'inspect').profile;
  const intermediate = resolveItem(inspected, adventure, 'key');
  assert.equal(intermediate.name, 'Service key');
  assert.equal(intermediate.description, 'Its number matches the panel.');
  const ready = useItem(inspected, adventure, 'key', 'panel').profile;
  const before = structuredClone(ready);
  const variant = resolveItem(ready, adventure, 'key');
  assert.equal(variant.name, 'Calibrated key');
  assert.equal(variant.description, 'A reusable key.', 'later matching variants do not merge');
  assert.equal(variant.iconSprite, 'ready-key');
  assert.equal(variant.id, 'key');
  assert.equal(Object.hasOwn(variant, 'when'), false);
  assert.deepEqual(ready, before);
  assert.equal(adventure.items.key.name, 'Service key');
  assert.throws(() => resolveItem(ready, adventure, 'toString'), /Unknown item/);
});

const sprite = { src: '/prop.svg', width: 40, height: 90, originX: 20, originY: 90 };
const room: WorldRoom = {
  id: 'Workshop', name: 'Workshop', width: 1000, height: 600, groundY: 500, baseGround: 550,
  gravity: 1.5, start: { x: 100, y: 500 }, viewport: { width: 640, height: 480 },
  camera: { panMax: 70, easeDivisor: 4, feetOffsetY: 90, backdropScale: .88 },
  layers: [], platforms: [], walls: [], ropes: [], sources: [],
  exits: [{ id: 'door', label: 'Leave', bounds: { x: 400, y: 400, width: 150, height: 150 }, approach: { x: 500, y: 500 }, destination: { roomId: 'Town', spawn: { x: 20, y: 500 } } }],
  npcs: [{ id: 'keeper', name: 'Keeper', x: 500, y: 500, sprite, dialogueId: 'keeper' }],
  props: [{ id: 'panel-art', name: 'Panel', x: 500, y: 500, sprite, interactionId: 'panel', puzzleId: 'calibration', puzzleWhen: { event: 'panelReady' } }],
  pickups: [{ id: 'coin', itemId: 'coin', x: 500, y: 470, sprite: { ...sprite, width: 10, height: 10, originX: 5, originY: 5 } }],
};

test('prop hit priority follows pickups, precedes NPCs and exits, and favors later props', () => {
  assert.equal(hitInteraction(room, { x: 500, y: 470 })?.kind, 'pickup');
  assert.equal(hitInteraction(room, { x: 500, y: 430 })?.kind, 'prop');
  assert.equal(hitInteraction({ ...room, props: [] }, { x: 500, y: 430 })?.kind, 'npc');
  assert.equal(hitInteraction({ ...room, props: undefined }, { x: 500, y: 430 })?.kind, 'npc', 'legacy rooms need no props field');
  assert.equal(hitInteraction(room, { x: 540, y: 430 })?.kind, 'exit');
  const layered = { ...room, props: [...room.props!, { ...room.props![0], id: 'front-panel' }] };
  assert.equal(hitInteraction(layered, { x: 500, y: 430 })?.id, 'front-panel');
});

test('prop sprite origins and approach use the authored feet point without aliasing geometry', () => {
  assert.deepEqual(interactionSpriteBounds(room.props![0]), { x: 480, y: 410, width: 40, height: 90 });
  const target = hitInteraction(room, { x: 500, y: 430 })!;
  assert.deepEqual(target.target, { x: 500, y: 500 });
  assert.deepEqual(target.steerTarget, { x: 500, y: 500 });
  const approach = createApproach(target);
  target.steerTarget.x = 10;
  target.target.y = 10;
  const player = createPlayer({ x: 500, y: 500 });
  assert.equal(approachReached(player, approach), true);
  assert.equal(room.props![0].x, 500);
  assert.equal(room.props![0].y, 500);
});

test('NPCs and props steer to detached reachable approach points without moving sprite targets', () => {
  const propApproach = { x: 400, y: 500 };
  const floating = { ...room, pickups: [], props: [{ ...room.props![0], y: 395, approach: propApproach }] };
  const prop = hitInteraction(floating, { x: 500, y: 350 })!;
  assert.equal(prop.kind, 'prop');
  assert.deepEqual(prop.target, { x: 500, y: 395 });
  assert.deepEqual(prop.steerTarget, { x: 400, y: 500 });
  propApproach.x = 5;
  assert.equal(prop.steerTarget.x, 400, 'selected approach does not alias authored content');
  const approach = createApproach(prop);
  prop.steerTarget.x = 10;
  assert.equal(approach.target.steerTarget.x, 400);
  assert.equal(approachReached(createPlayer({ x: 400, y: 500 }), approach), true);

  const npcApproach = { x: 425, y: 500 };
  const besideNpc = { ...room, pickups: [], props: [], npcs: [{ ...room.npcs[0], approach: npcApproach }] };
  const npc = hitInteraction(besideNpc, { x: 500, y: 430 })!;
  assert.equal(npc.kind, 'npc');
  assert.deepEqual(npc.target, { x: 500, y: 500 });
  assert.deepEqual(npc.steerTarget, { x: 425, y: 500 });
  npcApproach.y = 30;
  assert.equal(npc.steerTarget.y, 500);
  assert.deepEqual(hitInteraction({ ...room, props: [], pickups: [] }, { x: 500, y: 430 })?.steerTarget,
    { x: 500, y: 500 }, 'NPCs without an override retain default steering');
});
