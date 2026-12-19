import { initialState, STORAGE_KEY, validatePersistedState, type PersistedState } from './persistedState';

const STORE = 'app';
const STATE = 'state';
const LEGACY_PHOTOS = 'catPhotos';
const PHOTO_PREFIX = 'catPhoto:';
const photoRange = () => IDBKeyRange.bound(PHOTO_PREFIX, 'catPhoto;', false, true);

type StoredPhoto = { catId: string; url: string };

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
      transaction.onabort = () => reject(transaction.error ?? new Error('Storage transaction aborted'));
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
  const { state, legacyPhotos, photos } = await transact('readonly', (store) => {
    const state = store.get(STATE);
    const legacyPhotos = store.get(LEGACY_PHOTOS);
    const photos = store.getAll(photoRange());
    return () => ({
      state: state.result as unknown,
      legacyPhotos: legacyPhotos.result as unknown,
      photos: photos.result as StoredPhoto[],
    });
  });
  if (state === undefined) {
    const legacy = window.localStorage.getItem(STORAGE_KEY);
    return legacy === null ? initialState : validatePersistedState(JSON.parse(legacy));
  }
  if (state === null) return initialState;

  const loaded = validatePersistedState(state);
  if (legacyPhotos !== undefined && (
    legacyPhotos === null || typeof legacyPhotos !== 'object' || Array.isArray(legacyPhotos)
  )) {
    throw new Error('Invalid stored cat photos');
  }
  const photosByCat = new Map<string, unknown>(Object.entries(legacyPhotos ?? {}));
  for (const photo of photos) {
    if (typeof photo?.catId !== 'string' || typeof photo.url !== 'string') {
      throw new Error('Invalid stored cat photo');
    }
    photosByCat.set(photo.catId, photo.url);
  }
  return {
    ...loaded,
    cats: loaded.cats.map((cat) => {
      const photo = photosByCat.get(cat.id);
      return typeof photo === 'string' ? { ...cat, photoUrl: photo } : cat;
    }),
  };
}

export async function writeAppState(state: PersistedState): Promise<void> {
  const photos = new Map<string, StoredPhoto>();
  const cats = state.cats.map((cat) => {
    if (!cat.photoUrl?.startsWith('data:')) return cat;
    photos.set(`${PHOTO_PREFIX}${cat.id}`, { catId: cat.id, url: cat.photoUrl });
    return { ...cat, photoUrl: null };
  });
  await transact('readwrite', (store) => {
    store.put({ ...state, cats }, STATE);
    store.delete(LEGACY_PHOTOS);
    const request = store.openCursor(photoRange());
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        for (const [key, photo] of photos) store.put(photo, key);
        return;
      }
      const key = cursor.key as string;
      const next = photos.get(key);
      if (!next) cursor.delete();
      else if (cursor.value?.url !== next.url || cursor.value?.catId !== next.catId) cursor.update(next);
      photos.delete(key);
      cursor.continue();
    };
    return () => undefined;
  });
  removeLegacyState();
}

export async function clearAppState(): Promise<void> {
  await transact('readwrite', (store) => {
    store.put(null, STATE);
    store.delete(LEGACY_PHOTOS);
    store.delete(photoRange());
    return () => undefined;
  });
  removeLegacyState();
}

function removeLegacyState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The committed IndexedDB state takes precedence even if localStorage is blocked.
  }
}
