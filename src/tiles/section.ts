/**
 * A section head as on the site: the accent tick and kicker, the heading
 * with a HUD scan sweeping it, the intro beside it (under it on a phone).
 * sectionHead() draws it into any tile, so a section can share one image
 * (and one set of fonts) with its content.
 */
import type { Data, Profile } from '../data.ts';
import { measure, vmetrics, wrap } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, kicker, scan, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

export type SectionKey = keyof Profile['labels']['sections'];

/** Draws the head at the top of `s` and returns its height. */
export function sectionHead(s: Svg, d: Data, key: SectionKey, phone: boolean): number {
  const sec = d.profile.labels.sections[key];
  const W = s.w;
  const PAD = phone ? 22 : 32;
  const size = phone ? 32 : 44;
  const { cap } = vmetrics('display', size);
  const kickY = phone ? 38 : 46;
  const hy = kickY + (phone ? 22 : 28) + cap;
  const introSize = phone ? 14 : 15;
  const lh = phone ? 20 : 22;
  let lines: string[] = [];
  let ix = PAD;
  let iy = 0;
  if (sec.intro) {
    if (phone) {
      lines = wrap('sans', sec.intro, introSize, W - 2 * PAD);
      iy = hy + 30;
    } else {
      ix = Math.max(540, PAD + measure('display', sec.heading, size, -0.035) + 48);
      lines = wrap('sans', sec.intro, introSize, W - PAD - ix);
      iy = hy - (lines.length - 1) * lh;
    }
  }
  s.add(kicker(s, PAD, kickY, sec.eyebrow, 0.1));
  s.add(s.text('display', size, PAD, hy, sec.heading, { tracking: -0.035, style: anim('up', 0.7, 0.2) }));
  s.add(scan(s, PAD, W - 2 * PAD, hy - cap - 14, hy + 12, 0.3, 0.9));
  lines.forEach((line, i) => s.add(s.text('sans', introSize, ix, iy + i * lh, line, { fill: s.t.muted, style: anim('up', 0.6, 0.45 + i * 0.06) })));
  return Math.round(phone && lines.length ? iy + (lines.length - 1) * lh + 28 : hy + (phone ? 26 : 32));
}

export const section = (key: SectionKey): Draw => (d: Data, t: Theme, phone: boolean) => {
  const sec = d.profile.labels.sections[key];
  const s = new Svg(phone ? 440 : 880, 0, t, sec.heading + (sec.intro ? '. ' + sec.intro : ''));
  s.frame();
  s.h = sectionHead(s, d, key, phone);
  return s;
};
