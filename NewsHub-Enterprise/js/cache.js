/**
 * cache.js — IndexedDB wrapper (cache layer + saved articles)
 * ----------------------------------------------------------
 * Promise-based wrapper over IndexedDB. Two stores:
 *   - article-cache : keyed query results with a timestamp (TTL invalidation)
 *   - saved-articles : the user's Read Later list (survives across sessions)
 *
 * Gracefully degrades: if IndexedDB is unavailable, every method resolves to a
 * safe empty value so the rest of the app keeps working.
 */
import { CONFIG } from './config.js';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(CONFIG.STORE_CACHE)) {
        db.createObjectStore(CONFIG.STORE_CACHE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(CONFIG.STORE_SAVED)) {
        db.createObjectStore(CONFIG.STORE_SAVED, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const os = t.objectStore(store);
        const result = fn(os);
        t.oncomplete = () => resolve(result?._value ?? result);
        t.onerror = () => reject(t.error);
      })
  );
}

const wrap = (req) => {
  const box = { _value: undefined };
  req.onsuccess = () => { box._value = req.result; };
  return box;
};

// ── Cache store (TTL) ────────────────────────────────────────────────────────
export const cache = {
  async get(key) {
    try {
      const rec = await tx(CONFIG.STORE_CACHE, 'readonly', (os) => wrap(os.get(key)));
      if (!rec) return null;
      if (Date.now() - rec.timestamp > CONFIG.CACHE_TTL_MS) {
        this.delete(key); // stale -> evict
        return { data: rec.data, stale: true };
      }
      return { data: rec.data, stale: false };
    } catch { return null; }
  },
  async set(key, data) {
    try {
      await tx(CONFIG.STORE_CACHE, 'readwrite', (os) =>
        os.put({ key, data, timestamp: Date.now() }));
    } catch { /* ignore */ }
  },
  async delete(key) {
    try { await tx(CONFIG.STORE_CACHE, 'readwrite', (os) => os.delete(key)); }
    catch { /* ignore */ }
  },
  async clear() {
    try { await tx(CONFIG.STORE_CACHE, 'readwrite', (os) => os.clear()); }
    catch { /* ignore */ }
  },
};

// ── Saved-articles store ─────────────────────────────────────────────────────
export const savedStore = {
  async all() {
    try {
      const out = await tx(CONFIG.STORE_SAVED, 'readonly', (os) => wrap(os.getAll()));
      return (out || []).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    } catch { return []; }
  },
  async add(article) {
    try {
      await tx(CONFIG.STORE_SAVED, 'readwrite', (os) =>
        os.put({ ...article, savedAt: Date.now() }));
      return true;
    } catch { return false; }
  },
  async remove(id) {
    try { await tx(CONFIG.STORE_SAVED, 'readwrite', (os) => os.delete(id)); return true; }
    catch { return false; }
  },
  async has(id) {
    try { return !!(await tx(CONFIG.STORE_SAVED, 'readonly', (os) => wrap(os.get(id)))); }
    catch { return false; }
  },
  async clear() {
    try { await tx(CONFIG.STORE_SAVED, 'readwrite', (os) => os.clear()); }
    catch { /* ignore */ }
  },
};
