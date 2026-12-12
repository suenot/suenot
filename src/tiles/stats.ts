/**
 * The four numbers under the hero, as on the site: years in development,
 * years trading, GitHub stars and repos. Digits roll in like an odometer.
 * They are drawn into the hero image, so the top of the README is one file.
 */
import type { Data } from '../data.ts';
import { odometer } from '../odometer.ts';
import { n, type Svg } from '../svg.ts';

export function statsOf(d: Data): { value: string; label: string }[] {
  const { since } = d.profile.person;
  const L = d.profile.labels.stats;
  const out = [
    { value: d.year - since.dev + '+', label: L.dev },
    { value: d.year - since.trading + '+', label: L.trading },
  ];
  if (d.github) out.push({ value: d.github.stars.toLocaleString('en-US'), label: L.stars }, { value: d.github.repos.toLocaleString('en-US'), label: L.repos });
  return out;
}

/** Draws the stats band from y0 down, with a rule on top; returns its bottom. */
export function drawStats(s: Svg, d: Data, y0: number, phone: boolean, delay: number): number {
  const t = s.t;
  const items = statsOf(d);
  const cols = phone ? 2 : items.length;
  const rows = Math.ceil(items.length / cols);
  const W = s.w;
  const cellW = W / cols;
  const cellH = phone ? 104 : 124;
  const size = phone ? 42 : 52;
  const dividers: string[] = ['M0 ' + n(y0 + 0.5) + 'H' + W];
  for (let c = 1; c < cols; c++) dividers.push('M' + n(c * cellW) + ' ' + y0 + 'V' + (y0 + cellH * rows));
  for (let r = 1; r < rows; r++) dividers.push('M0 ' + (y0 + r * cellH) + 'H' + W);
  s.add('<path d="' + dividers.join('') + '" stroke="' + t.line + '"/>');
  items.forEach((item, i) => {
    const x = (i % cols) * cellW + (phone ? 20 : 28);
    const y = y0 + Math.floor(i / cols) * cellH;
    s.add(odometer(s, 'display', size, x, y + (phone ? 60 : 72), item.value, delay + i * 0.09).svg);
    s.add(s.text('mono', phone ? 11 : 12, x, y + (phone ? 84 : 100), item.label.toUpperCase(), { fill: t.muted, tracking: 0.06 }));
  });
  return y0 + cellH * rows;
}
