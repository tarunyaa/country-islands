import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  LAST_SCENE_KEY, PREFERENCES_KEY,
  hasCharacterSave, snapshotSave, validateSave, restoreSave, removeSave,
  readLastScene, writeLastScene, readPreferences, writePreferences,
} from '../src/runtime/saves.js';

const ARCHIVE = '9d17bce55743ccef694f6ebb92ade30bfae17073ef1b6c12463e5e66186cc1cd';
const SCENE = { island: 'Early', scene: 'City2', startupPath: 'gameplay' };
const installedScene = value => value?.island === 'Early' && ['City2', 'Pit'].includes(value.scene);

// A complete AMF0 Local Shared Object, not just bytes that spoof the guard's magic.
// Container layout follows ruffle-rs/rust-flash-lso flash-lso/src/{read,write}.rs;
// AMF0 body entries are UTF-8 name, typed value, then a zero separator.
// This deliberately tiny profile tests byte preservation, not the game's Char schema.
function lso(name, values) {
  const utf = value => {
    const bytes = Buffer.from(value, 'utf8');
    const length = Buffer.alloc(2); length.writeUInt16BE(bytes.length);
    return Buffer.concat([length, bytes]);
  };
  const value = input => {
    if (typeof input === 'string') return Buffer.concat([Buffer.from([2]), utf(input)]);
    if (typeof input === 'boolean') return Buffer.from([1, Number(input)]);
    const bytes = Buffer.alloc(9); bytes[0] = 0; bytes.writeDoubleBE(input, 1); return bytes;
  };
  const header = Buffer.concat([
    Buffer.from('TCSO', 'ascii'), Buffer.from([0, 4, 0, 0, 0, 0]), utf(name),
    Buffer.from([0, 0, 0, 0]), // Three reserved zero bytes; AMF version 0.
  ]);
  const body = Buffer.concat(Object.entries(values).map(([key, entry]) =>
    Buffer.concat([utf(key), value(entry), Buffer.from([0])])));
  const prefix = Buffer.alloc(6); prefix.writeUInt16BE(0x00bf); prefix.writeUInt32BE(header.length + body.length, 2);
  return Buffer.concat([prefix, header, body]).toString('base64');
}
const CHAR = lso('Char', { island: 'Early', scene: 'City2', x: 897, completed: false });
const COMPLETED_CHAR = lso('Char', { island: 'Early', scene: 'City2', x: 897, completed: true });
const OPTIONS = lso('Options', { sound: false, costume: 'teal' });

class MemoryStorage {
  data = new Map();
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.get(String(key)) ?? null; }
  setItem(key, value) { this.data.set(String(key), String(value)); }
  removeItem(key) { this.data.delete(String(key)); }
}
let storage;
let originalWindow;
beforeEach(() => {
  originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  storage = new MemoryStorage();
  Object.defineProperty(globalThis, 'window', {
    configurable: true, writable: true,
    value: { localStorage: storage, location: { hostname: 'source.example' } },
  });
});
afterEach(() => {
  if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
  else delete globalThis.window;
});
const contents = () => [...storage.data.entries()];
function backup() {
  storage.setItem('source.example//Char', CHAR);
  storage.setItem('source.example//Options', OPTIONS);
  writeLastScene(SCENE);
  writePreferences({ adsEnabled: false, charLazyLoad: true });
  return snapshotSave(ARCHIVE);
}

test('snapshot exports only valid current-host SharedObjects without changing their bytes or storage', () => {
  const expected = backup();
  storage.setItem('foreign.example//Char', COMPLETED_CHAR);
  storage.setItem('source.example.evil//Char', COMPLETED_CHAR);
  storage.setItem('source.example//nested/Char', CHAR);
  storage.setItem('source.example//corrupt', 'not base64');
  storage.setItem('source.example//notes', 'This is not game progress.');
  storage.setItem('unrelated-setting', 'keep');
  const before = contents();
  const result = snapshotSave(ARCHIVE);
  assert.deepEqual(result.sharedObjects, { Char: CHAR, Options: OPTIONS });
  assert.deepEqual(result.lastScene, SCENE);
  assert.deepEqual(result.preferences, { adsEnabled: false, charLazyLoad: true });
  assert.equal(result.sourceArchiveSha256, ARCHIVE);
  assert.equal(result.ruffleVersion, '0.8.0');
  assert.equal(result.format, expected.format);
  assert.ok(Number.isFinite(Date.parse(result.exportedAt)));
  assert.deepEqual(contents(), before);
});

test('character detection requires a valid Char under this hostname, not just remembered room metadata', () => {
  writeLastScene(SCENE);
  storage.setItem('foreign.example//Char', CHAR);
  storage.setItem('source.example//Options', OPTIONS);
  assert.equal(hasCharacterSave(), false);
  storage.setItem('source.example//Char', CHAR);
  assert.equal(hasCharacterSave(), true);
  storage.setItem('source.example//Char', Buffer.from('not a TCSO file').toString('base64'));
  assert.equal(hasCharacterSave(), false);
});

