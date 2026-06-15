/**
 * ui.js — All DOM rendering & view concerns
 * -----------------------------------------
 * Pure-ish render functions + a small set of imperative UI controllers
 * (modal with focus trap, toast queue, skeletons). No data fetching here.
 */
import { escapeHTML, truncate, formatDate } from './utils.js';
import { analytics } from './analytics.js';

const $ = (sel, root = document) => root.querySelector(sel);
const grid = () => $('#article-grid');

let savedIds = new Set();      // kept in sync by main.js
export function setSavedIds(set) { savedIds = set; }

// ── Article cards ────────────────────────────────────────────────────────────
export function articleCardHTML(a, viewMode = 'grid') {
  const saved = savedIds.has(a.id);
  const v = analytics.getViews(a.id);
  const img = a.image
    ? `<img data-src="${escapeHTML(a.image)}" alt="" loading="lazy"
         class="lazy-img w-full h-full object-cover bg-gray-200 dark:bg-gray-700" />`
    : `<div class="w-full h-full grid place-items-center bg-gray-200 dark:bg-gray-700 text-gray-400">
         <i class="fa-regular fa-image text-3xl"></i></div>`;
  const listLayout = viewMode === 'list';
  return `
  <article class="article-card group bg-white dark:bg-gray-800 rounded-xl overflow-hidden
      shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100
      dark:border-gray-700 flex ${listLayout ? 'flex-row' : 'flex-col'}"
      tabindex="0" role="button" aria-label="Open article: ${escapeHTML(a.title)}"
      data-id="${a.id}">
    <div class="relative overflow-hidden ${listLayout ? 'w-40 sm:w-56 shrink-0 aspect-square' : 'aspect-video'}">
      ${img}
      <span class="absolute top-2 left-2 text-[11px] font-semibold uppercase tracking-wide
          px-2 py-1 rounded-full bg-black/70 text-white">${escapeHTML(a.category)}</span>
    </div>
    <div class="p-4 flex flex-col flex-1 min-w-0">
      <h3 class="font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2
          group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
        ${escapeHTML(a.title)}</h3>
      <p class="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2 flex-1">
        ${escapeHTML(truncate(a.description, 130))}</p>
      <div class="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <span class="flex items-center gap-2 min-w-0">
          <i class="fa-regular fa-user"></i>
          <span class="truncate">${escapeHTML(a.author)}</span>
        </span>
        <span class="flex items-center gap-3 shrink-0">
          <span title="Reading time"><i class="fa-regular fa-clock"></i> ${a.readMins}m</span>
          <span title="Views"><i class="fa-regular fa-eye"></i> ${v}</span>
        </span>
      </div>
      <div class="mt-3 flex items-center justify-between">
        <time class="text-xs text-gray-400">${formatDate(a.publishedAt)}</time>
        <button class="save-btn p-2 -m-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700
            ${saved ? 'text-blue-600' : 'text-gray-400'}"
            data-id="${a.id}" aria-pressed="${saved}"
            aria-label="${saved ? 'Remove from saved' : 'Save for later'}">
          <i class="fa-${saved ? 'solid' : 'regular'} fa-bookmark"></i>
        </button>
      </div>
    </div>
  </article>`;
}

export function renderArticles(articles, { append = false, viewMode = 'grid' } = {}) {
  const html = articles.map((a) => articleCardHTML(a, viewMode)).join('');
  if (append) grid().insertAdjacentHTML('beforeend', html);
  else grid().innerHTML = html;
  applyGridLayout(viewMode);
  observeLazyImages();
}

export function applyGridLayout(viewMode) {
  const g = grid();
  if (viewMode === 'list') {
    g.className = 'grid grid-cols-1 gap-4';
  } else {
    g.className = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3';
  }
}

// ── Skeleton loaders ─────────────────────────────────────────────────────────
export function showSkeletons(count = 6) {
  const card = `
    <div class="bg-white dark:bg-gray-800 rounded-xl overflow-hidden border
        border-gray-100 dark:border-gray-700">
      <div class="skeleton aspect-video"></div>
      <div class="p-4 space-y-3">
        <div class="skeleton h-4 w-3/4 rounded"></div>
        <div class="skeleton h-3 w-full rounded"></div>
        <div class="skeleton h-3 w-5/6 rounded"></div>
        <div class="flex justify-between pt-2">
          <div class="skeleton h-3 w-16 rounded"></div>
          <div class="skeleton h-3 w-10 rounded"></div>
        </div>
      </div>
    </div>`;
  grid().className = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3';
  grid().innerHTML = card.repeat(count);
}

