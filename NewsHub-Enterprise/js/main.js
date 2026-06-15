/**
 * main.js — Application entry point & controller
 * ----------------------------------------------
 * Owns app state, wires DOM events to the data/UI layers, and coordinates
 * the cross-cutting concerns: theme, infinite-scroll vs pagination, offline
 * detection, debounced search, keyboard shortcuts and state persistence.
 */
import { CONFIG, IS_DEMO_MODE } from './config.js';
import { getArticles } from './api.js';
import { cache, savedStore } from './cache.js';
import { prefs, lastState } from './storage.js';
import { analytics } from './analytics.js';
import { applySort, localSearch } from './filters.js';
import { exportJSON, exportCSV } from './export.js';
import {
  $, renderArticles, showSkeletons, renderEmpty, renderError, applyGridLayout,
  openModal, closeModal, updateModalSaveButton, toast, renderTrending,
  renderSavedList, setSavedIds,
} from './ui.js';
import { debounce, throttle } from './utils.js';
import { initPWA } from './pwa.js';

// ── State ────────────────────────────────────────────────────────────────────
const state = {
  category: 'general',
  query: '',
  sort: 'newest',
  viewMode: 'grid',
  paginationMode: 'infinite',
  page: 1,
  total: 0,
  loading: false,
  done: false,
  articles: [],     // current page-set (for sort/search redraw)
  catalogue: [],    // everything seen this session (for trending)
  savedIds: new Set(),
};
let controller = null; // AbortController for in-flight search

// ── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  hydratePrefs();
  applyTheme(prefs.get('theme'));
  await refreshSaved();
  bindEvents();
  setupOffline();
  buildCategoryBar();
  if (IS_DEMO_MODE) showDemoBanner();
  initPWA();
  await loadArticles({ reset: true });
}

function hydratePrefs() {
  const p = prefs.getAll();
  const restored = lastState.get();
  Object.assign(state, {
    category: p.category, sort: p.sort, viewMode: p.viewMode,
    paginationMode: p.paginationMode,
    query: restored?.query || '',
  });
  $('#search-input').value = state.query;
  $('#sort-select').value = state.sort;
  syncViewToggle();
  syncPaginationToggle();
}

// ── Data loading ─────────────────────────────────────────────────────────────
async function loadArticles({ reset = false, append = false } = {}) {
  if (state.loading || (append && state.done)) return;
  state.loading = true;
  if (reset) {
    state.page = 1; state.done = false; state.articles = [];
    showSkeletons(CONFIG.PAGE_SIZE);
  } else if (append) {
    showLoadMoreSpinner(true);
  }

  controller?.abort();
  controller = new AbortController();

  try {
    const res = await getArticles(
      { category: state.category, query: state.query, page: state.page, pageSize: CONFIG.PAGE_SIZE },
      {
        signal: controller.signal,
        onCacheHit: (payload) => {
          if (reset && payload.articles?.length) paint(payload, { append: false, cached: true });
        },
      }
    );

    paint(res, { append });
    state.total = res.total;
    if (res.demo || res.fallback) maybeDemoToast(res);
    persistState();
  } catch (err) {
    if (err.name === 'AbortError') return; // superseded by a newer request
    if (append) showLoadMoreSpinner(false);
    else renderError(err.message || 'Failed to load articles', () => loadArticles({ reset: true }));
  } finally {
    state.loading = false;
  }
}

function paint(res, { append, cached = false }) {
  let list = res.articles || [];
  // Merge into catalogue for trending (dedupe by id).
  for (const a of list) if (!state.catalogue.find((x) => x.id === a.id)) state.catalogue.push(a);

  // Apply current sort (client-side).
  list = applySort(list, state.sort);

  if (append) {
    state.articles.push(...list);
  } else {
    state.articles = list;
  }

  if (!state.articles.length) { renderEmpty(); updateTrending(); return; }

  renderArticles(append ? list : state.articles, { append, viewMode: state.viewMode });
  if (!cached && !append) showLoadMoreSpinner(false);

  // Determine "done" for infinite scroll.
  state.done = list.length < CONFIG.PAGE_SIZE;
  updatePagerUI();
  updateTrending();
}

// ── Search (debounced + abortable) ───────────────────────────────────────────
const onSearch = debounce((value) => {
  state.query = value.trim();
  loadArticles({ reset: true });
}, CONFIG.SEARCH_DEBOUNCE_MS);

// ── Infinite scroll (throttled) ──────────────────────────────────────────────
const onScroll = throttle(() => {
  if (state.paginationMode !== 'infinite' || state.loading || state.done) return;
  const sentinel = $('#scroll-sentinel');
  const rect = sentinel.getBoundingClientRect();
  if (rect.top < window.innerHeight + 400) {
    state.page += 1;
    loadArticles({ append: true });
  }
}, CONFIG.SCROLL_THROTTLE_MS);

