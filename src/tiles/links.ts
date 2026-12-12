/**
 * The contact row: five cards side by side, each a link. The arrow draws
 * itself in, as on the site's contact list.
 */
import type { Channel, Data } from '../data.ts';
import { measure } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, arrow, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

/** The site first, then the channels people actually write to. */
export function linksOf(d: Data): Channel[] {
  const by = (name: string) => d.profile.links.find((l) => l.name === name);
  const site: Channel = { name: 'Site', handle: new URL(d.profile.site).host.replace(/^www\./, ''), url: d.profile.site };
  return [site, by('Telegram'), by('LinkedIn'), by('Email'), by('Habr')].filter((c): c is Channel => !!c);
}

export const link = (ch: Channel, i: number, last: boolean): Draw => (_d: Data, t: Theme, phone: boolean) => {
  const W = phone ? 88 : 176;
  const H = phone ? 80 : 96;
  const P = phone ? 12 : 18;
  const delay = 0.2 + i * 0.07;
  const s = new Svg(W, H, t, ch.name + ': ' + ch.handle);
  s.frame({ right: last });
  const labelSize = phone ? 10 : 11;
  // A phone card is too narrow for both lines, so it keeps only the name.
  if (!phone) s.add(s.text('mono', labelSize, P, P + labelSize, ch.name.toUpperCase(), { fill: t.muted, tracking: 0.06, style: anim('fade', 0.4, delay) }));
  // The handle as large as fits; on a phone the card is too narrow for it, so the name leads.
  const main = phone ? ch.name : ch.handle;
  let size = phone ? 13 : 15;
  while (size > 10 && measure('sansBold', main, size) > W - 2 * P) size -= 0.5;
  s.add(s.text('sansBold', size, P, H - P, main, { style: anim('up', 0.5, delay + 0.05) }));
  const a = phone ? 9 : 10;
  s.add(arrow(W - P - a, P + 1, a, t.accent, '', anim('stroke', 0.6, delay + 0.25)));
  return s;
};
