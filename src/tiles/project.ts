/**
 * A featured project, two to a row. A HUD reticle cycles through the cards,
 * locking onto one at a time; active projects keep a slow status pulse.
 */
import type { Data, Featured } from '../data.ts';
import { clamp, measure } from '../fonts.ts';
import type { Draw } from '../render.ts';
import { anim, arrow, n, Svg } from '../svg.ts';
import type { Theme } from '../theme.ts';

export function yearsOf(f: Featured, present: string): string {
  if (!f.years?.length) return '';
  const [a, b] = f.years.map((y) => (y === 'now' ? present : String(y)));
  return b ? a + '\u2013' + b : a;
}

/** Corner brackets just inside the card; they snap in, hold, and let go. */
function reticle(s: Svg, W: number, H: number, i: number, total: number): string {
  const k = s.id('r');
  const per = 1.6;
  const cycle = per * total;
  const hold = (per / cycle) * 100;
  s.style(
    '.' + k + '{opacity:0;transform-origin:' + W / 2 + 'px ' + H / 2 + 'px;animation:' + k + ' ' + cycle + 's linear ' + n(1.6 + i * per) + 's infinite}',
    '@keyframes ' + k + '{0%{opacity:0;transform:scale(1.05);animation-timing-function:cubic-bezier(.23,1,.32,1)}' + n(hold * 0.25) + '%{opacity:1;transform:scale(1)}' + n(hold * 0.8) + '%{opacity:1;transform:scale(1)}' + n(hold) + '%,100%{opacity:0;transform:scale(1)}}',
  );
  const m = 7;
  const L = 12;
  const c = s.t.accent;
  const d = 'M' + m + ' ' + (m + L) + 'V' + m + 'H' + (m + L) +
    'M' + (W - m - L) + ' ' + m + 'H' + (W - m) + 'V' + (m + L) +
    'M' + (W - m) + ' ' + (H - m - L) + 'V' + (H - m) + 'H' + (W - m - L) +
    'M' + (m + L) + ' ' + (H - m) + 'H' + m + 'V' + (H - m - L);
  return '<path class="' + k + '" d="' + d + '" stroke="' + c + '" stroke-width="1.5" fill="none"/>';
}

function statusDot(s: Svg, x: number, y: number, status: string): string {
  const t = s.t;
  if (status === 'active') {
    const k = s.id('p');
    s.style('.' + k + '{transform-box:fill-box;transform-origin:center;animation:' + k + ' 2.4s cubic-bezier(.23,1,.32,1) 1s infinite}@keyframes ' + k + '{0%{opacity:.55;transform:scale(1)}70%,100%{opacity:0;transform:scale(2.8)}}');
    return '<circle class="' + k + '" cx="' + n(x) + '" cy="' + n(y) + '" r="3.5" fill="' + t.accent + '" opacity="0"/><circle cx="' + n(x) + '" cy="' + n(y) + '" r="3.5" fill="' + t.accent + '"/>';
  }
  if (status === 'wip' || status === 'concept') return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="3" fill="none" stroke="' + t.accent + '" stroke-width="1.5"/>';
  return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="3.5" fill="' + t.muted + '"/>';
}

