/**
 * storage.js — LocalStorage for lightweight preferences & view counts
 * -------------------------------------------------------------------
 * LocalStorage is synchronous and small — perfect for preferences and the
 * simulated analytics counter. Bulk article data lives in IndexedDB (cache.js).
 */
import { CONFIG } from './config.js';

const DEFAULT_PREFS = {
  theme: 'system',         // 'light' | 'dark' | 'system'
  viewMode: 'grid',        // 'grid' | 'list'
  paginationMode: 'infinite', // 'infinite' | 'pages'
  category: 'general',
  sort: 'newest',          // 'newest' | 'oldest' | 'views'
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
}

export const prefs = {
  getAll() { return { ...DEFAULT_PREFS, ...read(CONFIG.LS_PREFS, {}) }; },
  get(k) { return this.getAll()[k]; },
  set(k, v) {
    const next = { ...this.getAll(), [k]: v };
    write(CONFIG.LS_PREFS, next);
    return next;
  },
};

// Simulated "views" analytics — a map of articleId -> count.
export const views = {
  all() { return read(CONFIG.LS_VIEWS, {}); },
  get(id) { return this.all()[id] || 0; },
  increment(id) {
    const map = this.all();
    map[id] = (map[id] || 0) + 1;
    write(CONFIG.LS_VIEWS, map);
    return map[id];
  },
  total() {
    return Object.values(this.all()).reduce((a, b) => a + b, 0);
  },
};

// Persist last UI state (filters, scroll) so a refresh restores the session.
export const lastState = {
  get() { return read(CONFIG.LS_LAST_STATE, null); },
  set(state) { write(CONFIG.LS_LAST_STATE, state); },
};
