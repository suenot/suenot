/**
 * The tech section, one image: the section head, the languages of the public
 * repos as one bar, then the stack, one row per category: the category in
 * mono on the left, the tools flowing beside it with their brand colors.
 */
import type { Data } from '../data.ts';
import { measure } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';
import { sectionHead } from './section.ts';

export const LANGUAGES_LABEL = 'Code on GitHub';

/** Share of each language, in whole percents that add up to 100. */
export function languagesOf(d: Data): { name: string; color: string; pct: number }[] {
  const langs = d.github?.languages ?? [];
  const total = langs.reduce((a, l) => a + l.bytes, 0);
  if (!total) return [];
  // Largest remainder, so the shown numbers sum to exactly 100.
  const raw = langs.map((l) => (l.bytes / total) * 100);
  const pct = raw.map(Math.floor);
  let left = 100 - pct.reduce((a, b) => a + b, 0);
  for (const i of raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).map((x) => x[1])) {
    if (left-- <= 0) break;
    pct[i]++;
  }
  return langs.map((l, i) => ({ name: l.name, color: l.color ?? '', pct: pct[i] })).filter((l) => l.pct > 0);
}

export const stack: Draw = (d: Data, t: Theme, phone: boolean) => {
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const labelW = phone ? 0 : 190;
  const left = PAD + labelW;
  const right = W - PAD;
  const lh = phone ? 24 : 26;
  const gap = phone ? 16 : 20;
  const s = new Svg(W, 0, t, '');
  s.frame();
  let y = sectionHead(s, d, 'tech', phone);

  // Languages: one bar that fills left to right, then the legend.
  const langs = languagesOf(d);
  if (langs.length) {
    const top = y;
    s.add('<path d="M' + PAD + ' ' + n(top + 0.5) + 'H' + (W - PAD) + '" stroke="' + t.line + '"/>');
    const barY = top + (phone ? 34 : 14);
    const barH = 8;
    const barW = right - left;
    const delay = 0.5;
    const parts: string[] = [s.text('mono', 11, PAD, top + (phone ? 22 : 21), LANGUAGES_LABEL.toUpperCase(), { fill: t.muted, tracking: 0.06, style: anim('fade', 0.5, delay) })];
    let x = left;
    const segs: string[] = [];
    langs.forEach((l, i) => {
      const w = i === langs.length - 1 ? left + barW - x : Math.round((barW * l.pct) / 100);
      segs.push('<rect x="' + n(x) + '" y="' + barY + '" width="' + n(Math.max(0, w - 2)) + '" height="' + barH + '" fill="' + (l.color || t.muted) + '"/>');
      x += w;
    });
    parts.push('<g class="fb" style="transform-origin:left;' + anim('drawx', 1.1, delay + 0.1, 'cubic-bezier(.77,0,.175,1)') + '">' + segs.join('') + '</g>');
    // Legend chips, wrapping like the stack rows.
    let cx = left;
    let cy = barY + barH + (phone ? 24 : 26);
    const size = phone ? 13 : 14;
    langs.forEach((l, i) => {
      const pct = l.pct + '%';
      const w = 15 + measure('sans', l.name, size) + 7 + measure('mono', pct, 12);
      if (cx + w > right && cx > left) {
        cx = left;
        cy += lh;
      }
      parts.push(
        '<g style="' + anim('fade', 0.4, delay + 0.4 + i * 0.06) + '">' +
          '<rect x="' + n(cx) + '" y="' + n(cy - 9) + '" width="9" height="9" rx="2" fill="' + (l.color || t.muted) + '"/>' +
          s.text('sans', size, cx + 15, cy, l.name, { fill: t.ink2 }) +
          s.text('mono', 12, cx + 15 + measure('sans', l.name, size) + 7, cy, pct, { fill: t.muted }) +
        '</g>',
      );
      cx += w + gap;
    });
    s.add(...parts);
    y = cy + (phone ? 16 : 17);
  }

  // The stack. Lay out first, then draw.
  type Chip = { x: number; y: number; name: string; color: string; primary: boolean };
  const rows: { label: string; y: number; chips: Chip[] }[] = [];
  for (const cat of d.profile.tech) {
    const face = cat.primary ? 'sansBold' : 'sans';
    const size = cat.primary ? (phone ? 14 : 15) : phone ? 13 : 14;
    const top = y;
    let cy = y + (phone ? 40 : 21);
    let cx = left;
    const chips: Chip[] = [];
    for (const it of cat.items) {
      const w = 15 + measure(face, it.name, size);
      if (cx + w > right && cx > left) {
        cx = left;
        cy += lh;
      }
      chips.push({ x: cx, y: cy, name: it.name, color: it.color, primary: cat.primary });
      cx += w + gap;
    }
    rows.push({ label: cat.name, y: top, chips });
    y = cy + (phone ? 16 : 17);
  }
  rows.forEach((row, r) => {
    const delay = 0.7 + r * 0.07;
    const parts: string[] = [];
    parts.push('<path d="M' + PAD + ' ' + n(row.y + 0.5) + 'H' + (W - PAD) + '" stroke="' + t.line + '"/>');
    parts.push(s.text('mono', 11, PAD, row.y + (phone ? 22 : 21), row.label.toUpperCase(), { fill: t.muted, tracking: 0.06 }));
    for (const c of row.chips) {
      const size = c.primary ? (phone ? 14 : 15) : phone ? 13 : 14;
      parts.push(
        '<rect x="' + c.x + '" y="' + n(c.y - 9) + '" width="9" height="9" rx="2" fill="' + c.color + '"/>',
        '<rect x="' + (c.x + 0.5) + '" y="' + n(c.y - 8.5) + '" width="8" height="8" rx="1.5" fill="none" stroke="' + t.line + '"/>',
        s.text(c.primary ? 'sansBold' : 'sans', size, c.x + 15, c.y, c.name, { fill: c.primary ? t.ink : t.ink2 }),
      );
    }
    s.add('<g style="' + anim('up', 0.6, delay) + '">' + parts.join('') + '</g>');
  });
  s.h = Math.round(y + (phone ? 6 : 8));
  const sec = d.profile.labels.sections.tech;
  s.title = sec.heading + '. ' + (langs.length ? LANGUAGES_LABEL + ': ' + langs.map((l) => l.name + ' ' + l.pct + '%').join(', ') + '. ' : '') + d.profile.tech.map((c) => c.name + ': ' + c.items.map((i) => i.name).join(', ')).join('. ');
  return s;
};