export const project = (f: Featured, i: number, total: number): Draw => (d: Data, t: Theme, phone: boolean) => {
  const L = d.profile.labels;
  const W = phone ? 220 : 440;
  const H = phone ? 262 : 222;
  const P = phone ? 16 : 28;
  const delay = 0.2 + i * 0.06;
  const role = f.title ?? L.roles[f.role] ?? '';
  const years = yearsOf(f, L.present);
  const s = new Svg(W, H, t, f.name + '. ' + [role, years, L.status[f.status] ?? f.status].filter(Boolean).join(', ') + '. ' + f.description);
  s.frame({ right: i % 2 === 1 });

  // Icon, or a monogram when the project has none.
  const iconS = phone ? 30 : 36;
  const icon = d.icons[f.name];
  const clip = s.id('ic');
  s.def('<clipPath id="' + clip + '"><rect x="' + P + '" y="' + P + '" width="' + iconS + '" height="' + iconS + '" rx="' + n(iconS * 0.22) + '"/></clipPath>');
  s.add(
    '<g style="' + anim('fade', 0.5, delay) + '">' +
      (icon
        ? '<rect x="' + P + '" y="' + P + '" width="' + iconS + '" height="' + iconS + '" rx="' + n(iconS * 0.22) + '" fill="' + t.panel + '"/><g clip-path="url(#' + clip + ')">' +
          ('svg' in icon
            ? // The site's SVG drawn inline; currentColor icons take the theme's ink, as on the site.
              '<svg x="' + P + '" y="' + P + '" width="' + iconS + '" height="' + iconS + '" viewBox="' + icon.viewBox + '" color="' + t.ink + '">' + icon.svg + '</svg>'
            : '<image href="' + icon.uri + '" x="' + P + '" y="' + P + '" width="' + iconS + '" height="' + iconS + '"/>') +
          '</g>'
        : '<rect x="' + P + '" y="' + P + '" width="' + iconS + '" height="' + iconS + '" rx="' + n(iconS * 0.22) + '" fill="' + t.strong + '"/>' + s.text('display', iconS * 0.5, P + iconS / 2, P + iconS * 0.68, f.name[0].toUpperCase(), { anchor: 'middle' })) +
      '<rect x="' + (P + 0.5) + '" y="' + (P + 0.5) + '" width="' + (iconS - 1) + '" height="' + (iconS - 1) + '" rx="' + n(iconS * 0.22) + '" fill="none" stroke="' + t.line + '"/>' +
    '</g>',
  );

  // Status, top right.
  const st = (L.status[f.status] ?? f.status).toUpperCase();
  const stSize = phone ? 10 : 11;
  const stY = P + (phone ? 11 : 13);
  s.add(
    '<g style="' + anim('fade', 0.4, delay + 0.2) + '">' +
      s.text('mono', stSize, W - P, stY, st, { fill: f.status === 'active' ? t.accent : t.muted, anchor: 'end', tracking: 0.06 }) +
      statusDot(s, W - P - measure('mono', st, stSize, 0.06) - 9, stY - stSize * 0.36, f.status) +
    '</g>',
  );

  // Name and meta: beside the icon on desktop, under it on a phone.
  let nameSize = phone ? 19 : 25;
  const nx = phone ? P : P + iconS + 14;
  const nameMax = phone ? W - 2 * P : W - nx - P - 90;
  while (nameSize > 12 && measure('display', f.name, nameSize, -0.02) > nameMax) nameSize -= 0.5;
  const ny = phone ? P + iconS + 30 : P + 18;
  const metaSize = phone ? 10 : 11;
  const my = phone ? ny + 19 : P + iconS - 2;
  s.add(
    s.text('display', nameSize, nx, ny, f.name, { tracking: -0.02, style: anim('up', 0.6, delay + 0.05) }),
    s.text('mono', metaSize, nx, my, [role, years].filter(Boolean).join(' \u00b7 ').toUpperCase(), { fill: t.muted, tracking: 0.04, style: anim('fade', 0.5, delay + 0.15) }),
  );

  // Description.
  const ds = phone ? 13 : 14;
  const dlh = phone ? 18 : 21;
  const dy = phone ? my + 28 : P + iconS + 34;
  const lines = clamp('sans', f.description, ds, W - 2 * P, phone ? 5 : 3);
  lines.forEach((line, j) => s.add(s.text('sans', ds, P, dy + j * dlh, line, { fill: t.ink2, style: anim('up', 0.6, delay + 0.2 + j * 0.05) })));

  // Footer: tags on the left, where it lives on the right.
  const fy = H - P;
  const fs = phone ? 10 : 11;
  const host = f.host ?? (f.url ? new URL(f.url).host.replace(/^www\./, '') + (new URL(f.url).pathname.replace(/\/$/, '') || '') : '');
  const hostW = host && !phone ? measure('mono', host, fs) + 18 : 0;
  const tags: string[] = [];
  let tw = 0;
  for (const tag of f.tags) {
    const w = measure('mono', tag, fs) + (tags.length ? 14 : 0);
    if (tw + w > W - 2 * P - hostW - 16) break;
    tags.push(tag);
    tw += w;
  }
  let tx = P;
  const tagEls = tags.map((tag) => {
    const el = s.text('mono', fs, tx, fy, tag, { fill: t.muted });
    tx += measure('mono', tag, fs) + 14;
    return el;
  });
  s.add('<g style="' + anim('fade', 0.5, delay + 0.35) + '">' + tagEls.join('') + '</g>');
  if (host && !phone) {
    s.add(s.text('mono', fs, W - P - 14, fy, host, { fill: t.ink2, anchor: 'end', style: anim('fade', 0.5, delay + 0.35) }));
    s.add(arrow(W - P - 8, fy - 8, 8, t.accent, '', anim('stroke', 0.6, delay + 0.5)));
  }
  s.add('<path d="M' + P + ' ' + n(fy - fs - 12) + 'H' + (W - P) + '" stroke="' + t.line + '"/>');
  s.add(reticle(s, W, H, i, total));
  return s;
};
