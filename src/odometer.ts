/**
 * Odometer digits: each digit is a strip of 0-9 behind a mask that rolls to
 * its value once. The last digits roll an extra turn, like a real counter.
 * The resting position is the plain number, so reduced motion shows it still.
 *
 * The strip is one <text> with a position per glyph, defined once per tile and
 * size and placed with <use>: thirty <text> elements per digit made the stats
 * tile 30 KB of markup.
 */
import { measure, vmetrics, type Face } from './fonts.ts';
import { n, anim, type Svg } from './svg.ts';

const TURNS = 2;
const strips = new WeakMap<Svg, Map<string, string>>();

/** The id of a 0-9 strip (TURNS + 1 times over), centred in a digit cell of width w. */
function strip(s: Svg, face: Face, size: number, fill: string, w: number, step: number): string {
  let byKey = strips.get(s);
  if (!byKey) strips.set(s, (byKey = new Map()));
  const key = face + size + fill;
  let id = byKey.get(key);
  if (id) return id;
  id = s.id('st');
  byKey.set(key, id);
  const digits = '0123456789'.repeat(TURNS + 1);
  const xs = [...digits].map((d) => (w - measure(face, d, size)) / 2);
  const ys = [...digits].map((_, i) => i * step);
  s.def(s.text(face, size, xs, ys, digits, { fill }).replace('<text ', '<text id="' + id + '" '));
  return id;
}

export function odometer(s: Svg, face: Face, size: number, x: number, y: number, value: string, delay: number, fill = s.t.ink, tracking = -0.03): { svg: string; width: number } {
  const digitW = Math.max(...'0123456789'.split('').map((d) => measure(face, d, size)));
  const { cap } = vmetrics(face, size);
  const step = size * 1.05;
  const chars = [...value];
  const digitsTotal = chars.filter((c) => /[0-9]/.test(c)).length;
  const id = strip(s, face, size, fill, digitW, step);
  const mask = s.id('o');
  let cx = x;
  let digitIndex = 0;
  const parts: string[] = [];
  // Separators (",", "+") do not roll; they sit outside the mask so its fade
  // does not cut a comma's tail.
  const fixed: string[] = [];
  const top = y - cap - size * 0.2;
  const height = cap + size * 0.4;
  for (const ch of chars) {
    if (/[0-9]/.test(ch)) {
      const d = Number(ch);
      const fromRight = digitsTotal - 1 - digitIndex;
      const k = (fromRight === 0 ? TURNS : 1) * 10 + d;
      const g = s.id('od');
      s.style('.' + g + '{transform:translateY(-' + n(k * step) + 'px);animation:' + g + ' 1.5s cubic-bezier(.16,1,.3,1) ' + n(delay + digitIndex * 0.06) + 's both}@keyframes ' + g + '{from{transform:translateY(0)}}');
      parts.push('<g class="' + g + '"><use href="#' + id + '" x="' + n(cx) + '" y="' + n(y) + '"/></g>');
      cx += digitW + tracking * size;
      digitIndex++;
    } else {
      fixed.push(s.text(face, size, cx, y, ch, { fill, style: anim('fade', 0.4, delay + 0.5) }));
      cx += measure(face, ch, size) + tracking * size;
    }
  }
  const g = s.id('og');
  s.def(
    '<linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".22" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>',
    '<mask id="' + mask + '" maskUnits="userSpaceOnUse" x="' + n(x - 4) + '" y="' + n(top) + '" width="' + n(cx - x + 8) + '" height="' + n(height) + '"><rect x="' + n(x - 4) + '" y="' + n(top) + '" width="' + n(cx - x + 8) + '" height="' + n(height) + '" fill="url(#' + g + ')"/></mask>',
  );
  return { svg: '<g mask="url(#' + mask + ')">' + parts.join('') + '</g>' + fixed.join(''), width: cx - x };
}
