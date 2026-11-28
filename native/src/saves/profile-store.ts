import { validateProfile, type AdventureDefinition, type GuestProfile } from './adventure-state.ts';

const DATABASE_NAME = 'poptropica-native-guests';
const DATABASE_VERSION = 1;

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

export class ProfileStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) { super(message, options); this.name = 'ProfileStorageError'; }
}

export interface ProfileSaveOptions {
  /** Last loaded/committed revision, or null when creating a new profile. */
  expectedRevision: number | null;
}

/** Pure write guard; the adapter runs it inside its atomic read/write transaction. */
export function validateProfileWrite(profile: GuestProfile, existing: unknown, adventure?: AdventureDefinition, options?: ProfileSaveOptions): GuestProfile {
  const value = validateProfile(profile, adventure);
  if (options && options.expectedRevision !== null && (!Number.isSafeInteger(options.expectedRevision) || options.expectedRevision < 0)) {
    throw new ProfileStorageError('The expected save revision is invalid. Existing progress was preserved.');
  }
  const old = existing === undefined ? undefined : validateProfile(existing, adventure);
  if (options && (old ? old.revision !== options.expectedRevision : options.expectedRevision !== null)) {
    throw new ProfileStorageError('The guest save changed in another tab or session. Reload before saving; existing progress was preserved.');
  }
  if (old && (old.id !== value.id || old.revision > value.revision || (old.revision === value.revision && canonical(old) !== canonical(value)))) {
    throw new ProfileStorageError('A newer or conflicting guest save already exists. Reload before saving; existing progress was preserved.');
  }
  return value;
}

export interface GuestProfileStore {
  /** No active guest returns null. Corrupt/unsupported data throws and is kept. */
  load(adventure?: AdventureDefinition): Promise<GuestProfile | null>;
  /** Resolves only once the IndexedDB transaction commits. */
  save(profile: GuestProfile, adventure?: AdventureDefinition, options?: ProfileSaveOptions): Promise<GuestProfile>;
  close(): Promise<void>;
}

/** IndexedDB v1, local guests only. Creation/reset is an explicit caller action. */
export function createProfileStore(options: { indexedDB?: IDBFactory; databaseName?: string } = {}): GuestProfileStore {
  let connection: Promise<IDBDatabase> | undefined;
  let closed = false;
  function open(): Promise<IDBDatabase> {
    if (closed) return Promise.reject(new ProfileStorageError('The guest save store is closed.'));
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      let settled = false;
      const failOpen = (error: ProfileStorageError) => { settled = true; reject(error); };
      let factory: IDBFactory | undefined;
      try { factory = options.indexedDB ?? globalThis.indexedDB; }
      catch (cause) { failOpen(new ProfileStorageError('Browser storage is unavailable. Your progress has not been saved.', { cause })); return; }
      if (!factory) { failOpen(new ProfileStorageError('Browser storage is unavailable. Your progress has not been saved.')); return; }
      let request: IDBOpenDBRequest;
      try { request = factory.open(options.databaseName ?? DATABASE_NAME, DATABASE_VERSION); }
      catch (cause) { failOpen(new ProfileStorageError('Browser storage could not open the guest save. Existing data has not been removed.', { cause })); return; }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('profiles')) db.createObjectStore('profiles', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('metadata')) db.createObjectStore('metadata');
      };
      request.onblocked = () => failOpen(new ProfileStorageError('Another tab is blocking the guest save upgrade. Close that tab and retry. Existing data has not been removed.'));
      request.onerror = () => failOpen(new ProfileStorageError('Browser storage could not open the guest save. Existing data has not been removed.', { cause: request.error }));
      request.onsuccess = () => {
        const db = request.result;
        if (settled || closed) { db.close(); failOpen(new ProfileStorageError('The guest save store is closed.')); return; }
        settled = true;
        db.onversionchange = () => { db.close(); connection = undefined; };
        resolve(db);
      };
    });
    // A failed open can be retried; rejecting never resets a database.
    const pending = connection;
    void pending.catch(() => { if (connection === pending) connection = undefined; });
    return pending;
  }

  return {
    async load(adventure) {
      const db = await open();
      const data = await new Promise<unknown>((resolve, reject) => {
        let value: unknown;
        let failure: Error | undefined;
        let transaction: IDBTransaction;
        try { transaction = db.transaction(['profiles', 'metadata'], 'readonly'); }
        catch (cause) { reject(new ProfileStorageError('The guest save could not be read. Existing data has not been removed.', { cause })); return; }
        transaction.oncomplete = () => failure ? reject(failure) : resolve(value);
        transaction.onabort = () => reject(new ProfileStorageError('The guest save read was interrupted. Existing data has not been removed.', { cause: transaction.error }));
        const active = transaction.objectStore('metadata').get('activeProfile');
        active.onsuccess = () => {
          if (active.result === undefined) return;
          if (typeof active.result !== 'string') { failure = new ProfileStorageError('The saved guest reference is invalid. Existing data has not been removed.'); return; }
          const profile = transaction.objectStore('profiles').get(active.result);
          profile.onsuccess = () => {
            if (profile.result === undefined) failure = new ProfileStorageError('The saved guest reference has no profile. Existing data has not been removed.');
            else value = profile.result;
          };
        };
      });
      return data === undefined ? null : validateProfile(data, adventure);
    },
    async save(profile, adventure, options) {
      // Validation and detachment happen before opening a write transaction.
      const value = validateProfile(profile, adventure);
      const expected = options ? { expectedRevision: options.expectedRevision } : undefined;
      const db = await open();
      await new Promise<void>((resolve, reject) => {
        let transaction: IDBTransaction;
        let failure: Error | undefined;
        try {
          transaction = db.transaction(['profiles', 'metadata'], 'readwrite');
          transaction.oncomplete = () => resolve();
          transaction.onabort = () => reject(failure ?? new ProfileStorageError('Browser storage could not commit your progress. Your progress has not been saved.', { cause: transaction.error }));
          const store = transaction.objectStore('profiles');
          const previous = store.get(value.id);
          previous.onsuccess = () => {
            try {
              const checked = validateProfileWrite(value, previous.result, adventure, expected);
              store.put(checked);
              transaction.objectStore('metadata').put(value.id, 'activeProfile');
            } catch (cause) {
              failure = cause instanceof Error ? cause : new ProfileStorageError('The guest save could not be written.', { cause });
              transaction.abort();
            }
          };
        } catch (cause) {
          // If either put failed synchronously, abort so neither write commits.
          try { transaction!.abort(); } catch { /* Already inactive or never created. */ }
          reject(new ProfileStorageError('Browser storage could not write your progress. Your progress has not been saved.', { cause }));
        }
      });
      return value;
    },
    async close() {
      closed = true;
      const pending = connection;
      connection = undefined;
      if (pending) { try { (await pending).close(); } catch { /* There is no open connection to close. */ } }
    },
  };
}

export async function getProfile(store: GuestProfileStore, adventure?: AdventureDefinition) { return store.load(adventure); }
