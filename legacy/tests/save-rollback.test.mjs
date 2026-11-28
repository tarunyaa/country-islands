import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LAST_SCENE_KEY, PREFERENCES_KEY, NEW_CHARACTER_KEY,
  snapshotSave, validateSave, restoreSave,
} from '../src/runtime/saves.js';

// Real AMF0 LSO containing a string; the payload size exercises storage capacity.
function lso(name, text) {
  const utf = value => {
    const bytes = Buffer.from(value);
    const size = Buffer.alloc(2); size.writeUInt16BE(bytes.length);
    return Buffer.concat([size, bytes]);
  };
  const body = Buffer.concat([
    Buffer.from('TCSO'), Buffer.from([0, 4, 0, 0, 0, 0]), utf(name), Buffer.alloc(4),
    utf('value'), Buffer.from([2]), utf(text), Buffer.from([0]),
  ]);
  const header = Buffer.alloc(6); header.writeUInt16BE(0xbf); header.writeUInt32BE(body.length, 2);
  return Buffer.concat([header, body]).toString('base64');
}

class QuotaStorage {
  data = new Map();
  limit = Infinity;
  rejectedWrites = 0;
  acceptedWrites = [];
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(String(key)) ?? null; }
  removeItem(key) { this.data.delete(String(key)); }
  setItem(key, value) {
    key = String(key); value = String(value);
    const next = new Map(this.data); next.set(key, value);
    const size = [...next].reduce((sum, [name, bytes]) => sum + name.length + bytes.length, 0);
    if (size > this.limit) {
      this.rejectedWrites++;
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    }
    this.data = next;
    this.acceptedWrites.push([key, value]);
  }
}

test('quota failure after a partial import restores the old profile and metadata, then permits retry', () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const storage = new QuotaStorage();
  Object.defineProperty(globalThis, 'window', {
    configurable: true, writable: true,
    value: { localStorage: storage, location: { hostname: 'game.example' } },
  });
  try {
    const oldChar = lso('Char', 'previous character');
    storage.setItem('game.example//Char', oldChar);
    storage.setItem('game.example//Backup', lso('Backup', 'previous backup'));
    storage.setItem(LAST_SCENE_KEY, JSON.stringify({ island: 'Early', scene: 'City2' }));
    storage.setItem(PREFERENCES_KEY, JSON.stringify({ adsEnabled: true, charLazyLoad: false }));
    storage.setItem(NEW_CHARACTER_KEY, '1');
    storage.setItem('game.example//notes', 'unrelated text');
    storage.setItem('other.example//Char', lso('Char', 'another host'));
    const previous = new Map(storage.data);
    const incomingChar = lso('Char', 'new character '.repeat(60));
    const incoming = {
      ...snapshotSave('archive'),
      sharedObjects: { Char: incomingChar, NewQuest: lso('NewQuest', 'quest '.repeat(400)) },
      lastScene: { island: 'Early', scene: 'Pit' },
      preferences: { adsEnabled: false, charLazyLoad: true },
      newCharacterPending: false,
    };
    validateSave(incoming, 'archive', scene => scene.island === 'Early');
    storage.limit = 2200;
    storage.acceptedWrites = [];
    assert.throws(() => restoreSave(incoming), error => {
      assert.match(error.message, /previous progress was restored/);
      assert.equal(error.cause.name, 'QuotaExceededError');
      return true;
    });
    assert.ok(storage.acceptedWrites.some(([key, bytes]) => key === 'game.example//Char' && bytes === incomingChar), 'the import made a real partial write before reaching capacity');
    assert.equal(storage.rejectedWrites, 1);
    assert.deepEqual(storage.data, previous);

    storage.limit = 10000;
    restoreSave(incoming);
    assert.equal(storage.getItem('game.example//Char'), incomingChar);
    assert.equal(storage.getItem('game.example//Backup'), null);
    assert.equal(storage.getItem(NEW_CHARACTER_KEY), null);
    assert.deepEqual(JSON.parse(storage.getItem(LAST_SCENE_KEY)), incoming.lastScene);
    assert.equal(storage.getItem('game.example//notes'), 'unrelated text');
    assert.equal(storage.getItem('other.example//Char'), previous.get('other.example//Char'));
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  }
});
