/**
 * The four numbers under the hero, as on the site: years in development,
 * years trading, GitHub stars and repos. Digits roll in like an odometer.
 */
import type { Data } from '../data.ts';
import { odometer } from '../odometer.ts';
import { n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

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

export function stats(d: Data, t: Theme, phone: boolean): Svg {
  const items = statsOf(d);
  const cols = phone ? 2 : items.length;
  const rows = Math.ceil(items.length / cols);
  const W = phone ? 440 : 880;
  const cellW = W / cols;
  const cellH = phone ? 104 : 124;
  const size = phone ? 42 : 52;
  const s = new Svg(W, cellH * rows, t, items.map((i) => i.value + ' ' + i.label).join(', '));
  s.frame();
  const dividers: string[] = [];
  for (let c = 1; c < cols; c++) dividers.push('M' + n(c * cellW) + ' 0V' + cellH * rows);
  for (let r = 1; r < rows; r++) dividers.push('M0 ' + r * cellH + 'H' + W);
  s.add('<path d="' + dividers.join('') + '" stroke="' + t.line + '"/>');
  items.forEach((item, i) => {
    const x = (i % cols) * cellW + (phone ? 20 : 28);
    const y = Math.floor(i / cols) * cellH;
    s.add(odometer(s, 'display', size, x, y + (phone ? 60 : 72), item.value, 0.3 + i * 0.09).svg);
    s.add(s.text('mono', phone ? 11 : 12, x, y + (phone ? 84 : 100), item.label.toUpperCase(), { fill: t.muted, tracking: 0.06 }));
  });
  return s;
}
