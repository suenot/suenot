/**
 * Code activity, one image: the section head, the last year as an isometric
 * city (a block per day, as tall as that day's commits, GitHub and GitLab
 * together), and the last 30 days by public repo.
 *
 * Motion: totals roll in, the city rises week by week behind one playhead,
 * a beacon lights on the busiest day, then the 30-day rows draw their ticks.
 */
import type { Data } from '../data.ts';
import { measure } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { odometer } from '../odometer.ts';
import { anim, kicker, n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';
import { sectionHead } from './section.ts';

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const fmt = (v: number) => v.toLocaleString('en-US');
/** One decimal is enough for block positions and keeps 370 of them short. */
const n1 = (v: number) => String(Math.round(v * 10) / 10);

export interface Activity {
  total: number;
  sources: { name: string; total: number }[];
  counts: Map<string, number>;
  to: number;
  busiest: { date: string; count: number } | null;
  /** Days with at least one contribution, and streaks, over the whole window. */
  active: number;
  longest: number;
  /** Consecutive days up to today (or yesterday, while today is still empty). */
  current: number;
}

export function activityOf(d: Data): Activity | null {
  const c = d.contributions;
  if (!c) return null;
  const counts = new Map<string, number>();
  const sources = c.sources.filter((s) => s.status === 'ok');
  for (const s of sources) for (const day of s.days) counts.set(day.date, (counts.get(day.date) ?? 0) + day.count);
  let busiest: Activity['busiest'] = null;
  for (const [date, count] of counts) if (!busiest || count > busiest.count) busiest = { date, count };
  const named = sources.map((s) => ({ name: (s.label ?? s.id).split(' \u00b7 ')[0], total: s.total ?? s.days.reduce((a, b) => a + b.count, 0) }));
  const from = Date.parse(c.from + 'T00:00:00Z');
  const to = Date.parse(c.to + 'T00:00:00Z');
  const has = (ms: number) => (counts.get(iso(ms)) ?? 0) > 0;
  let active = 0;
  let longest = 0;
  let run = 0;
  for (let ms = from; ms <= to; ms += DAY) {
    if (has(ms)) {
      active++;
      longest = Math.max(longest, ++run);
    } else run = 0;
  }
  let current = 0;
  for (let ms = has(to) ? to : to - DAY; ms >= from && has(ms); ms -= DAY) current++;
  return { total: named.reduce((a, b) => a + b.total, 0), sources: named, counts, to, busiest, active, longest, current };
}

export const dayLabel = (date: string) => {
  const dt = new Date(date + 'T00:00:00Z');
  return MONTHS[dt.getUTCMonth()] + ' ' + dt.getUTCDate() + ', ' + dt.getUTCFullYear();
};

/** Mix a #rrggbb color toward black by f (0..1). */
function shade(hex: string, f: number): string {
  const v = parseInt(hex.slice(1), 16);
  const c = [v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.round(x * (1 - f)));
  return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
}

type P = [number, number];
const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];

/**
 * The block shapes, each defined once and placed with <use>: a day is about
 * 40 bytes of markup. Blocks are boxes in a fixed axonometric view: weeks run
 * right and slightly up, days come toward the viewer, so a block shows its
 * top, its front and a sliver of its right side.
 */
class Blocks {
  private ids = new Map<string, string>();
  constructor(private s: Svg, private U: P, private V: P, private k: number) {}

  /** Footprint corners from the block's back-left corner: back-left, back-right, front-right, front-left. */
  corners(): P[] {
    const { U, V, k } = this;
    const o: P = [0, 0];
    return [o, add(o, U, k), add(add(o, U, k), V, k), add(o, V, k)];
  }

