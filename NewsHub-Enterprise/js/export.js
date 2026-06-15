/**
 * export.js — Export saved articles to JSON or CSV
 */
import { downloadFile } from './utils.js';

export function exportJSON(articles) {
  const clean = articles.map(({ id, title, url, source, author, publishedAt, category }) => ({
    id, title, url, source: source?.name || '', author, publishedAt, category,
  }));
  downloadFile('newshub-saved.json', JSON.stringify(clean, null, 2), 'application/json');
}

export function exportCSV(articles) {
  const headers = ['id', 'title', 'author', 'source', 'category', 'publishedAt', 'url'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = articles.map((a) =>
    [a.id, a.title, a.author, a.source?.name || '', a.category, a.publishedAt, a.url]
      .map(esc).join(',')
  );
  downloadFile('newshub-saved.csv', [headers.join(','), ...rows].join('\n'), 'text/csv');
}
