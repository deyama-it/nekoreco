import { initialState, STORAGE_KEY, validatePersistedState, type PersistedState } from './persistedState';

const STORE = 'app';
const STATE = 'state';
const PHOTOS = 'catPhotos';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nekoreco', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => () => T,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      transaction.onabort = () => reject(transaction.error);
      try {
        const result = run(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(result());
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  } finally {
    database.close();
  }
}

export async function readAppState(): Promise<PersistedState> {
  const { state, photos } = await transact('readonly', (store) => {
    const state = store.get(STATE);
    const photos = store.get(PHOTOS);
    return () => ({ state: state.result as unknown, photos: photos.result as unknown });
  });
  if (state === undefined) {
    const legacy = window.localStorage.getItem(STORAGE_KEY);
    return legacy === null ? initialState : validatePersistedState(JSON.parse(legacy));
  }
  if (state === null) return initialState;

  const loaded = validatePersistedState(state);
  if (photos == null || typeof photos !== 'object' || Array.isArray(photos)) {
    throw new Error('Invalid stored cat photos');
  }
  const photosByCat = photos as Record<string, unknown>;
  return {
    ...loaded,
    cats: loaded.cats.map((cat) => {
      const photo = Object.hasOwn(photosByCat, cat.id) ? photosByCat[cat.id] : undefined;
      return typeof photo === 'string' ? { ...cat, photoUrl: photo } : cat;
    }),
  };
}

export async function writeAppState(state: PersistedState): Promise<void> {
  const photos: [string, string][] = [];
  const cats = state.cats.map((cat) => {
    if (!cat.photoUrl?.startsWith('data:')) return cat;
    photos.push([cat.id, cat.photoUrl]);
    return { ...cat, photoUrl: null };
  });
  await transact('readwrite', (store) => {
    store.put({ ...state, cats }, STATE);
    store.put(Object.fromEntries(photos), PHOTOS);
    return () => undefined;
  });
}

export async function clearAppState(): Promise<void> {
  window.localStorage.removeItem(STORAGE_KEY);
  await transact('readwrite', (store) => {
    store.put(null, STATE);
    store.delete(PHOTOS);
    return () => undefined;
  });
}