  id(level: number, h: number): string {
    const key = level + '/' + h;
    let id = this.ids.get(key);
    if (id) return id;
    id = this.s.id('b');
    this.ids.set(key, id);
    const t = this.s.t;
    const [a, b, c, d] = this.corners();
    const up = (p: P): P => [p[0], p[1] - h];
    const path = (pts: P[]) => 'M' + pts.map((p) => n(p[0]) + ' ' + n(p[1])).join('L') + 'Z';
    const color = t.cal[level];
    const dark = t.id === 'dark';
    const parts = [h > 0 ? '<path d="' + path([d, c, up(c), up(d)]) + '" fill="' + shade(color, dark ? 0.3 : 0.14) + '"/>' + '<path d="' + path([b, c, up(c), up(b)]) + '" fill="' + shade(color, dark ? 0.5 : 0.3) + '"/>' : '', '<path d="' + path([a, b, c, d].map(up)) + '" fill="' + color + '"/>'];
    this.s.def('<g id="' + id + '">' + parts.join('') + '</g>');
    return id;
  }
}

/** Last 30 days by public repo; null when there is nothing to show. */
function focusOf(d: Data) {
  const f = d.focus;
  if (!f?.repos.length) return null;
  const from = Date.parse(f.from + 'T00:00:00Z');
  const to = Date.parse(f.to + 'T00:00:00Z');
  const span = Math.round((to - from) / DAY) + 1;
  const rows = f.repos.slice(0, 6).map((r) => {
    const byDay = new Map(r.days.map((x) => [x.date, x.count]));
    return { name: r.name.replace(/^suenot\//, ''), commits: r.commits, days: Array.from({ length: span }, (_, i) => byDay.get(iso(from + i * DAY)) ?? 0) };
  });
  return { rows, total: f.repos.reduce((a, r) => a + r.commits, 0), repos: f.repos.length };
}

export const activity: Draw = (d: Data, t: Theme, phone: boolean) => {
  const a = activityOf(d)!;
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const weeks = phone ? 26 : 53;
  const label = 'contributions in the last year';
  const s = new Svg(W, 0, t, '');
  s.frame();
  const headH = sectionHead(s, d, 'activity', phone);

  // Totals: the year on the left, per source on the right (under it on a phone).
  const bigSize = phone ? 34 : 40;
  const ty = headH + (phone ? 34 : 44);
  const big = odometer(s, 'display', bigSize, PAD, ty, fmt(a.total), 0.4);
  s.add(big.svg);
  s.add(s.text('mono', 11, phone ? PAD : PAD + big.width + 14, phone ? ty + 24 : ty, label.toUpperCase(), { fill: t.muted, tracking: 0.06, style: anim('fade', 0.5, 0.7) }));
  a.sources.forEach((src, i) => {
    const y = phone ? ty + 46 + i * 18 : ty - 18 + i * 18;
    s.add(s.text('mono', 11, phone ? PAD : W - PAD, y, src.name.toUpperCase() + '  ' + fmt(src.total), { fill: t.ink2, anchor: phone ? 'start' : 'end', tracking: 0.04, style: anim('fade', 0.5, 0.8 + i * 0.08) }));
  });
  const cityTop = phone ? ty + 46 + a.sources.length * 18 + 8 : ty + 22;

  // The city. Sunday-first weeks; the last column holds today.
  const endSunday = a.to - new Date(a.to).getUTCDay() * DAY;
  const start = endSunday - (weeks - 1) * 7 * DAY;
  const U: P = phone ? [12.8, -2.2] : [13.7, -2.35];
  const V: P = phone ? [-3.7, 5.1] : [-4.3, 5.7];
  const K = 0.74;
  const maxH = phone ? 72 : 104;
  const blocks = new Blocks(s, U, V, K);
  let top: { date: string; count: number; w: number; dd: number } | null = null;
  const nonzero: number[] = [];
  for (let w = 0; w < weeks; w++) {
    for (let dd = 0; dd < 7; dd++) {
      const ms = start + (w * 7 + dd) * DAY;
      if (ms > a.to) break;
      const c = a.counts.get(iso(ms)) ?? 0;
      if (c > 0) nonzero.push(c);
      if (c > 0 && (!top || c > top.count)) top = { date: iso(ms), count: c, w, dd };
    }
  }
  nonzero.sort((x, y) => x - y);
  const q = (p: number) => nonzero[Math.min(nonzero.length - 1, Math.floor(p * nonzero.length))] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const level = (c: number) => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);
  const peak = top?.count ?? 1;
  // Square-root heights keep ordinary days readable next to the peak; 2 px steps let blocks share shapes.
  const height = (c: number) => (c <= 0 ? 0 : Math.max(2, Math.round((2 + (maxH - 2) * Math.sqrt(c / peak)) / 2) * 2));

  // Place in local coordinates first, then fit the whole city into the tile.
  const [, cb, cc, cd] = blocks.corners();
  type Cell = { w: number; dd: number; c: number; p: P };
  const cells: Cell[] = [];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const fit = (p: P) => {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  };
  for (let w = 0; w < weeks; w++) {
    for (let dd = 0; dd < 7; dd++) {
      const ms = start + (w * 7 + dd) * DAY;
      if (ms > a.to) break;
      const c = a.counts.get(iso(ms)) ?? 0;
      const p = add(add([0, 0], U, w), V, dd);
      cells.push({ w, dd, c, p });
      const h = height(c);
      for (const corner of [[0, 0] as P, cb, cc, cd]) fit(add(p, corner)), fit([p[0] + corner[0], p[1] + corner[1] - h]);
    }
  }
  // Room above the busiest block for its label.
  const tagH = 34;
  if (top) {
    const p = add(add([0, 0], U, top.w), V, top.dd);
    fit([p[0], p[1] - height(top.count) - tagH]);
  }
  const ox = Math.round((W - (maxX - minX)) / 2 - minX);
  const oy = Math.round(cityTop - minY);
  const at = (p: P): P => [p[0] + ox, p[1] + oy];

  const reveal = 0.7;
  const colDur = phone ? 0.05 : 0.026;
  // Each block sits in a translated group and grows from its own origin, its
  // back corner on the ground. x/y on <use> would be simpler, but engines
  // disagree on where a scaled <use> with x/y grows from (Firefox: the tile's top).
  s.style('.cb use{animation:rise .6s cubic-bezier(.23,1,.32,1) var(--d) both}@keyframes rise{from{transform:scaleY(0)}}');
  const cols: string[] = [];
  let col: string[] = [];
  let colW = 0;
  const flush = () => {
    if (col.length) cols.push('<g style="--d:' + n(reveal + colW * colDur) + 's">' + col.join('') + '</g>');
    col = [];
  };
  for (const cell of cells) {
    if (cell.w !== colW) {
      flush();
      colW = cell.w;
    }
    const [x, y] = at(cell.p);
    col.push('<g transform="translate(' + n1(x) + ' ' + n1(y) + ')"><use href="#' + blocks.id(level(cell.c), height(cell.c)) + '"/></g>');
  }
  flush();
  s.add('<g class="cb">' + cols.join('') + '</g>');

  // Months along the front edge.
  const months: string[] = [];
  let lastW = -9;
  for (let w = 0; w < weeks; w++) {
    for (let dd = 0; dd < 7; dd++) {
      const ms = start + (w * 7 + dd) * DAY;
      if (ms > a.to) break;
      const dt = new Date(ms);
      if (dt.getUTCDate() === 1 && w - lastW >= 3) {
        const [x, y] = at(add(add([0, 0], U, w), V, 7));
        months.push(s.text('mono', 10, x, y + 14, MONTHS[dt.getUTCMonth()].toUpperCase(), { fill: t.muted, tracking: 0.04 }));
        lastW = w;
      }
    }
  }
  s.add('<g style="' + anim('fade', 0.5, reveal) + '">' + months.join('') + '</g>');

  // One playhead crosses with the wave.
  const sweep = weeks * colDur;
  const x0 = Math.round(minX + ox);
  const x1 = Math.round(maxX + ox);
  const y0 = Math.round(minY + oy);
  const y1 = Math.round(maxY + oy);
  const ph = s.id('ph');
  s.style('.' + ph + '{opacity:0;animation:' + ph + ' ' + n(sweep + 0.3) + 's linear ' + n(reveal) + 's both}@keyframes ' + ph + '{0%{opacity:1;transform:translateX(0)}' + n((sweep / (sweep + 0.3)) * 100) + '%{opacity:1;transform:translateX(' + (x1 - x0) + 'px)}100%{opacity:0;transform:translateX(' + (x1 - x0) + 'px)}}');
  s.add('<g class="' + ph + '"><rect x="' + (x0 - 18) + '" y="' + y0 + '" width="18" height="' + (y1 - y0) + '" fill="' + t.accent + '" opacity=".1"/><rect x="' + (x0 - 1) + '" y="' + y0 + '" width="1.5" height="' + (y1 - y0) + '" fill="' + t.accent + '"/></g>');

  // A beacon on the busiest day, with its date; it lights after the wave and keeps blinking.
  const after = reveal + sweep + 0.15;
  if (top) {
    const p = at(add(add([0, 0], U, top.w), V, top.dd));
    const h = height(top.count);
    const cx = p[0] + (cb[0] + cd[0]) / 2;
    const cy = p[1] + (cb[1] + cd[1]) / 2 - h;
    const k = s.id('bc');
    s.style('.' + k + '{transform-box:fill-box;transform-origin:center;animation:' + k + ' 2.4s cubic-bezier(.23,1,.32,1) ' + n(after + 0.4) + 's infinite}@keyframes ' + k + '{0%{opacity:.6;transform:scale(1)}70%,100%{opacity:0;transform:scale(3.2)}}');
    const tag = (fmt(top.count) + ' on ' + dayLabel(top.date)).toUpperCase();
    const tagRight = cx + 8 + measure('mono', tag, 10, 0.04) > W - PAD;
    s.add(
      '<g style="' + anim('fade', 0.5, after) + '">' +
        '<path d="M' + n(cx) + ' ' + n(cy - 4) + 'V' + n(cy - tagH + 8) + '" stroke="' + t.ink2 + '" stroke-dasharray="2 2"/>' +
        '<circle class="' + k + '" cx="' + n(cx) + '" cy="' + n(cy) + '" r="3" fill="' + t.signal + '" opacity="0"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="3" fill="' + t.signal + '"/>' +
        s.text('mono', 10, tagRight ? cx - 6 : cx + 6, cy - tagH + 12, tag, { fill: t.ink, anchor: tagRight ? 'end' : 'start', tracking: 0.04 }) +
      '</g>',
    );
  }

  // Under the city: how steady the year was on the left, the legend on the right.
  const fy = y1 + (phone ? 40 : 44);
  const facts = [
    [fmt(a.active), 'active days'],
    [fmt(a.longest), 'longest streak'],
    [fmt(a.current), 'current streak'],
  ];
  const factW = phone ? (W - 2 * PAD) / 3 : 150;
  s.add(
    '<g style="' + anim('up', 0.6, after + 0.1) + '">' +
      facts.map(([v, l], i) => s.text('display', phone ? 22 : 24, PAD + i * factW, fy, v, { tracking: -0.02 }) + s.text('mono', 10, PAD + i * factW, fy + 18, l.toUpperCase(), { fill: t.muted, tracking: 0.06 })).join('') +
    '</g>',
  );
  let bottom = fy + 18;
  if (!phone) {
    // Legend: five blocks from an empty day to a tall one.
    const lh = [0, 6, 12, 20, 30];
    const lw = 18;
    const lx = W - PAD - measure('mono', 'MORE', 10, 0.04) - 10 - 5 * lw;
    const ly = fy + 4;
    const legend = lh.map((h, i) => '<use href="#' + blocks.id(i, h) + '" x="' + n(lx + i * lw + 4) + '" y="' + n(ly - 4) + '"/>').join('');
    s.add('<g style="' + anim('fade', 0.5, after + 0.2) + '">' + s.text('mono', 10, lx - 6, fy + 18, 'LESS', { fill: t.muted, anchor: 'end', tracking: 0.04 }) + legend + s.text('mono', 10, W - PAD, fy + 18, 'MORE', { fill: t.muted, anchor: 'end', tracking: 0.04 }) + '</g>');
  }

  // The last 30 days, by public repo.
  const f = focusOf(d);
  if (f) {
    const fTop = bottom + (phone ? 34 : 40);
    s.add('<path d="M' + PAD + ' ' + n(fTop + 0.5) + 'H' + (W - PAD) + '" stroke="' + t.line + '"/>');
    const ky = fTop + (phone ? 32 : 36);
    const delay = after + 0.3;
    s.add(kicker(s, PAD, ky, 'Last 30 days', delay));
    s.add(s.text('mono', 11, W - PAD, ky, (fmt(f.total) + ' commits in ' + f.repos + ' public repos').toUpperCase(), { fill: t.muted, anchor: 'end', tracking: 0.06, style: anim('fade', 0.5, delay + 0.1) }));
    const peakDay = Math.max(1, ...f.rows.flatMap((r) => r.days));
    const tickW = phone ? 9 : 7;
    const tickGap = phone ? 3.2 : 3;
    const span = f.rows[0].days.length;
    const ticksW = span * tickW + (span - 1) * tickGap;
    const tickH = phone ? 16 : 18;
    const rowH = phone ? 50 : 34;
    let y = ky + (phone ? 40 : 40);
    f.rows.forEach((r, i) => {
      const dl = delay + 0.2 + i * 0.07;
      const tx = phone ? PAD : W - PAD - 54 - ticksW;
      const baseY = phone ? y + 22 : y;
      // One path for the empty days (a hairline each) and one for the bars.
      let empty = '';
      let bars = '';
      r.days.forEach((c, j) => {
        const x = n(tx + j * (tickW + tickGap));
        if (c <= 0) empty += 'M' + x + ' ' + n(baseY - 1) + 'h' + tickW + 'v1h-' + tickW + 'z';
        else {
          const h = Math.max(2, Math.round(tickH * Math.sqrt(c / peakDay)));
          bars += 'M' + x + ' ' + n(baseY) + 'v-' + h + 'h' + tickW + 'v' + h + 'z';
        }
      });
      const ticks = [empty && '<path d="' + empty + '" fill="' + t.line + '"/>', bars && '<path d="' + bars + '" fill="' + t.accent + '"/>'].filter(Boolean);
      s.add(
        '<g style="' + anim('fade', 0.4, dl) + '">' +
          s.text('sansBold', phone ? 14 : 15, PAD, y, r.name) +
          s.text('mono', 12, W - PAD, y, fmt(r.commits), { fill: t.ink2, anchor: 'end' }) +
        '</g>',
        '<g class="fb" style="transform-origin:50% 100%;' + anim('grow', 0.6, dl + 0.1) + '">' + ticks.join('') + '</g>',
      );
      y += rowH;
    });
    s.style('@keyframes grow{from{transform:scaleY(0)}}');
    bottom = y - rowH + (phone ? 22 : 0);
  }
  s.h = Math.round(bottom + (phone ? 30 : 36));
  s.title = d.profile.labels.sections.activity.heading + '. ' + fmt(a.total) + ' ' + label + ' (' + a.sources.map((x) => x.name + ' ' + fmt(x.total)).join(', ') + '), ' + a.active + ' active days, longest streak ' + a.longest + ' days.' + (top ? ' Busiest day ' + dayLabel(top.date) + ', with ' + fmt(top.count) + '.' : '');
  return s;
};
