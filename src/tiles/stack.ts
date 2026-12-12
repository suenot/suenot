/**
 * The tech stack, one row per category: the category in mono on the left,
 * the tools flowing beside it with their brand colors.
 */
import type { Data } from '../data.ts';
import { measure } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

export const stack: Draw = (d: Data, t: Theme, phone: boolean) => {
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const labelW = phone ? 0 : 190;
  const left = PAD + labelW;
  const right = W - PAD;
  const lh = phone ? 24 : 26;
  const gap = phone ? 16 : 20;

  // Lay out first, then size the tile.
  type Chip = { x: number; y: number; name: string; color: string; primary: boolean };
  const rows: { label: string; y: number; chips: Chip[]; bottom: number }[] = [];
  let y = phone ? 18 : 24;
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
    rows.push({ label: cat.name, y: top, chips, bottom: cy + (phone ? 16 : 17) });
    y = cy + (phone ? 16 : 17);
  }
  const H = Math.round(y + (phone ? 6 : 8));
  const s = new Svg(W, H, t, d.profile.tech.map((c) => c.name + ': ' + c.items.map((i) => i.name).join(', ')).join('. '));
  s.frame();
  rows.forEach((row, r) => {
    const delay = 0.15 + r * 0.07;
    const parts: string[] = [];
    if (r > 0) parts.push('<path d="M' + PAD + ' ' + n(row.y + 0.5) + 'H' + (W - PAD) + '" stroke="' + t.line + '"/>');
    parts.push(s.text('mono', 11, PAD, row.y + (phone ? 22 : 21) - (phone ? 0 : 0), row.label.toUpperCase(), { fill: t.muted, tracking: 0.06 }));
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
  return s;
};
