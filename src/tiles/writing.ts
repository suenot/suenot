/**
 * Latest posts, one linked row each: date, title, the outgoing arrow.
 */
import type { Data, Profile } from '../data.ts';
import { clamp } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, arrow, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

type Post = Profile['posts'][number];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const postDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return MONTHS[m - 1] + ' ' + d + ', ' + y;
};

export const post = (p: Post, i: number): Draw => (_d: Data, t: Theme, phone: boolean) => {
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const delay = 0.2 + i * 0.08;
  const date = postDate(p.date).toUpperCase();
  if (phone) {
    const lines = clamp('sansBold', p.title, 15, W - 2 * PAD - 28, 2);
    const H = 42 + lines.length * 21 + 8;
    const s = new Svg(W, H, t, p.title + ', ' + postDate(p.date));
    s.frame();
    s.add(s.text('mono', 11, PAD, 30, date, { fill: t.muted, tracking: 0.05, style: anim('fade', 0.4, delay) }));
    lines.forEach((l, j) => s.add(s.text('sansBold', 15, PAD, 54 + j * 21, l, { style: anim('up', 0.5, delay + 0.05 + j * 0.04) })));
    s.add(arrow(W - PAD - 10, 21, 10, t.accent, '', anim('stroke', 0.6, delay + 0.25)));
    return s;
  }
  const H = 68;
  const s = new Svg(W, H, t, p.title + ', ' + postDate(p.date));
  s.frame();
  const title = clamp('sansBold', p.title, 17, W - 200 - PAD - 40, 1)[0];
  s.add(
    s.text('mono', 11, PAD, 39, date, { fill: t.muted, tracking: 0.05, style: anim('fade', 0.4, delay) }),
    s.text('sansBold', 17, 200, 40, title, { style: anim('up', 0.5, delay + 0.05) }),
    arrow(W - PAD - 11, 28, 11, t.accent, '', anim('stroke', 0.6, delay + 0.25)),
  );
  return s;
};
