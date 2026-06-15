/**
 * config.js — Global configuration & constants
 * ---------------------------------------------
 * Single source of truth for environment values.
 *
 * In PRODUCTION the app calls a same-origin serverless proxy (/api/news) so the
 * GNews key stays on the server (Netlify env var) and there is no CORS issue.
 * On LOCALHOST it calls GNews directly using the key below (GNews free tier
 * allows browser requests from localhost). If the key is left as the
 * placeholder AND you are on localhost, the bundled sample data is used.
 */

export const CONFIG = {
  // ── GNews API ─────────────────────────────────────────────────────────────
  // Used only for LOCAL development. In production the proxy uses the
  // GNEWS_API_KEY environment variable set in Netlify instead.
  GNEWS_API_KEY: 'YOUR_GNEWS_API_KEY',
  GNEWS_BASE_URL: 'https://gnews.io/api/v4',

  // Same-origin proxy endpoint (see netlify.toml + netlify/functions/news.mjs).
  PROXY_BASE_URL: '/api/news',

  // ── App behaviour ─────────────────────────────────────────────────────────
  PAGE_SIZE: 9,                  // articles per page / per infinite-scroll batch
  SEARCH_DEBOUNCE_MS: 300,       // wait after typing before searching
  SCROLL_THROTTLE_MS: 200,       // infinite-scroll handler throttle
  CACHE_TTL_MS: 60 * 60 * 1000,  // 1 hour cache invalidation
  MAX_RETRIES: 3,                // network retry attempts
  RETRY_BASE_DELAY_MS: 500,      // exponential backoff base

  // ── IndexedDB ─────────────────────────────────────────────────────────────
  DB_NAME: 'newshub-db',
  DB_VERSION: 1,
  STORE_CACHE: 'article-cache',
  STORE_SAVED: 'saved-articles',

  // ── LocalStorage keys ─────────────────────────────────────────────────────
  LS_PREFS: 'newshub:prefs',
  LS_VIEWS: 'newshub:views',
  LS_LAST_STATE: 'newshub:last-state',

  // ── Content ───────────────────────────────────────────────────────────────
  CATEGORIES: [
    'general', 'world', 'nation', 'business',
    'technology', 'entertainment', 'sports', 'science', 'health',
  ],
  WORDS_PER_MINUTE: 200,
};

// True when running locally (plain file server / localhost).
export const IS_LOCALHOST = ['localhost', '127.0.0.1', '[::1]', ''].includes(
  typeof location !== 'undefined' ? location.hostname : ''
);

// Demo mode only applies on localhost without a real key (production uses proxy).
export const IS_DEMO_MODE =
  IS_LOCALHOST &&
  (!CONFIG.GNEWS_API_KEY || CONFIG.GNEWS_API_KEY === 'YOUR_GNEWS_API_KEY');