// ── Lazy image loading via IntersectionObserver ──────────────────────────────
let imgObserver;
function observeLazyImages() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.lazy-img[data-src]').forEach((img) => {
      img.src = img.dataset.src; img.removeAttribute('data-src');
    });
    return;
  }
  imgObserver ||= new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const img = entry.target;
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
      img.addEventListener('load', () => img.classList.add('img-loaded'));
      obs.unobserve(img);
    });
  }, { rootMargin: '200px' });
  document.querySelectorAll('.lazy-img[data-src]').forEach((img) => imgObserver.observe(img));
}

// ── Empty / error / end states ───────────────────────────────────────────────
export function renderEmpty(message = 'No articles found.') {
  grid().className = '';
  grid().innerHTML = `
    <div class="col-span-full py-20 text-center text-gray-500 dark:text-gray-400">
      <i class="fa-regular fa-newspaper text-5xl mb-4 opacity-50"></i>
      <p class="text-lg">${escapeHTML(message)}</p>
      <p class="text-sm mt-1">Try a different search or category.</p>
    </div>`;
}

export function renderError(message, onRetry) {
  grid().className = '';
  grid().innerHTML = `
    <div class="col-span-full py-20 text-center">
      <i class="fa-solid fa-triangle-exclamation text-5xl text-amber-500 mb-4"></i>
      <p class="text-lg text-gray-800 dark:text-gray-100">Something went wrong</p>
      <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">${escapeHTML(message)}</p>
      <button id="retry-btn" class="mt-5 px-5 py-2.5 rounded-lg bg-blue-600 text-white
          font-medium hover:bg-blue-700 transition">
        <i class="fa-solid fa-rotate-right mr-2"></i>Retry</button>
    </div>`;
  $('#retry-btn')?.addEventListener('click', onRetry);
}

// ── Modal with focus trap & Escape handling ──────────────────────────────────
let lastFocused = null;
export function openModal(a, { onSave, isSaved }) {
  analytics.recordView(a.id);
  const modal = $('#modal');
  const body = $('#modal-body');
  lastFocused = document.activeElement;

  const shareUrl = encodeURIComponent(a.url || location.href);
  const shareText = encodeURIComponent(a.title);
  body.innerHTML = `
    <div class="relative">
      ${a.image ? `<img src="${escapeHTML(a.image)}" alt=""
          class="w-full h-56 sm:h-72 object-cover rounded-t-2xl">` : ''}
      <button id="modal-close" aria-label="Close"
        class="absolute top-3 right-3 w-10 h-10 grid place-items-center rounded-full
          bg-black/60 text-white hover:bg-black/80 focus:ring-2 focus:ring-white">
        <i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="p-6 sm:p-8">
      <div class="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mb-3">
        <span class="px-2 py-1 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40
          dark:text-blue-300 font-semibold uppercase">${escapeHTML(a.category)}</span>
        <span><i class="fa-regular fa-user mr-1"></i>${escapeHTML(a.author)}</span>
        <span><i class="fa-regular fa-clock mr-1"></i>${a.readMins} min read</span>
        <span><i class="fa-regular fa-calendar mr-1"></i>${formatDate(a.publishedAt)}</span>
        <span><i class="fa-regular fa-eye mr-1"></i>${analytics.getViews(a.id)} views</span>
      </div>
      <h2 id="modal-title" class="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white
        leading-tight">${escapeHTML(a.title)}</h2>
      <p class="mt-4 text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
        ${escapeHTML(a.content || a.description)}</p>
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <button id="modal-save" class="px-4 py-2.5 rounded-lg font-medium transition
          ${isSaved ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 dark:text-white'}">
          <i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark mr-2"></i>
          <span>${isSaved ? 'Saved' : 'Save for later'}</span></button>
        ${a.url ? `<a href="${escapeHTML(a.url)}" target="_blank" rel="noopener"
          class="px-4 py-2.5 rounded-lg bg-gray-100 dark:bg-gray-700 dark:text-white font-medium">
          <i class="fa-solid fa-arrow-up-right-from-square mr-2"></i>Read source</a>` : ''}
        <div class="flex items-center gap-1 ml-auto">
          <span class="text-sm text-gray-400 mr-1">Share:</span>
          <button class="share-btn w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700
            hover:bg-blue-100 dark:text-white" data-net="twitter"
            data-url="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}"
            aria-label="Share on X"><i class="fa-brands fa-x-twitter"></i></button>
          <button class="share-btn w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700
            hover:bg-blue-100 dark:text-white" data-net="facebook"
            data-url="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}"
            aria-label="Share on Facebook"><i class="fa-brands fa-facebook-f"></i></button>
          <button class="share-btn w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700
            hover:bg-green-100 dark:text-white" data-net="whatsapp"
            data-url="https://wa.me/?text=${shareText}%20${shareUrl}"
            aria-label="Share on WhatsApp"><i class="fa-brands fa-whatsapp"></i></button>
        </div>
      </div>
    </div>`;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => $('#modal-panel').classList.add('modal-in'));

  // Save toggle
  $('#modal-save').addEventListener('click', () => onSave(a));
  // Share
  body.querySelectorAll('.share-btn').forEach((btn) =>
    btn.addEventListener('click', () =>
      window.open(btn.dataset.url, '_blank', 'noopener,width=600,height=500')));
  // Close handlers
  $('#modal-close').addEventListener('click', closeModal);

  trapFocus(modal);
  $('#modal-close').focus();
}

