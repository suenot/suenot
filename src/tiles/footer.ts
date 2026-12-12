/**
 * The site's footer: the motto, the giant SUENOT wordmark rising out of its
 * mask with Clawd on the S, and the status strip. It closes the frame.
 */
import { clawd } from '../clawd.ts';
import type { Data } from '../data.ts';
import { measure, positions, vmetrics } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

const TRACK = -0.04;

export const footer: Draw = (d: Data, t: Theme, phone: boolean) => {
  const p = d.profile.person;
  const W = phone ? 440 : 880;
  const PAD = phone ? 22 : 32;
  const word = p.handle.toUpperCase();
  let size = 300;
  while (measure('display', word, size, TRACK) > W - 2 * PAD) size -= 1;
  const { cap } = vmetrics('display', size);
  const px = phone ? 2.5 : 4;
  const mottoY = phone ? 40 : 48;
  const wy = mottoY + 9 * px + (phone ? 34 : 44) + cap;
  const stripY = wy + (phone ? 26 : 34);
  const H = stripY + (phone ? 74 : 56);
  const s = new Svg(W, H, t, p.motto + ' \u00a9 ' + d.year + ' ' + p.name + '. ' + d.profile.labels.available + '.');
  s.frame({ bottom: true });

  s.add(s.text('mono', phone ? 12 : 13, PAD, mottoY, p.motto, { fill: t.ink2, style: anim('fade', 0.5, 0.1) }));

  // The wordmark, letter by letter.
  const xs = positions('display', word, size, TRACK);
  const clip = s.id('w');
  s.def('<clipPath id="' + clip + '"><rect x="0" y="' + n(wy - cap - 4) + '" width="' + W + '" height="' + n(cap + 8) + '"/></clipPath>');
  s.style('@keyframes wr{from{transform:translateY(' + n(cap + 10) + 'px)}}');
  const letters = [...word].map((ch, i) => s.text('display', size, PAD + xs[i], wy, ch, { style: anim('wr', 0.9, 0.2 + i * 0.06) }));
  s.add('<g clip-path="url(#' + clip + ')">' + letters.join('') + '</g>');
  // Clawd on the S.
  const sW = xs[1] - xs[0];
  s.add(clawd(s, PAD + sW * 0.48, wy - cap, px, 0.85, 8));

  // Status strip.
  s.add('<path d="M0 ' + n(stripY + 0.5) + 'H' + W + '" stroke="' + t.line + '"/>');
  const k = s.id('av');
  s.style('.' + k + '{transform-box:fill-box;transform-origin:center;animation:' + k + ' 2.4s cubic-bezier(.23,1,.32,1) 1.2s infinite}@keyframes ' + k + '{0%{opacity:.55;transform:scale(1)}70%,100%{opacity:0;transform:scale(2.8)}}');
  const ay = stripY + (phone ? 30 : 33);
  const avail = '<circle class="' + k + '" cx="' + (PAD + 4) + '" cy="' + n(ay - 4) + '" r="3.5" fill="' + t.accent + '" opacity="0"/><circle cx="' + (PAD + 4) + '" cy="' + n(ay - 4) + '" r="3.5" fill="' + t.accent + '"/>' + s.text('mono', 12, PAD + 16, ay, d.profile.labels.available, { fill: t.ink2 });
  const copy = '\u00a9 ' + d.year + ' ' + p.name + '  \u00b7  profile v' + d.version;
  s.add('<g style="' + anim('fade', 0.5, 0.9) + '">' + avail + (phone ? s.text('mono', 11, PAD, ay + 24, copy, { fill: t.muted }) : s.text('mono', 12, W - PAD, ay, copy, { fill: t.muted, anchor: 'end' })) + '</g>');
  return s;
};
