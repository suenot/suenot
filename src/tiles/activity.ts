/**
 * The last year of commits from GitHub and GitLab, as on the site: totals
 * roll in, the calendar is drawn column by column behind one playhead, and
 * a reticle locks onto the busiest day.
 */
import type { Data } from '../data.ts';
import { measure } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { odometer } from '../odometer.ts';
import { anim, n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const fmt = (v: number) => v.toLocaleString('en-US');

export interface Activity {
  total: number;
  sources: { name: string; total: number }[];
  counts: Map<string, number>;
  to: number;
  busiest: { date: string; count: number } | null;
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
  return { total: named.reduce((a, b) => a + b.total, 0), sources: named, counts, to: Date.parse(c.to + 'T00:00:00Z'), busiest };
}

export const dayLabel = (date: string) => {
  const dt = new Date(date + 'T00:00:00Z');
  return MONTHS[dt.getUTCMonth()] + ' ' + dt.getUTCDate() + ', ' + dt.getUTCFullYear();
};

export const activity: Draw = (d: Data, t: Theme, phone: boolean) => {
  const a = activityOf(d)!;
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const weeks = phone ? 26 : 53;
  const cell = 12;
  const step = 15;
  const gridW = weeks * step - (step - cell);
  const x0 = Math.round((W - gridW) / 2);

  // Totals row.
  const bigSize = phone ? 34 : 40;
  const ty = phone ? 58 : 66;
  const label = 'contributions in the last year';
  // Grid geometry: Sunday-first weeks, the last column holds the last day.
  const endSunday = a.to - new Date(a.to).getUTCDay() * DAY;
  const start = endSunday - (weeks - 1) * 7 * DAY;
  // The busiest day among those shown (a phone shows half a year).
  let top: { date: string; count: number } | null = null;
  for (const [date, count] of a.counts) if (Date.parse(date + 'T00:00:00Z') >= start && (!top || count > top.count)) top = { date, count };
  const busiest = top ? 'busiest day ' + dayLabel(top.date) + ' · ' + fmt(top.count) : '';
  const gy = ty + (phone ? 58 + 18 * a.sources.length : 62); // top of the grid (month labels sit above)
  const H = gy + 7 * step + (phone ? 44 : 46);
  const s = new Svg(W, H, t, fmt(a.total) + ' ' + label + ': ' + a.sources.map((x) => x.name + ' ' + fmt(x.total)).join(', ') + (top ? '. Busiest day ' + dayLabel(top.date) + ', with ' + fmt(top.count) + '.' : '.'));
  s.frame();
  const big = odometer(s, 'display', bigSize, x0, ty, fmt(a.total), 0.3);
  s.add(big.svg);
  s.add(s.text('mono', 11, x0 + big.width + 14, ty, label.toUpperCase(), { fill: t.muted, tracking: 0.06, style: anim('fade', 0.5, 0.6) }));
  // Per source: right-aligned on desktop, listed under the total on a phone.
  a.sources.forEach((src, i) => {
    const y = phone ? ty + 30 + i * 18 : ty - 18 + i * 18;
    const x = phone ? x0 : x0 + gridW;
    const anchor = phone ? 'start' : 'end';
    const line = phone ? src.name.toUpperCase() + '  ' + fmt(src.total) : src.name.toUpperCase() + '  ' + fmt(src.total);
    s.add(s.text('mono', 11, x, y, line, { fill: t.ink2, anchor, tracking: 0.04, style: anim('fade', 0.5, 0.7 + i * 0.08) }));
  });

  const nonzero = [...a.counts.entries()].filter(([date, c]) => c > 0 && Date.parse(date + 'T00:00:00Z') >= start).map(([, c]) => c).sort((x, y) => x - y);
  const q = (p: number) => nonzero[Math.min(nonzero.length - 1, Math.floor(p * nonzero.length))] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const level = (c: number) => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);

  const colDur = phone ? 0.034 : 0.022;
  const reveal = 0.55;
  const cols: string[] = [];
  const months: string[] = [];
  let lastMonthCol = -9;
  let busiestXY: [number, number] | null = null;
  for (let col = 0; col < weeks; col++) {
    const cx = x0 + col * step;
    const rects: string[] = [];
    for (let row = 0; row < 7; row++) {
      const ms = start + (col * 7 + row) * DAY;
      if (ms > a.to) break;
      const date = iso(ms);
      const c = a.counts.get(date) ?? 0;
      rects.push('<rect x="' + cx + '" y="' + (gy + row * step) + '" width="' + cell + '" height="' + cell + '" rx="2" fill="' + t.cal[level(c)] + '"/>');
      if (top && date === top.date) busiestXY = [cx, gy + row * step];
      const dt = new Date(ms);
      if (dt.getUTCDate() === 1 && col - lastMonthCol >= 3) {
        months.push(s.text('mono', 10, cx, gy - 10, MONTHS[dt.getUTCMonth()].toUpperCase(), { fill: t.muted, tracking: 0.04 }));
        lastMonthCol = col;
      }
    }
    cols.push('<g style="' + anim('col', 0.45, reveal + col * colDur) + '">' + rects.join('') + '</g>');
  }
  s.style('@keyframes col{from{opacity:0;transform:translateY(6px)}}');
  s.add('<g style="' + anim('fade', 0.5, reveal) + '">' + months.join('') + '</g>', ...cols);

  // The playhead crosses once, in step with the columns.
  const sweep = weeks * colDur;
  const ph = s.id('ph');
  s.style('.' + ph + '{opacity:0;animation:' + ph + ' ' + n(sweep + 0.3) + 's linear ' + n(reveal) + 's both}@keyframes ' + ph + '{0%{opacity:1;transform:translateX(0)}' + n((sweep / (sweep + 0.3)) * 100) + '%{opacity:1;transform:translateX(' + gridW + 'px)}100%{opacity:0;transform:translateX(' + gridW + 'px)}}');
  s.add('<g class="' + ph + '"><rect x="' + (x0 - 18) + '" y="' + (gy - 6) + '" width="18" height="' + (7 * step + 6) + '" fill="' + t.accent + '" opacity=".12"/><rect x="' + (x0 - 1) + '" y="' + (gy - 6) + '" width="1.5" height="' + (7 * step + 6) + '" fill="' + t.accent + '"/></g>');

  // Reticle on the busiest day, after the sweep; it stays.
  if (busiestXY) {
    const [bx, by] = busiestXY;
    const m = 4;
    const Lb = 5;
    const x1 = bx - m;
    const y1 = by - m;
    const x2 = bx + cell + m;
    const y2 = by + cell + m;
    const dd = 'M' + x1 + ' ' + (y1 + Lb) + 'V' + y1 + 'H' + (x1 + Lb) + 'M' + (x2 - Lb) + ' ' + y1 + 'H' + x2 + 'V' + (y1 + Lb) + 'M' + x2 + ' ' + (y2 - Lb) + 'V' + y2 + 'H' + (x2 - Lb) + 'M' + (x1 + Lb) + ' ' + y2 + 'H' + x1 + 'V' + (y2 - Lb);
    s.style('@keyframes lock{from{opacity:0;transform:scale(2.2)}}');
    s.add('<path d="' + dd + '" stroke="' + t.ink + '" stroke-width="1.5" fill="none" class="fb" style="transform-origin:center;' + anim('lock', 0.5, reveal + sweep + 0.1) + '"/>');
  }

  // Footer line: the busiest day on the left, the legend on the right.
  const fy = gy + 7 * step + (phone ? 24 : 26);
  if (busiest) s.add(s.text('mono', 10, x0, fy, busiest.toUpperCase(), { fill: t.muted, tracking: 0.04, style: anim('fade', 0.5, reveal + sweep + 0.2) }));
  const lx = x0 + gridW - measure('mono', 'MORE', 10, 0.04) - 5 - 5 * step + 3;
  const legend = t.cal.map((c, i) => '<rect x="' + (lx + i * step) + '" y="' + (fy - 10) + '" width="' + cell + '" height="' + cell + '" rx="2" fill="' + c + '"/>').join('');
  s.add('<g style="' + anim('fade', 0.5, reveal + sweep + 0.2) + '">' + s.text('mono', 10, lx - 8, fy, 'LESS', { fill: t.muted, anchor: 'end', tracking: 0.04 }) + legend + s.text('mono', 10, lx + 5 * step + 5, fy, 'MORE', { fill: t.muted, tracking: 0.04 }) + '</g>');
  return s;
};
