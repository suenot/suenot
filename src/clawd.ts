/**
 * Clawd, the pixel critter from the site (src/components/Clawd.astro):
 * 13 x 9 cells, idle and jump frames. He drops onto his spot once, then hops
 * now and then. Without motion he just stands there.
 */
import { CLAWD } from './theme.ts';
import { n, type Svg } from './svg.ts';

const IDLE = ['..#########..', '..#########..', '..##e###e##..', '####e###e####', '#############', '..#########..', '..#########..', '..#.#...#.#..', '..#.#...#.#..'];
const JUMP = ['..#########..', '..#########..', '####e###e####', '####e###e####', '..#########..', '..#########..', '..#########..', '.#..#...#..#.', '#...........#'];
export const CLAWD_W = 13;
export const CLAWD_H = 9;

function runs(frame: string[], hit: (ch: string) => boolean): string {
  let d = '';
  frame.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!hit(row[x])) { x++; continue; }
      let end = x;
      while (end < row.length && hit(row[end])) end++;
      d += 'M' + x + ' ' + y + 'h' + (end - x) + 'v1.04h-' + (end - x) + 'z';
      x = end;
    }
  });
  return d;
}

const pose = (frame: string[]) =>
  '<path d="' + runs(frame, (c) => c === '#' || c === 'e') + '" fill="' + CLAWD.body + '"/><path d="' + runs(frame, (c) => c === 'e') + '" fill="' + CLAWD.eye + '"/>';

/**
 * Clawd with his feet at (cx, bottom), cells of `px`. `land` is when the drop
 * starts (s); `hopEvery` the loop period (s), first hop at land + 2.
 */
export function clawd(s: Svg, cx: number, bottom: number, px: number, land: number, hopEvery = 7): string {
  const k = s.id('c');
  const x = cx - (CLAWD_W * px) / 2;
  const y = bottom - CLAWD_H * px;
  const loop = land + 2.2;
  s.style(
    '.' + k + 'i{animation:' + k + 'ii .6s linear ' + land + 's both,' + k + 'il ' + hopEvery + 's linear ' + loop + 's infinite}',
    '.' + k + 'j{opacity:0;animation:' + k + 'ji .6s linear ' + land + 's both,' + k + 'jl ' + hopEvery + 's linear ' + loop + 's infinite}',
    '.' + k + 'd{animation:' + k + 'd .6s ' + land + 's both}',
    '.' + k + 'h{animation:' + k + 'h ' + hopEvery + 's ' + loop + 's infinite}',
    '@keyframes ' + k + 'ii{0%,69.9%{opacity:0}70%,100%{opacity:1}}',
    '@keyframes ' + k + 'ji{0%,69.9%{opacity:1}70%,100%{opacity:0}}',
    '@keyframes ' + k + 'il{0%,85.9%{opacity:1}86%,93.9%{opacity:0}94%,100%{opacity:1}}',
    '@keyframes ' + k + 'jl{0%,85.9%{opacity:0}86%,93.9%{opacity:1}94%,100%{opacity:0}}',
    '@keyframes ' + k + 'd{0%{opacity:0;transform:translateY(-' + n(px * 30) + 'px);animation-timing-function:cubic-bezier(.55,0,1,.45)}15%{opacity:1}70%{transform:translateY(0);animation-timing-function:cubic-bezier(.23,1,.32,1)}84%{transform:translateY(-' + n(px * 1.5) + 'px)}100%{transform:translateY(0)}}',
    '@keyframes ' + k + 'h{0%,86%{transform:translateY(0);animation-timing-function:cubic-bezier(.23,1,.32,1)}90%{transform:translateY(-' + n(px * 3.5) + 'px);animation-timing-function:cubic-bezier(.55,0,1,.45)}94%,100%{transform:translateY(0)}}',
  );
  return (
    '<g transform="translate(' + n(x) + ' ' + n(y) + ')"><g class="' + k + 'd"><g class="' + k + 'h"><g transform="scale(' + px + ')" shape-rendering="crispEdges">' +
    '<g class="' + k + 'i">' + pose(IDLE) + '</g><g class="' + k + 'j">' + pose(JUMP) + '</g>' +
    '</g></g></g></g>'
  );
}
