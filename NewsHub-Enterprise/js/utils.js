/**
 * utils.js — Pure helper functions (no DOM, no side effects beyond timers)
 */

/** Debounce: run fn only after `wait` ms of silence. Returns a cancelable fn. */
export function debounce(fn, wait = 300) {
  let t;
  const debounced = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(t);
  return debounced;
}

/** Throttle: run fn at most once per `limit` ms (leading + trailing). */
export function throttle(fn, limit = 200) {
  let inThrottle = false;
  let lastArgs = null;
  return (...args) => {
    if (inThrottle) { lastArgs = args; return; }
    fn(...args);
    inThrottle = true;
    setTimeout(() => {
      inThrottle = false;
      if (lastArgs) { fn(...lastArgs); lastArgs = null; }
    }, limit);
  };
}

/** Sleep helper for retry backoff. */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Relative + absolute date formatting. */
export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = (Date.now() - d.getTime()) / 1000;
  const mins = Math.floor(diff / 60);
  const hours = Math.floor(diff / 3600);
  const days = Math.floor(diff / 86400);
  if (diff < 60) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Estimate reading time in minutes from text. */
export function readingTime(text, wpm = 200) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / wpm));
}

/** Escape text for safe insertion into HTML. Prevents XSS from API content. */
export function escapeHTML(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/** Truncate to n chars on a word boundary. */
export function truncate(str, n = 140) {
  if (!str || str.length <= n) return str || '';
  return str.slice(0, str.lastIndexOf(' ', n)) + '…';
}

/** Stable id from a string (for dedupe when API gives no id). */
export function hashId(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return 'a' + Math.abs(h).toString(36);
}

/** Derive top tags from a list of {title, description}. */
export function deriveTags(articles, top = 8) {
  const stop = new Set('the a an and or of to in on for with at by from as is are be this that new'.split(' '));
  const counts = new Map();
  for (const a of articles) {
    const words = `${a.title} ${a.description || ''}`
      .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
    for (const w of words) {
      if (w.length < 4 || stop.has(w)) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([tag, count]) => ({ tag, count }));
}

/** Trigger a client-side file download. */
export function downloadFile(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