// ── Saved articles ───────────────────────────────────────────────────────────
async function refreshSaved() {
  const all = await savedStore.all();
  state.savedIds = new Set(all.map((a) => a.id));
  setSavedIds(state.savedIds);
  renderSavedList(all, { onOpen: openById, onRemove: toggleSave });
}

async function toggleSave(article) {
  const id = typeof article === 'string' ? article : article.id;
  const obj = typeof article === 'string'
    ? (state.catalogue.find((a) => a.id === id) || await findSaved(id))
    : article;
  if (state.savedIds.has(id)) {
    await savedStore.remove(id);
    state.savedIds.delete(id);
    toast('Removed from saved', 'info');
  } else if (obj) {
    await savedStore.add(obj);     // optimistic: UI already reflects intent
    state.savedIds.add(id);
    toast('Saved for later', 'success');
  }
  setSavedIds(state.savedIds);
  // Update any visible card buttons + modal.
  document.querySelectorAll(`.save-btn[data-id="${id}"]`).forEach((btn) => {
    const on = state.savedIds.has(id);
    btn.classList.toggle('text-blue-600', on);
    btn.classList.toggle('text-gray-400', !on);
    btn.setAttribute('aria-pressed', on);
    btn.querySelector('i').className = `fa-${on ? 'solid' : 'regular'} fa-bookmark`;
  });
  updateModalSaveButton(state.savedIds.has(id));
  await refreshSaved();
  updateTrending();
}
async function findSaved(id) { return (await savedStore.all()).find((a) => a.id === id); }

// ── Modal open by id ─────────────────────────────────────────────────────────
async function openById(id) {
  const a = state.catalogue.find((x) => x.id === id) || await findSaved(id);
  if (!a) return;
  openModal(a, { onSave: toggleSave, isSaved: state.savedIds.has(id) });
  // re-render the underlying card view count after a tick
  refreshSaved();
}

// ── Trending ─────────────────────────────────────────────────────────────────
async function updateTrending() {
  const saved = await savedStore.all();
  renderTrending(analytics.trending(saved, state.catalogue), (tag) => {
    $('#search-input').value = tag;
    state.query = tag;
    loadArticles({ reset: true });
  });
}

// ── Events ───────────────────────────────────────────────────────────────────
function bindEvents() {
  $('#search-input').addEventListener('input', (e) => onSearch(e.target.value));
  $('#search-clear').addEventListener('click', () => {
    $('#search-input').value = ''; state.query = ''; loadArticles({ reset: true });
    $('#search-input').focus();
  });

  $('#sort-select').addEventListener('change', (e) => {
    state.sort = e.target.value; prefs.set('sort', state.sort);
    state.articles = applySort(state.articles, state.sort);
    renderArticles(state.articles, { viewMode: state.viewMode });
  });

  // View mode (grid/list)
  $('#view-grid').addEventListener('click', () => setViewMode('grid'));
  $('#view-list').addEventListener('click', () => setViewMode('list'));

  // Pagination mode toggle
  $('#pager-toggle').addEventListener('click', () => {
    setPaginationMode(state.paginationMode === 'infinite' ? 'pages' : 'infinite');
  });
  $('#next-page').addEventListener('click', () => { state.page += 1; loadArticles({ reset: false, append: false }).then(scrollTop); });
  $('#prev-page').addEventListener('click', () => { if (state.page > 1) { state.page -= 1; loadArticles({ append: false }).then(scrollTop); } });
  $('#load-more').addEventListener('click', () => { state.page += 1; loadArticles({ append: true }); });

  // Theme
  $('#theme-toggle').addEventListener('click', cycleTheme);

  // Saved drawer
  $('#saved-toggle').addEventListener('click', () => toggleDrawer(true));
  $('#drawer-close').addEventListener('click', () => toggleDrawer(false));
  $('#drawer-overlay').addEventListener('click', () => toggleDrawer(false));
  $('#export-json').addEventListener('click', async () => exportJSON(await savedStore.all()));
  $('#export-csv').addEventListener('click', async () => exportCSV(await savedStore.all()));

  // Card delegation (open + save)
  $('#article-grid').addEventListener('click', (e) => {
    const saveBtn = e.target.closest('.save-btn');
    if (saveBtn) { e.stopPropagation(); toggleSave(saveBtn.dataset.id); return; }
    const card = e.target.closest('.article-card');
    if (card) openById(card.dataset.id);
  });
  $('#article-grid').addEventListener('keydown', (e) => {
    const card = e.target.closest('.article-card');
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openById(card.dataset.id); }
  });

  // Modal backdrop click
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

  // Infinite scroll + back-to-top
  window.addEventListener('scroll', () => { onScroll(); toggleBackToTop(); }, { passive: true });
  $('#back-to-top').addEventListener('click', scrollTop);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault(); $('#search-input').focus();
    }
    if (e.key.toLowerCase() === 's' && (e.metaKey || e.ctrlKey)) { /* reserved */ }
  });
}

