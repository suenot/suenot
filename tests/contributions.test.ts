import { expect, test } from 'bun:test';
import { isFresh, merge, type Payload } from '../src/contributions.ts';

const day = (date: string, count: number) => ({ date, count });
const source = (id: string, days: { date: string; count: number }[], status = 'ok') => ({ id, label: id, status, total: days.reduce((a, d) => a + d.count, 0), days });
const payload = (to: string, ...sources: Payload['sources']): Payload => ({ from: '2025-12-23', to, updatedAt: to + 'T23:55:00Z', sources });
const down = source('gitlab', [], 'unavailable');
const NOW = Date.parse('2026-12-23T09:00:00Z');

test('a complete snapshot from last night needs no live call', () => {
  const full = payload('2026-12-22', source('github', [day('2026-12-22', 5)]), source('gitlab', [day('2026-12-22', 2)]));
  expect(isFresh(full, NOW)).toBe(true);
  expect(isFresh({ ...full, updatedAt: '2026-12-20T23:55:00Z' }, NOW)).toBe(false);
  expect(isFresh(payload('2026-12-22', source('github', [day('2026-12-22', 5)]), down), NOW)).toBe(false);
  expect(isFresh(null, NOW)).toBe(false);
});

test('the payload with more working sources wins', () => {
  const partial = payload('2026-12-23', source('github', [day('2026-12-23', 1)]), down);
  const full = payload('2026-12-22', source('github', [day('2026-12-22', 5)]), source('gitlab', [day('2026-12-22', 2)]));
  expect(merge(full, partial, null).data.to).toBe('2026-12-22');
  expect(merge(partial, full, null).data.sources).toHaveLength(2);
  expect(merge(full, null, null).kept).toEqual([]);
});

test('a source that is down keeps its cached days inside the new window', () => {
  const cached = payload('2026-12-20', source('github', [day('2026-12-20', 9)]), source('gitlab', [day('2025-12-21', 4), day('2026-12-20', 3)]));
  const { data, kept } = merge(payload('2026-12-22', source('github', [day('2026-12-21', 0), day('2026-12-22', 5)]), down), null, cached);
  expect(kept).toEqual(['gitlab']);
  expect(data.to).toBe('2026-12-22');
  expect(data.sources.map((s) => [s.id, s.total, s.days.length])).toEqual([['github', 5, 1], ['gitlab', 3, 1]]);
});

test('nothing usable or older data leaves the cache alone', () => {
  const cached = payload('2026-12-22', source('github', [day('2026-12-22', 5)]));
  expect(() => merge(null, null, cached)).toThrow('no source');
  expect(() => merge(payload('2026-12-21', source('github', [day('2026-12-21', 5)])), null, cached)).toThrow('older');
});