export function closeModal() {
  const modal = $('#modal');
  const panel = $('#modal-panel');
  panel.classList.remove('modal-in');
  setTimeout(() => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }, 180);
  releaseTrap();
}

let trapHandler = null;
function trapFocus(container) {
  trapHandler = (e) => {
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key !== 'Tab') return;
    const focusable = container.querySelectorAll(
      'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', trapHandler);
}
function releaseTrap() {
  if (trapHandler) document.removeEventListener('keydown', trapHandler);
  trapHandler = null;
}

export function updateModalSaveButton(isSaved) {
  const btn = $('#modal-save');
  if (!btn) return;
  btn.className = `px-4 py-2.5 rounded-lg font-medium transition ${
    isSaved ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 dark:text-white'}`;
  btn.innerHTML = `<i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark mr-2"></i>
    <span>${isSaved ? 'Saved' : 'Save for later'}</span>`;
}

// ── Toast notifications ──────────────────────────────────────────────────────
const ICONS = { success: 'fa-circle-check', error: 'fa-circle-exclamation',
  info: 'fa-circle-info', offline: 'fa-wifi' };
const COLORS = { success: 'bg-green-600', error: 'bg-red-600',
  info: 'bg-gray-800', offline: 'bg-amber-600' };

export function toast(message, type = 'info', timeout = 2800) {
  const wrap = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast ${COLORS[type]} text-white px-4 py-3 rounded-lg shadow-lg
    flex items-center gap-3 text-sm`;
  el.setAttribute('role', 'status');
  el.innerHTML = `<i class="fa-solid ${ICONS[type]}"></i><span>${escapeHTML(message)}</span>`;
  wrap.appendChild(el);
  requestAnimationFrame(() => el.classList.add('toast-in'));
  setTimeout(() => {
    el.classList.remove('toast-in');
    setTimeout(() => el.remove(), 250);
  }, timeout);
}

// ── Trending tags ────────────────────────────────────────────────────────────
export function renderTrending(tags, onClick) {
  const wrap = $('#trending-tags');
  if (!tags.length) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = tags.map((t) => `
    <button class="tag-chip text-xs px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700
      text-gray-700 dark:text-gray-200 hover:bg-blue-600 hover:text-white transition"
      data-tag="${escapeHTML(t.tag)}">#${escapeHTML(t.tag)}
      <span class="opacity-60">${t.count}</span></button>`).join('');
  wrap.querySelectorAll('.tag-chip').forEach((b) =>
    b.addEventListener('click', () => onClick(b.dataset.tag)));
}

// ── Saved drawer rendering ───────────────────────────────────────────────────
export function renderSavedList(articles, { onOpen, onRemove }) {
  const list = $('#saved-list');
  $('#saved-count').textContent = articles.length;
  if (!articles.length) {
    list.innerHTML = `<p class="text-center text-gray-400 py-12 text-sm">
      <i class="fa-regular fa-bookmark text-3xl block mb-3 opacity-50"></i>
      No saved articles yet.</p>`;
    return;
  }
  list.innerHTML = articles.map((a) => `
    <div class="saved-item flex gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
      <div class="flex-1 min-w-0 cursor-pointer" data-open="${a.id}">
        <p class="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">
          ${escapeHTML(a.title)}</p>
        <p class="text-xs text-gray-400 mt-1">${escapeHTML(a.author)} · ${formatDate(a.publishedAt)}</p>
      </div>
      <button class="text-gray-400 hover:text-red-500 p-1" data-remove="${a.id}"
        aria-label="Remove"><i class="fa-solid fa-trash-can"></i></button>
    </div>`).join('');
  list.querySelectorAll('[data-open]').forEach((el) =>
    el.addEventListener('click', () => onOpen(el.dataset.open)));
  list.querySelectorAll('[data-remove]').forEach((el) =>
    el.addEventListener('click', () => onRemove(el.dataset.remove)));
}

export { $ };
