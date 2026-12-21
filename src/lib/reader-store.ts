import { emptyLibrary, type Library, type Preferences } from './reader-library.ts';

const STORE = 'library';
const TYPE_KEY = 'atn.reader.type.v1';
const FILTER_KEY = 'atn.reader.filter.v1';

export function readPreferences(): Preferences {
  return {
    type: JSON.parse(localStorage.getItem(TYPE_KEY) ?? 'null'),
    filter: JSON.parse(localStorage.getItem(FILTER_KEY) ?? 'null'),
  };
}

function writePreference(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
}

export function openReaderStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('atn.reader.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other tabs and retry.'));
  });
}

// Read and modify a bounded snapshot in one transaction so concurrent tabs
// cannot restore removed bookmarks or resume tracking after an opt-out.
export function updateLibrary(db: IDBDatabase, change?: (library: Library) => void | false, preferences?: Preferences) {
  return new Promise<Library>((resolve, reject) => {
    const transaction = db.transaction(STORE, change ? 'readwrite' : 'readonly');
    const store = transaction.objectStore(STORE);
    const request = store.get('current');
    let library: Library;
    let rollback: (() => void) | undefined;
    transaction.oncomplete = () => resolve(library);
    transaction.onabort = () => {
      try {
        rollback?.();
      } finally {
        reject(transaction.error ?? new Error('Library change failed.'));
      }
    };
    request.onsuccess = () => {
      library = request.result ?? emptyLibrary();
      if (!change) return;
      try {
        if (change(library) === false) return;
        store.put(library, 'current');
        if (preferences) {
          // localStorage cannot participate in IndexedDB transactions.
          const type = localStorage.getItem(TYPE_KEY);
          const filter = localStorage.getItem(FILTER_KEY);
          rollback = () => {
            writePreference(TYPE_KEY, type);
            writePreference(FILTER_KEY, filter);
          };
          writePreference(TYPE_KEY, preferences.type && JSON.stringify(preferences.type));
          writePreference(FILTER_KEY, preferences.filter && JSON.stringify(preferences.filter));
        }
      } catch {
        transaction.abort();
      }
    };
  });
}
