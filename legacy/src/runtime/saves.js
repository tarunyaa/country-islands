/**
 * Ruffle 0.8 stores SharedObject bytes as base64 in localStorage. For the
 * preserved game's getLocal(name, "/"), its key is `${hostname}//${name}`.
 * Sources: ruffle v0.8.0 web/src/storage.rs, core/src/shared_object.rs;
 * archive flashpoint/customSource/src/PopUtils.as.
 * Keep those bytes intact: this adapter does not reinterpret the game's saves.
 */
export const LAST_SCENE_KEY = 'poptropica-classic:last-scene:v1';
export const PREFERENCES_KEY = 'poptropica-classic:preferences:v1';
export const NEW_CHARACTER_KEY = 'poptropica-classic:new-character-pending:v1';
const FORMAT = 'poptropica-classic-ruffle-save';
const MAX_ENTRY_LENGTH = 16 * 1024 * 1024;
const NAME = /^[A-Za-z0-9_.-]{1,160}$/;
const METADATA_KEYS = [LAST_SCENE_KEY, PREFERENCES_KEY, NEW_CHARACTER_KEY];

function browserStorage() {
  try {
    const storage = window.localStorage;
    const probe = 'poptropica-classic:storage-probe';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    throw new Error('Browser storage is unavailable. Allow storage for this site to keep game progress.');
  }
}

function prefix() { return `${window.location.hostname}//`; }

function validLso(value) {
  if (typeof value !== 'string' || value.length > MAX_ENTRY_LENGTH || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) return false;
  try {
    const header = atob(value.slice(0, 48));
    return header.charCodeAt(0) === 0 && header.charCodeAt(1) === 0xbf && header.slice(6, 10) === 'TCSO';
  } catch { return false; }
}

export function readLastScene() {
  try { return JSON.parse(window.localStorage.getItem(LAST_SCENE_KEY) || 'null'); }
  catch { return null; }
}

export function writeLastScene(scene) {
  browserStorage().setItem(LAST_SCENE_KEY, JSON.stringify(scene));
}

export function readPreferences() {
  try {
    const value = JSON.parse(window.localStorage.getItem(PREFERENCES_KEY) || '{}');
    return { adsEnabled: value.adsEnabled === true, charLazyLoad: value.charLazyLoad === true };
  } catch { return { adsEnabled: false, charLazyLoad: false }; }
}

export function writePreferences(preferences) {
  browserStorage().setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

// Equivalent to the preserved wrapper's ready cookie. The original game posts
// to base.php, replacing the document before createUser.swf can finalize Char.
export function readNewCharacterPending() {
  return browserStorage().getItem(NEW_CHARACTER_KEY) === '1';
}

export function writeNewCharacterPending(pending) {
  const storage = browserStorage();
  if (pending) storage.setItem(NEW_CHARACTER_KEY, '1');
  else storage.removeItem(NEW_CHARACTER_KEY);
}

export function hasCharacterSave() {
  const value = browserStorage().getItem(`${prefix()}Char`);
  return validLso(value);
}

export function snapshotSave(archiveSha256) {
  const storage = browserStorage();
  const sharedObjects = {};
  const scope = prefix();
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(scope)) continue;
    const name = key.slice(scope.length);
    const value = storage.getItem(key);
    if (NAME.test(name) && validLso(value)) sharedObjects[name] = value;
  }
  return {
    format: FORMAT,
    version: 1,
    ruffleVersion: '0.8.0',
    sourceArchiveSha256: archiveSha256 || null,
    exportedAt: new Date().toISOString(),
    sharedObjects,
    lastScene: readLastScene(),
    preferences: readPreferences(),
    newCharacterPending: readNewCharacterPending(),
  };
}

export function validateSave(value, archiveSha256, validScene) {
  if (!value || value.format !== FORMAT || value.version !== 1) throw new Error('This is not a compatible Classic browser save.');
  if (archiveSha256 && value.sourceArchiveSha256 !== archiveSha256) throw new Error('This save belongs to a different game archive.');
  if (!value.sharedObjects || Array.isArray(value.sharedObjects) || typeof value.sharedObjects !== 'object') throw new Error('The save has no SharedObjects.');
  const entries = Object.entries(value.sharedObjects);
  if (entries.length > 200 || !entries.some(([name]) => name === 'Char')) throw new Error('The save does not contain a character.');
  let total = 0;
  for (const [name, data] of entries) {
    if (!NAME.test(name) || !validLso(data)) throw new Error(`Invalid SharedObject: ${name}`);
    total += data.length;
  }
  if (total > 40 * 1024 * 1024) throw new Error('This save is too large.');
  if (value.lastScene && !validScene(value.lastScene)) throw new Error('The saved room is not installed in this game library.');
  return value;
}

function scopedSaveKeys(storage) {
  const scope = prefix();
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(scope) && NAME.test(key.slice(scope.length)) && validLso(storage.getItem(key))) keys.push(key);
  }
  return keys;
}

export function removeSave() {
  const storage = browserStorage();
  for (const key of [...scopedSaveKeys(storage), ...METADATA_KEYS]) storage.removeItem(key);
}

export function restoreSave(value) {
  const storage = browserStorage();
  const incoming = Object.entries(value.sharedObjects).map(([name, bytes]) => [`${prefix()}${name}`, bytes]);
  const touched = new Set([...scopedSaveKeys(storage), ...incoming.map(([key]) => key), ...METADATA_KEYS]);
  const previous = [...touched].map(key => [key, storage.getItem(key)]).filter(([, bytes]) => bytes !== null);
  try {
    for (const key of touched) storage.removeItem(key);
    for (const [key, bytes] of incoming) storage.setItem(key, bytes);
    if (value.lastScene) storage.setItem(LAST_SCENE_KEY, JSON.stringify(value.lastScene));
    storage.setItem(PREFERENCES_KEY, JSON.stringify({
      adsEnabled: value.preferences?.adsEnabled === true,
      charLazyLoad: value.preferences?.charLazyLoad === true,
    }));
    if (value.newCharacterPending === true) storage.setItem(NEW_CHARACTER_KEY, '1');
  } catch (error) {
    try {
      // Remove partial import data first so the previous profile has its space back.
      for (const key of touched) storage.removeItem(key);
      for (const [key, bytes] of previous) storage.setItem(key, bytes);
    } catch (rollbackError) {
      throw new Error('The backup could not be imported and browser storage prevented restoring all previous progress.', { cause: new AggregateError([error, rollbackError]) });
    }
    throw new Error('The backup could not be imported. Your previous progress was restored.', { cause: error });
  }
}
