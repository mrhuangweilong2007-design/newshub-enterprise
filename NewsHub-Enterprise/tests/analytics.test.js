import { describe, it, expect, beforeEach } from 'vitest';
import { analytics } from '../js/analytics.js';

beforeEach(() => localStorage.clear());

describe('analytics', () => {
  it('records and totals views', () => {
    analytics.recordView('a');
    analytics.recordView('a');
    analytics.recordView('b');
    expect(analytics.getViews('a')).toBe(2);
    expect(analytics.totalViews()).toBe(3);
  });

  it('derives trending from saved + most-viewed', () => {
    const saved = [{ title: 'Mars rover mission', description: 'mars exploration' }];
    const catalogue = [{ id: 'x', title: 'Mars colony plan', description: 'mars again' }];
    analytics.recordView('x');
    const trending = analytics.trending(saved, catalogue);
    expect(Array.isArray(trending)).toBe(true);
    expect(trending.some((t) => t.tag === 'mars')).toBe(true);
  });
});
