/**
 * analytics.js — Simulated analytics: views, reading time, trending tags
 */
import { views } from './storage.js';
import { deriveTags } from './utils.js';

export const analytics = {
  recordView(id) { return views.increment(id); },
  getViews(id) { return views.get(id); },
  totalViews() { return views.total(); },

  /** Trending tags weighted by saved articles + most-viewed catalogue. */
  trending(savedArticles, catalogue = []) {
    const pool = [...savedArticles];
    // Pull in the most-viewed catalogue items so trending isn't empty early on.
    const viewed = catalogue
      .map((a) => ({ a, v: views.get(a.id) }))
      .filter((x) => x.v > 0)
      .sort((x, y) => y.v - x.v)
      .slice(0, 10)
      .map((x) => x.a);
    pool.push(...viewed);
    return deriveTags(pool, 10);
  },
};
