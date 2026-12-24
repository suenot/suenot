/**
 * Picks the contribution calendar to draw. The site serves it twice: a daily
 * snapshot at /api/activity (instant) and the live /api/contributions (slow,
 * asked only when the snapshot is missing, partial or old).
 */
import type { Contributions } from './data.ts';

/** The snapshot is taken at 23:55 UTC; after two days it missed a run. */
const SNAPSHOT_MAX_AGE_MS = 2 * 86400000;

export type Payload = Contributions & { updatedAt?: string };

const good = (c: Payload | null) => (c?.sources ?? []).filter((s) => s.status === 'ok' && Array.isArray(s.days));

/** Fresh and with every source in it: no need to ask the live API. */
export function isFresh(c: Payload | null, now = Date.now()): boolean {
  return !!c?.sources?.length && good(c).length === c.sources.length && now - Date.parse(c.updatedAt ?? '') < SNAPSHOT_MAX_AGE_MS;
}

/**
 * The payload with more working sources wins, the live one on a tie. A source
 * that is down keeps its cached days inside the new window, so one failed
 * provider never removes its history from the calendar.
 */
export function merge(snapshot: Payload | null, live: Payload | null, cached: Contributions | null): { data: Contributions; kept: string[] } {
  const next = live && good(live).length >= good(snapshot).length ? live : snapshot;
  if (!next || !good(next).length) throw new Error('no source with data');
  if (cached && next.to < cached.to) throw new Error('older than the cache (' + next.to + ')');
  const ok = good(next);
  const kept: string[] = [];
  const sources: Contributions['sources'] = [];
  for (const s of next.sources) {
    const old = ok.includes(s) ? null : good(cached).find((c) => c.id === s.id);
    if (old) kept.push(s.id);
    else if (!ok.includes(s)) continue;
    // Keep only what the calendar needs; drop empty days to keep the diff small.
    const days = (old ?? s).days.filter((d) => d.count > 0 && d.date >= next.from && d.date <= next.to);
    sources.push({ id: s.id, label: (old ?? s).label, status: 'ok', total: days.reduce((a, d) => a + d.count, 0), days });
  }
  return { data: { from: next.from, to: next.to, sources }, kept };
}
