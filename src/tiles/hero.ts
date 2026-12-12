/**
 * The header: the site hero as one orchestrated moment. The kicker tick
 * draws, the name rises letter by letter out of a mask, a HUD scan sweeps
 * down it, the title dot pops in and Clawd drops onto it. The stats band
 * closes the image, its digits rolling in as the name settles.
 */
import { clawd } from '../clawd.ts';
import type { Data } from '../data.ts';
import { measure, positions, vmetrics, wrap } from '../fonts.ts';
import { anim, kicker, n, scan, Svg } from '../svg.ts';
import { drawStats, statsOf } from './stats.ts';
import type { Theme } from '../theme.ts';

const TRACK = -0.045;

/** One line of the name, each letter its own element so it can rise on its own. */
function riseLine(s: Svg, word: string, x: number, y: number, size: number, start: number, stagger: number): string {
  const xs = positions('display', word, size, TRACK);
  const { cap, descender } = vmetrics('display', size);
  const clip = s.id('m');
  s.def('<clipPath id="' + clip + '"><rect x="0" y="' + n(y - cap - size * 0.14) + '" width="' + s.w + '" height="' + n(cap + size * 0.14 + descender + 4) + '"/></clipPath>');
  const letters = [...word].map((ch, i) =>
    s.text('display', size, x + xs[i], y, ch, { cls: 'a rs', style: 'animation-delay:' + n(start + i * stagger) + 's' }),
  );
  return '<g clip-path="url(#' + clip + ')">' + letters.join('') + '</g>';
}

export function hero(d: Data, t: Theme, phone: boolean): Svg {
  const p = d.profile.person;
  const [first, ...rest] = p.name.split(' ');
  const last = rest.join(' ');
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const bar = phone ? 44 : 52;

  // The biggest name that leaves room for the dot and Clawd on line two.
  let size = phone ? 84 : 150;
  const line2 = (sz: number) => 0.62 * sz + measure('display', last, sz, TRACK) + 0.22 * sz;
  while (line2(size) > W - 2 * PAD - (phone ? 24 : 40)) size -= 1;
  const { cap } = vmetrics('display', size);

  const kickY = bar + (phone ? 40 : 50);
  const y1 = kickY + (phone ? 26 : 34) + cap;
  const y2 = y1 + 0.92 * size;
  const x2 = PAD + 0.62 * size;

  // Description: beside "Eugen" on desktop, under the name on a phone.
  const descSize = phone ? 15 : 16;
  const lh = phone ? 22 : 24;
  const descX = phone ? PAD : Math.max(PAD + measure('display', first, size, TRACK) + 0.42 * size, 480);
  const descW = phone ? W - 2 * PAD : W - PAD - descX;
  const lines = wrap('sans', p.description, descSize, descW);
  const descTop = phone ? y2 + 0.12 * size + 36 : y1 - (lines.length - 1) * lh;
  const H = Math.round(phone ? descTop + (lines.length - 1) * lh + 34 : y2 + 0.1 * size + 38);

  const s = new Svg(W, H, t, p.name + ': ' + p.tagline + '. ' + p.description + ' ' + p.badge + ' ' + statsOf(d).map((x) => x.value + ' ' + x.label).join(', ') + '.');
  s.frame();
  s.style('@keyframes rs{from{transform:translateY(' + n(cap + size * 0.45) + 'px)}}.rs{animation-name:rs;animation-duration:.95s}');

  // Top bar: the site's mark and address, the tagline on the right.
  s.add(
    '<rect x="' + PAD + '" y="' + n(bar / 2 - 5) + '" width="10" height="10" fill="' + t.accent + '"/>',
    s.text('monoBold', 13, PAD + 20, bar / 2 + 4.5, 'suenot.com'),
    '<path d="M0 ' + n(bar - 0.5) + 'H' + W + '" stroke="' + t.line + '"/>',
  );
  if (!phone) s.add(s.text('mono', 12, W - PAD, bar / 2 + 4, p.tagline, { fill: t.muted, anchor: 'end' }));

  s.add(kicker(s, PAD, kickY, phone ? p.tagline : p.badge, 0.1));

  // The name.
  const stagger = 0.045;
  s.add(riseLine(s, first, PAD, y1, size, 0.25, stagger));
  s.add(riseLine(s, last, x2, y2, size, 0.25 + first.length * stagger + 0.05, stagger));
  s.add(scan(s, PAD, W - 2 * PAD, y1 - cap - 16, y2 + 14, 0.35, 1.15));

  // Title dot, and Clawd on it.
  const dot = 0.15 * size;
  const dotX = x2 + measure('display', last, size, TRACK) + 0.06 * size;
  const dotY = y2 - dot;
  s.add('<rect class="fb" style="transform-origin:center;' + anim('pop', 0.45, 1.2, 'cubic-bezier(.34,1.56,.64,1)') + '" x="' + n(dotX) + '" y="' + n(dotY) + '" width="' + n(dot) + '" height="' + n(dot) + '" fill="' + t.accent + '"/>');
  s.style('@keyframes pop{from{transform:scale(0)}}');
  s.add(clawd(s, dotX + dot / 2, dotY, phone ? 2.5 : 3.5, 1.45));

  // Description lines follow the name.
  lines.forEach((line, i) => s.add(s.text('sans', descSize, descX, descTop + i * lh, line, { fill: t.ink2, style: anim('up', 0.6, 1.0 + i * 0.08) })));
  s.h = drawStats(s, d, H, phone, 0.7);
  return s;
}
