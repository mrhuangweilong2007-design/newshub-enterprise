import { describe, it, expect, vi } from 'vitest';
import {
  debounce, throttle, formatDate, readingTime, escapeHTML,
  truncate, hashId, deriveTags,
} from '../js/utils.js';

describe('debounce', () => {
  it('collapses rapid calls into one', async () => {
    let n = 0;
    const d = debounce(() => n++, 20);
    d(); d(); d();
    await new Promise((r) => setTimeout(r, 50));
    expect(n).toBe(1);
  });
  it('is cancelable', async () => {
    let n = 0;
    const d = debounce(() => n++, 20);
    d(); d.cancel();
    await new Promise((r) => setTimeout(r, 40));
    expect(n).toBe(0);
  });
});

describe('throttle', () => {
  it('runs immediately then limits', async () => {
    let n = 0;
    const t = throttle(() => n++, 30);
    t(); t(); t();
    expect(n).toBe(1);          // leading call
    await new Promise((r) => setTimeout(r, 60));
    expect(n).toBe(2);          // trailing call
  });
});

describe('readingTime', () => {
  it('estimates minutes from word count', () => {
    expect(readingTime('a b c d', 2)).toBe(2);
  });
  it('never returns less than 1', () => {
    expect(readingTime('', 200)).toBe(1);
  });
});

describe('escapeHTML', () => {
  it('neutralizes HTML/script injection', () => {
    expect(escapeHTML('<img src=x onerror=alert(1)>'))
      .toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(escapeHTML(`"&'`)).toBe('&quot;&amp;&#39;');
  });
});

describe('truncate', () => {
  it('shortens long strings on a word boundary with ellipsis', () => {
    const out = truncate('the quick brown fox jumps over', 12);
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBeLessThanOrEqual(14);
  });
  it('leaves short strings untouched', () => {
    expect(truncate('short', 50)).toBe('short');
  });
});

describe('hashId', () => {
  it('is deterministic and prefixed', () => {
    expect(hashId('abc')).toBe(hashId('abc'));
    expect(hashId('abc')).not.toBe(hashId('abd'));
    expect(hashId('x').startsWith('a')).toBe(true);
  });
});

describe('formatDate', () => {
  it('returns "just now" for very recent times', () => {
    expect(formatDate(new Date().toISOString())).toBe('just now');
  });
  it('returns "" for invalid input', () => {
    expect(formatDate('not-a-date')).toBe('');
  });
});

describe('deriveTags', () => {
  it('ranks frequent meaningful words and drops stopwords', () => {
    const tags = deriveTags([
      { title: 'Quantum quantum computing', description: 'quantum chips' },
      { title: 'Quantum breakthrough', description: 'the new chips' },
    ], 5);
    expect(tags[0].tag).toBe('quantum');
    expect(tags.find((t) => t.tag === 'the')).toBeUndefined();
  });
});
