import { describe, it, expect, beforeEach } from 'vitest';
import { getArticles } from '../js/api.js';

beforeEach(() => localStorage.clear());

describe('getArticles (demo mode)', () => {
  it('returns normalized sample articles with reading time', async () => {
    const res = await getArticles({ category: 'technology', page: 1, pageSize: 9 });
    expect(res.demo).toBe(true);
    expect(res.articles.length).toBeGreaterThan(0);
    expect(res.articles.every((a) => a.category === 'technology')).toBe(true);
    expect(res.articles.every((a) => a.readMins >= 1)).toBe(true);
    expect(res.articles.every((a) => typeof a.id === 'string')).toBe(true);
  });

  it('filters by search query', async () => {
    const res = await getArticles({ query: 'battery', page: 1, pageSize: 9 });
    expect(res.articles.some((a) => /battery/i.test(a.title + a.description))).toBe(true);
  });

  it('paginates without overlap', async () => {
    const p1 = await getArticles({ category: 'general', page: 1, pageSize: 4 });
    const p2 = await getArticles({ category: 'general', page: 2, pageSize: 4 });
    const overlap = p1.articles.filter((a) => p2.articles.find((b) => b.id === a.id));
    expect(overlap.length).toBe(0);
  });

  it('returns an empty set for an out-of-range page', async () => {
    const res = await getArticles({ category: 'general', page: 99, pageSize: 9 });
    expect(res.articles.length).toBe(0);
  });
});
