/**
 * filters.js — Client-side search, sort & filter logic
 * ----------------------------------------------------
 * Network-level filtering (category/query) happens in api.js. These helpers
 * apply the remaining client-side concerns: sorting and local refinement
 * (e.g. filtering the Saved list, or date-range narrowing).
 */
import { views } from './storage.js';

export function applySort(articles, sort) {
  const list = [...articles];
  switch (sort) {
    case 'oldest':
      return list.sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt));
    case 'views':
      return list.sort((a, b) => views.get(b.id) - views.get(a.id));
    case 'newest':
    default:
      return list.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  }
}

export function filterByDateRange(articles, fromISO, toISO) {
  const from = fromISO ? new Date(fromISO).getTime() : -Infinity;
  const to = toISO ? new Date(toISO).getTime() + 86400000 : Infinity; // inclusive day
  return articles.filter((a) => {
    const t = new Date(a.publishedAt).getTime();
    return t >= from && t <= to;
  });
}

export function localSearch(articles, query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return articles;
  return articles.filter(
    (a) =>
      a.title.toLowerCase().includes(q) ||
      (a.description || '').toLowerCase().includes(q) ||
      (a.author || '').toLowerCase().includes(q)
  );
}

export function filterByAuthor(articles, author) {
  if (!author) return articles;
  return articles.filter((a) => (a.author || '').toLowerCase() === author.toLowerCase());
}

/** Unique author list for the author dropdown. */
export function uniqueAuthors(articles) {
  return [...new Set(articles.map((a) => a.author).filter(Boolean))].sort();
}