test('a JSON backup round-trip preserves opaque bytes and rekeys imports to the destination hostname', () => {
  const exported = JSON.parse(JSON.stringify(backup()));
  const target = new MemoryStorage();
  window.localStorage = target;
  window.location.hostname = 'destination.example';
  target.setItem('destination.example//Char', COMPLETED_CHAR);
  target.setItem('destination.example//OldQuest', lso('OldQuest', { stale: true }));
  target.setItem('another.example//Char', COMPLETED_CHAR);
  target.setItem('destination.example//notes', 'keep unrelated data');
  target.setItem('analytics-preference', 'keep');
  const checked = validateSave(exported, ARCHIVE, installedScene);
  restoreSave(checked);
  assert.equal(target.getItem('destination.example//Char'), CHAR);
  assert.equal(target.getItem('destination.example//Options'), OPTIONS);
  assert.equal(target.getItem('destination.example//OldQuest'), null);
  assert.equal(target.getItem('source.example//Char'), null);
  assert.equal(target.getItem('another.example//Char'), COMPLETED_CHAR);
  assert.equal(target.getItem('destination.example//notes'), 'keep unrelated data');
  assert.equal(target.getItem('analytics-preference'), 'keep');
  assert.deepEqual(readLastScene(), SCENE);
  assert.deepEqual(readPreferences(), { adsEnabled: false, charLazyLoad: true });
  assert.deepEqual(snapshotSave(ARCHIVE).sharedObjects, exported.sharedObjects);
});

test('reset removes only recognized current-host game saves plus adapter metadata', () => {
  backup();
  storage.setItem('foreign.example//Char', COMPLETED_CHAR);
  storage.setItem('source.example//not-a-save', 'keep');
  storage.setItem('source.example//unsafe/name', CHAR);
  storage.setItem('app-preference', 'keep');
  removeSave();
  assert.equal(storage.getItem('source.example//Char'), null);
  assert.equal(storage.getItem('source.example//Options'), null);
  assert.equal(storage.getItem(LAST_SCENE_KEY), null);
  assert.equal(storage.getItem(PREFERENCES_KEY), null);
  assert.equal(storage.getItem('foreign.example//Char'), COMPLETED_CHAR);
  assert.equal(storage.getItem('source.example//not-a-save'), 'keep');
  assert.equal(storage.getItem('source.example//unsafe/name'), CHAR);
  assert.equal(storage.getItem('app-preference'), 'keep');
});

test('validation rejects a different archive, unsupported format/version, missing character, and uninstalled room without touching live saves', () => {
  const good = backup();
  const before = contents();
  assert.equal(validateSave(good, ARCHIVE, installedScene), good);
  for (const [value, message] of [
    [{ ...good, sourceArchiveSha256: 'a'.repeat(64) }, /different game archive/],
    [{ ...good, format: 'some-other-format' }, /not a compatible/],
    [{ ...good, version: 2 }, /not a compatible/],
    [{ ...good, sharedObjects: { Options: OPTIONS } }, /does not contain a character/],
    [{ ...good, sharedObjects: [] }, /no SharedObjects/],
    [{ ...good, lastScene: { island: 'Unknown', scene: 'Unknown' } }, /not installed/],
  ]) assert.throws(() => validateSave(value, ARCHIVE, installedScene), message);
  assert.deepEqual(contents(), before);
});

test('invalid base64, truncated headers, wrong TCSO/magic, and unsafe object names cannot enter a validated import', () => {
  const good = backup();
  const wrongSignature = Buffer.from(CHAR, 'base64'); wrongSignature.write('BAD!', 6, 'ascii');
  const wrongMagic = Buffer.from(CHAR, 'base64'); wrongMagic[0] = 1;
  const invalid = [
    '!', 'A', CHAR.slice(0, 6) + '!' + CHAR.slice(7),
    CHAR.slice(0, 12) + '\n' + CHAR.slice(12),
    Buffer.from([0x00, 0xbf]).toString('base64'),
    Buffer.from('ordinary text, valid base64').toString('base64'),
    wrongSignature.toString('base64'), wrongMagic.toString('base64'),
  ];
  for (const bytes of invalid) {
    assert.throws(() => validateSave({ ...good, sharedObjects: { Char: bytes } }, ARCHIVE, installedScene), /Invalid SharedObject: Char/);
    storage.setItem('source.example//Char', bytes);
    assert.equal(hasCharacterSave(), false);
    assert.equal(Object.hasOwn(snapshotSave(ARCHIVE).sharedObjects, 'Char'), false);
  }
  assert.throws(() => validateSave({ ...good, sharedObjects: { Char: CHAR, '../Other': OPTIONS } }, ARCHIVE, installedScene), /Invalid SharedObject/);
});

test('excessive entry count is rejected before import changes existing progress', () => {
  const good = backup();
  const before = contents();
  const entries = { Char: CHAR };
  for (let i = 0; i < 200; i++) entries[`Save${i}`] = OPTIONS;
  assert.throws(() => validateSave({ ...good, sharedObjects: entries }, ARCHIVE, installedScene), /does not contain a character/);
  assert.deepEqual(contents(), before);
});

test('corrupt optional metadata falls back safely and preferences never treat strings as booleans', () => {
  storage.setItem(LAST_SCENE_KEY, '{broken');
  storage.setItem(PREFERENCES_KEY, '{broken');
  assert.equal(readLastScene(), null);
  assert.deepEqual(readPreferences(), { adsEnabled: false, charLazyLoad: false });
  writePreferences({ adsEnabled: 'true', charLazyLoad: 1 });
  assert.deepEqual(readPreferences(), { adsEnabled: false, charLazyLoad: false });
  writePreferences({ adsEnabled: true, charLazyLoad: true });
  assert.deepEqual(readPreferences(), { adsEnabled: true, charLazyLoad: true });
});

test('unavailable storage raises an actionable error before backup, reset, or restore can remove live progress', () => {
  const good = backup();
  const before = contents();
  storage.setItem = () => { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
  for (const action of [hasCharacterSave, () => snapshotSave(ARCHIVE), removeSave, () => restoreSave(good), () => writeLastScene(SCENE)]) {
    assert.throws(action, /Browser storage is unavailable/);
  }
  assert.deepEqual(contents(), before);
});
