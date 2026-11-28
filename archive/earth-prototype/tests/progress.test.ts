import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createNewSave, getDialogue, getObjective, loadSave, persistSave, reduceProgress, SAVE_KEY } from '../src/state/progress.ts';
import type { SaveData } from '../src/game/types.ts';

test('the adventure can be completed in order while preserving location and outfit', () => {
  const initial: SaveData = { ...createNewSave(), scene: 'rooftops', x: 1480, outfit: 'coral' };
  const collected = reduceProgress(initial, 'collect');
  const traded = reduceProgress(collected, 'trade');
  const completed = reduceProgress(traded, 'repair');
  assert.deepEqual(collected.inventory, ['spool']);
  assert.equal(collected.stage, 'return-spool');
  assert.deepEqual(traded.inventory, ['fuse']);
  assert.equal(traded.stage, 'repair-radio');
  assert.deepEqual(completed, { ...initial, stage: 'complete', inventory: ['postcard'] });
  assert.deepEqual(initial.inventory, []);
  assert.deepEqual(collected.inventory, ['spool']);
  assert.deepEqual(traded.inventory, ['fuse']);
});

test('trade and repair cannot skip the item prerequisites', () => {
  const initial = createNewSave();
  assert.equal(reduceProgress(initial, 'trade'), initial);
  assert.equal(reduceProgress(initial, 'repair'), initial);
  const missingSpool: SaveData = { ...initial, stage: 'return-spool' };
  const wrongItem: SaveData = { ...initial, stage: 'repair-radio', inventory: ['spool'] };
  assert.equal(reduceProgress(missingSpool, 'trade'), missingSpool);
  assert.equal(reduceProgress(wrongItem, 'repair'), wrongItem);
  const collected = reduceProgress(initial, 'collect');
  assert.equal(reduceProgress(collected, 'repair'), collected);
});

test('repeated interactions cannot duplicate items, replay trades or erase the reward', () => {
  const collected = reduceProgress(createNewSave(), 'collect');
  assert.equal(reduceProgress(collected, 'collect'), collected);
  const traded = reduceProgress(collected, 'trade');
  assert.equal(reduceProgress(traded, 'trade'), traded);
  assert.equal(reduceProgress(traded, 'collect'), traded);
  const complete = reduceProgress(traded, 'repair');
  for (const event of ['collect', 'trade', 'repair'] as const) assert.equal(reduceProgress(complete, event), complete);
  assert.deepEqual(complete.inventory, ['postcard']);
});

test('saving and reloading every quest stage preserves progress, appearance and position', () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  let save: SaveData = { ...createNewSave(), scene: 'workshop', x: 639.5, outfit: 'violet' };
  for (const event of [undefined, 'collect', 'trade', 'repair'] as const) {
    if (event) save = reduceProgress(save, event);
    assert.equal(persistSave(save, storage), true);
    const loaded = loadSave(storage);
    assert.deepEqual(loaded, save);
    assert.notEqual(loaded.inventory, save.inventory);
  }
  assert.ok(values.has(SAVE_KEY));
});

test('corrupt, incompatible and inconsistent saves fall back to a fresh adventure', () => {
  const initial = createNewSave();
  const invalid: unknown[] = [
    null, [], {}, { ...initial, version: 2 }, { ...initial, scene: '__proto__' },
    { ...initial, stage: 'constructor' }, { ...initial, outfit: 'gold' },
    { ...initial, x: -1 }, { ...initial, x: 2201 }, { ...initial, x: null },
    { ...initial, stage: 'complete', inventory: [] },
    { ...initial, stage: 'return-spool', inventory: ['fuse'] },
    { ...initial, stage: 'return-spool', inventory: ['spool', 'spool'] },
    { ...initial, inventory: ['mystery'] }, { ...initial, inventory: 'spool' },
  ];
  for (const data of invalid) assert.deepEqual(loadSave({ getItem: () => JSON.stringify(data) }), initial);
  assert.deepEqual(loadSave({ getItem: () => '{broken' }), initial);
  assert.deepEqual(loadSave({ getItem: () => null }), initial);
});

test('unavailable or full browser storage never interrupts play', () => {
  assert.deepEqual(loadSave({ getItem: () => { throw new Error('access denied'); } }), createNewSave());
  assert.equal(persistSave(createNewSave(), { setItem: () => { throw new Error('quota exceeded'); } }), false);
  assert.doesNotThrow(() => loadSave());
  assert.doesNotThrow(() => persistSave(createNewSave()));
});

test('saving reports unavailable browser storage instead of claiming success', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: undefined });
    assert.equal(persistSave(createNewSave()), false);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('blocked'); } });
    assert.equal(persistSave(createNewSave()), false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('dialogue exposes only the next quest action and June is never a prerequisite', () => {
  let save = createNewSave();
  assert.equal(getDialogue(save, 'spool').action?.event, 'collect');
  assert.equal(getDialogue(save, 'dev').action, undefined);
  assert.equal(getDialogue(save, 'radio').action, undefined);
  save = reduceProgress(save, 'collect');
  assert.equal(getDialogue(save, 'dev').action?.event, 'trade');
  assert.equal(getDialogue(save, 'spool').action, undefined);
  save = reduceProgress(save, 'trade');
  assert.equal(getDialogue(save, 'radio').action?.event, 'repair');
  assert.equal(getDialogue(save, 'dev').action, undefined);
  save = reduceProgress(save, 'repair');
  assert.equal(getDialogue(save, 'radio').action, undefined);
  assert.match(getObjective(save), /postcard/i);
  assert.ok(getDialogue(save, 'june').text.length > 0);
});