// ── View / pagination toggles ────────────────────────────────────────────────
function setViewMode(mode) {
  state.viewMode = mode; prefs.set('viewMode', mode);
  syncViewToggle();
  applyGridLayout(mode);
  renderArticles(state.articles, { viewMode: mode });
}
function syncViewToggle() {
  $('#view-grid')?.classList.toggle('text-blue-600', state.viewMode === 'grid');
  $('#view-list')?.classList.toggle('text-blue-600', state.viewMode === 'list');
}
function setPaginationMode(mode) {
  state.paginationMode = mode; prefs.set('paginationMode', mode);
  syncPaginationToggle();
  updatePagerUI();
  if (mode === 'infinite') loadArticles({ reset: true });
}
function syncPaginationToggle() {
  const label = $('#pager-label');
  if (label) label.textContent = state.paginationMode === 'infinite' ? 'Infinite scroll' : 'Pagination';
  const icon = $('#pager-toggle i');
  if (icon) icon.className = state.paginationMode === 'infinite'
    ? 'fa-solid fa-infinity' : 'fa-solid fa-list-ol';
}
function updatePagerUI() {
  const isPages = state.paginationMode === 'pages';
  $('#pagination-controls').classList.toggle('hidden', !isPages);
  $('#load-more-wrap').classList.toggle('hidden', isPages || state.done);
  $('#scroll-sentinel').classList.toggle('hidden', isPages);
  if (isPages) {
    $('#page-indicator').textContent = `Page ${state.page}`;
    $('#prev-page').disabled = state.page <= 1;
    $('#next-page').disabled = state.articles.length < CONFIG.PAGE_SIZE;
  }
}
function showLoadMoreSpinner(on) {
  const btn = $('#load-more');
  if (!btn) return;
  btn.disabled = on;
  btn.innerHTML = on
    ? '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading…'
    : '<i class="fa-solid fa-plus mr-2"></i>Load more';
}

// ── Category bar ─────────────────────────────────────────────────────────────
function buildCategoryBar() {
  const bar = $('#category-bar');
  bar.innerHTML = CONFIG.CATEGORIES.map((c) => `
    <button class="cat-btn whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition
      ${c === state.category ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'}"
      data-cat="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join('');
  bar.querySelectorAll('.cat-btn').forEach((b) =>
    b.addEventListener('click', () => {
      state.category = b.dataset.cat; prefs.set('category', state.category);
      bar.querySelectorAll('.cat-btn').forEach((x) => {
        const on = x.dataset.cat === state.category;
        x.className = `cat-btn whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition ${
          on ? 'bg-blue-600 text-white'
             : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'}`;
      });
      loadArticles({ reset: true }); scrollTop();
    }));
}

// ── Theme ────────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  const dark = theme === 'dark' ||
    (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  const icon = $('#theme-toggle i');
  if (icon) icon.className = theme === 'system' ? 'fa-solid fa-circle-half-stroke'
    : dark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
}
function cycleTheme() {
  const order = ['light', 'dark', 'system'];
  const next = order[(order.indexOf(prefs.get('theme')) + 1) % order.length];
  prefs.set('theme', next); applyTheme(next);
  toast(`Theme: ${next}`, 'info', 1200);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (prefs.get('theme') === 'system') applyTheme('system');
});

// ── Offline detection ────────────────────────────────────────────────────────
function setupOffline() {
  const banner = $('#offline-banner');
  const update = () => {
    const off = !navigator.onLine;
    banner.classList.toggle('hidden', !off);
    if (off) toast('You are offline — showing cached content', 'offline', 3000);
  };
  window.addEventListener('online', () => { update(); toast('Back online', 'success'); loadArticles({ reset: true }); });
  window.addEventListener('offline', update);
  update();
}

// ── Saved drawer ─────────────────────────────────────────────────────────────
function toggleDrawer(open) {
  $('#saved-drawer').classList.toggle('translate-x-full', !open);
  $('#drawer-overlay').classList.toggle('hidden', !open);
  document.body.style.overflow = open ? 'hidden' : '';
}

// ── Misc UI ──────────────────────────────────────────────────────────────────
function scrollTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
function toggleBackToTop() { $('#back-to-top').classList.toggle('hidden', window.scrollY < 600); }
function persistState() { lastState.set({ query: state.query, category: state.category }); }

function showDemoBanner() {
  $('#demo-banner')?.classList.remove('hidden');
}
let demoToastShown = false;
function maybeDemoToast() {
  if (demoToastShown) return;
  demoToastShown = true;
  toast('Demo data — add a GNews key in js/config.js for live news', 'info', 4000);
}

// Expose a tiny debug surface (handy when presenting to clients).
window.NewsHub = { state, cache, savedStore, reload: () => loadArticles({ reset: true }) };

document.addEventListener('DOMContentLoaded', init);
