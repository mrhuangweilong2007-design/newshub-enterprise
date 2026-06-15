import { describe, it, expect, beforeAll, vi } from 'vitest';
import { exportJSON, exportCSV } from '../js/export.js';

let lastBlob;
beforeAll(() => {
  global.URL.createObjectURL = vi.fn((blob) => { lastBlob = blob; return 'blob:mock'; });
  global.URL.revokeObjectURL = vi.fn();
  HTMLAnchorElement.prototype.click = vi.fn();
});

const ARTICLES = [
  { id: '1', title: 'Hello, "World"', author: 'Sam', source: { name: 'Wire' }, category: 'tech', publishedAt: '2026-01-01T00:00:00Z', url: 'https://e.com/1' },
];

describe('exportJSON', () => {
  it('produces valid JSON with the expected fields', async () => {
    exportJSON(ARTICLES);
    const text = await lastBlob.text();
    const parsed = JSON.parse(text);
    expect(parsed[0].title).toBe('Hello, "World"');
    expect(parsed[0].source).toBe('Wire');
    expect(parsed[0].url).toBe('https://e.com/1');
  });
});

describe('exportCSV', () => {
  it('escapes quotes and includes a header row', async () => {
    exportCSV(ARTICLES);
    const text = await lastBlob.text();
    const lines = text.split('\n');
    expect(lines[0]).toBe('id,title,author,source,category,publishedAt,url');
    expect(lines[1]).toContain('"Hello, ""World"""'); // doubled quotes
    expect(lines[1]).toContain('"Wire"');
  });
});
