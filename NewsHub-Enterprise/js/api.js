/**
 * api.js — Data layer (GNews + proxy + fallback) with caching, retry & abort
 * --------------------------------------------------------------------------
 * Strategy:
 *   1. Cache-first: return cached data instantly, then refresh in background.
 *   2. Source selection:
 *        - production (deployed)  -> same-origin proxy /api/news (key hidden)
 *        - localhost              -> GNews directly (free tier allows this)
 *        - localhost + no key     -> bundled sample data
 *   3. Resilience: AbortController (cancel stale searches) + exponential backoff.
 */
import { CONFIG, IS_DEMO_MODE, IS_LOCALHOST } from './config.js';
import { cache } from './cache.js';
import { sleep, hashId, readingTime } from './utils.js';
import { SAMPLE_ARTICLES } from '../assets/data/sample-articles.js';

const useProxy = () => !IS_LOCALHOST; // deployed -> talk to our serverless proxy

/** Normalize any source into one Article shape the UI understands. */
function normalize(raw, category) {
  const url = raw.url || '';
  const id = raw.id || hashId(url || raw.title || Math.random().toString());
  const content = raw.content || raw.description || '';
  return {
    id,
    title: raw.title || 'Untitled',
    description: raw.description || '',
    content,
    url,
    image: raw.image || raw.urlToImage || '',
    publishedAt: raw.publishedAt || new Date().toISOString(),
    source: raw.source || { name: 'Unknown', url: '' },
    author: raw.author || raw.source?.name || 'Staff',
    category: raw.category || category || 'general',
    readMins: readingTime(content, CONFIG.WORDS_PER_MINUTE),
  };
}

/** Filter + paginate the bundled dataset to mimic an API for demo mode. */
function fromSample({ category, query, page, pageSize }) {
  let list = SAMPLE_ARTICLES.map((a) => normalize(a, a.category));
  if (category && category !== 'general') {
    list = list.filter((a) => a.category === category);
  }
  if (query) {
    const q = query.toLowerCase();
    list = list.filter(
      (a) => a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)
    );
  }
  const total = list.length;
  const start = (page - 1) * pageSize;
  return { articles: list.slice(start, start + pageSize), total, source: 'sample' };
}

/** Fetch with timeout + exponential backoff. Honours an external AbortSignal. */
async function fetchWithRetry(url, { signal } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= CONFIG.MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, { signal });
      if (res.status === 429) throw new Error('rate-limited'); // back off & retry
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (err.name === 'AbortError') throw err; // caller cancelled; do not retry
      lastErr = err;
      if (attempt < CONFIG.MAX_RETRIES) {
        await sleep(CONFIG.RETRY_BASE_DELAY_MS * 2 ** attempt); // 500, 1000, 2000…
      }
    }
  }
  throw lastErr;
}

function buildURL({ category, query, page, pageSize }, viaProxy) {
  // Production: hit our own /api/news (server adds the key). Dev: hit GNews.
  if (viaProxy) {
    const params = new URLSearchParams({ max: String(pageSize), page: String(page) });
    if (query) params.set('q', query);
    else params.set('category', category || 'general');
    return `${CONFIG.PROXY_BASE_URL}?${params.toString()}`;
  }
  const params = new URLSearchParams({
    apikey: CONFIG.GNEWS_API_KEY,
    lang: 'en',
    max: String(pageSize),
    page: String(page),
  });
  if (query) {
    params.set('q', query);
    return `${CONFIG.GNEWS_BASE_URL}/search?${params.toString()}`;
  }
  params.set('category', category || 'general');
  return `${CONFIG.GNEWS_BASE_URL}/top-headlines?${params.toString()}`;
}

/**
 * getArticles — main entry point.
 * @returns {Promise<{articles, total, source, fromCache, stale}>}
 */
export async function getArticles(opts, { signal, onCacheHit } = {}) {
  const params = {
    category: opts.category || 'general',
    query: (opts.query || '').trim(),
    page: opts.page || 1,
    pageSize: opts.pageSize || CONFIG.PAGE_SIZE,
  };
  const cacheKey = `q:${params.query}|c:${params.category}|p:${params.page}|s:${params.pageSize}`;
  const viaProxy = useProxy();

  // 1) Serve cache immediately if present.
  const cached = await cache.get(cacheKey);
  if (cached && onCacheHit) {
    onCacheHit({ ...cached.data, fromCache: true, stale: cached.stale });
  }

  // 2) Local demo mode (localhost + no key) -> bundled dataset.
  if (IS_DEMO_MODE) {
    const payload = fromSample(params);
    await cache.set(cacheKey, payload);
    return { ...payload, fromCache: false, stale: false, demo: true };
  }

  // 3) Live network (proxy in prod, GNews on localhost) with retry + fallback.
  try {
    const data = await fetchWithRetry(buildURL(params, viaProxy), { signal });
    const articles = (data.articles || []).map((a) => normalize(a, params.category));
    // Safety net for the public demo: a category/home view must never look
    // empty. If the live source returns nothing (e.g. quota reached) and the
    // user is NOT actively searching, fall back to the bundled sample data.
    if (articles.length === 0 && !params.query) {
      const sample = fromSample(params);
      return { ...sample, fromCache: false, stale: false, fallback: true, empty: true };
    }
    const payload = { articles, total: data.totalArticles || articles.length, source: viaProxy ? 'proxy' : 'gnews' };
    await cache.set(cacheKey, payload);
    return { ...payload, fromCache: false, stale: false };
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    if (cached) return { ...cached.data, fromCache: true, stale: true, error: err.message };
    const payload = fromSample(params);
    return { ...payload, fromCache: false, stale: false, fallback: true, error: err.message };
  }
}
