import { describe, it, expect } from 'vitest';
import {
  applySort, localSearch, filterByDateRange, filterByAuthor, uniqueAuthors,
} from '../js/filters.js';

const A = [
  { id: '1', title: 'Alpha', description: 'first', author: 'Sam', publishedAt: '2026-01-01T00:00:00Z' },
  { id: '2', title: 'Beta', description: 'second story', author: 'Lee', publishedAt: '2026-03-01T00:00:00Z' },
  { id: '3', title: 'Gamma', description: 'third', author: 'Sam', publishedAt: '2026-02-01T00:00:00Z' },
];

describe('applySort', () => {
  it('newest first', () => {
    expect(applySort(A, 'newest').map((a) => a.id)).toEqual(['2', '3', '1']);
  });
  it('oldest first', () => {
    expect(applySort(A, 'oldest').map((a) => a.id)).toEqual(['1', '3', '2']);
  });
  it('does not mutate input', () => {
    const copy = [...A];
    applySort(A, 'oldest');
    expect(A).toEqual(copy);
  });
});

describe('localSearch', () => {
  it('matches title, description or author', () => {
    expect(localSearch(A, 'beta').map((a) => a.id)).toEqual(['2']);
    expect(localSearch(A, 'sam').map((a) => a.id)).toEqual(['1', '3']);
  });
  it('returns all on empty query', () => {
    expect(localSearch(A, '').length).toBe(3);
  });
});

describe('filterByDateRange', () => {
  it('keeps only articles within range (inclusive)', () => {
    const out = filterByDateRange(A, '2026-02-01', '2026-03-01');
    expect(out.map((a) => a.id).sort()).toEqual(['2', '3']);
  });
});

describe('filterByAuthor / uniqueAuthors', () => {
  it('filters by exact author', () => {
    expect(filterByAuthor(A, 'lee').map((a) => a.id)).toEqual(['2']);
  });
  it('lists unique sorted authors', () => {
    expect(uniqueAuthors(A)).toEqual(['Lee', 'Sam']);
  });
});
