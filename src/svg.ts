/**
 * A tiny SVG builder: tracks which glyphs each face uses so the file embeds
 * only those, and keeps the shared base styles in one place.
 */
import { FACES, embed, type Face } from './fonts.ts';
import { EASE_OUT, type Theme } from './theme.ts';

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Numbers with at most two decimals, so output is stable and small. */
export const n = (v: number) => String(Math.round(v * 100) / 100);
/** An inline animation that keeps the site's ease-out (the shorthand would reset it to ease). */
export const anim = (name: string, dur: number, delay: number, ease = EASE_OUT) => 'animation:' + name + ' ' + dur + 's ' + ease + ' ' + n(delay) + 's both';

export interface TextOpts {
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  /** Extra classes (animation hooks). */
  cls?: string;
  style?: string;
  /** Letter spacing in em, as CSS. */
  tracking?: number;
  opacity?: number;
}

const BASE = [
  'text{font-synthesis:none;font-kerning:normal;font-feature-settings:"liga" 0,"calt" 0}',
  '.a{animation-fill-mode:both;animation-timing-function:' + EASE_OUT + '}',
  '.fb{transform-box:fill-box}',
  '@keyframes fade{from{opacity:0}}',
  '@keyframes up{from{opacity:0;transform:translateY(10px)}}',
  '@keyframes drawx{from{transform:scaleX(0)}}',
  '@keyframes stroke{from{stroke-dashoffset:1}}',
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
].join('');

export class Svg {
  private used = new Map<Face, Set<string>>();
  private body: string[] = [];
  private defs: string[] = [];
  private css: string[] = [];
  private seq = 0;
  private sides: { top: boolean; right: boolean; bottom: boolean; left: boolean } | null = null;

  /** h and title may be set at the end: tiles that stack several blocks know them only then. */
  constructor(readonly w: number, public h: number, readonly t: Theme, public title: string) {}

  id(prefix = 'i'): string {
    return prefix + this.seq++;
  }

  /** Record characters drawn in `face`, so its subset has them. */
  glyphs(face: Face, s: string): void {
    let set = this.used.get(face);
    if (!set) this.used.set(face, (set = new Set()));
    for (const ch of s) set.add(ch);
  }

  /** x and y may be lists, one position per character, as SVG allows. */
  text(face: Face, size: number, x: number | number[], y: number | number[], s: string, o: TextOpts = {}): string {
    this.glyphs(face, s);
    const pos = (v: number | number[]) => (Array.isArray(v) ? v.map(n).join(' ') : n(v));
    const a = ['class="' + FACES[face].family + (o.cls ? ' ' + o.cls : '') + '"', 'x="' + pos(x) + '"', 'y="' + pos(y) + '"', 'font-size="' + n(size) + '"'];
    a.push('fill="' + (o.fill ?? this.t.ink) + '"');
    if (o.anchor && o.anchor !== 'start') a.push('text-anchor="' + o.anchor + '"');
    if (o.tracking) a.push('letter-spacing="' + n(o.tracking * size) + '"');
    if (o.opacity !== undefined) a.push('opacity="' + o.opacity + '"');
    if (o.style) a.push('style="' + o.style + '"');
    return '<text ' + a.join(' ') + '>' + esc(s) + '</text>';
  }

  add(...parts: string[]): this {
    this.body.push(...parts);
    return this;
  }

  def(...parts: string[]): this {
    this.defs.push(...parts);
    return this;
  }

  style(...rules: string[]): this {
    this.css.push(...rules);
    return this;
  }

  /** Background and the outer rails. Tiles stack, so each draws its top edge and the last one its bottom. */
  frame(sides: { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean } = {}): this {
    const { top = true, right = true, bottom = false, left = true } = sides;
    this.sides = { top, right, bottom, left };
    return this;
  }

  /** The frame is drawn at render time, when the final height is known. */
  private frameParts(): string[] {
    if (!this.sides) return [];
    const { top, right, bottom, left } = this.sides;
    const { w, h, t } = this;
    const lines = [
      top && 'M0 .5H' + w,
      bottom && 'M0 ' + n(h - 0.5) + 'H' + w,
      left && 'M.5 0V' + h,
      right && 'M' + n(w - 0.5) + ' 0V' + h,
    ].filter(Boolean);
    return ['<rect width="' + w + '" height="' + h + '" fill="' + t.bg + '"/>', lines.length ? '<path d="' + lines.join('') + '" stroke="' + t.lineStrong + '" fill="none"/>' : ''];
  }

  async render(): Promise<string> {
    const fonts = await Promise.all(
      [...this.used].map(async ([face, chars]) => {
        const f = FACES[face];
        const fallback = f.file === 'mono' ? 'ui-monospace,monospace' : 'system-ui,sans-serif';
        return '@font-face{font-family:' + f.family + ';src:url(data:font/woff2;base64,' + (await embed(face, chars)) + ') format("woff2")}.' + f.family + '{font-family:' + f.family + ',' + fallback + '}';
      }),
    );
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + this.w + '" height="' + this.h + '" viewBox="0 0 ' + this.w + ' ' + this.h + '" role="img" aria-labelledby="t">' +
      '<title id="t">' + esc(this.title) + '</title>' +
      '<style>' + fonts.join('') + BASE + this.css.join('') + '</style>' +
      (this.defs.length ? '<defs>' + this.defs.join('') + '</defs>' : '') +
      this.frameParts().join('') +
      this.body.join('') +
      '</svg>\n'
    );
  }
}

/** The north-east arrow the site puts on outgoing links, drawn as a stroke so it can draw itself in. */
export function arrow(x: number, y: number, size: number, color: string, cls = '', style = ''): string {
  const s = size;
  return '<path' + (cls ? ' class="' + cls + '"' : '') + (style ? ' style="' + style + '"' : '') + ' d="M' + n(x) + ' ' + n(y + s) + 'L' + n(x + s) + ' ' + n(y) + 'M' + n(x + s * 0.3) + ' ' + n(y) + 'H' + n(x + s) + 'V' + n(y + s * 0.7) + '" stroke="' + color + '" stroke-width="1.5" fill="none" pathLength="1" stroke-dasharray="1"/>';
}

/** Section kicker: the site's accent tick plus a mono label. Returns the parts. */
export function kicker(s: Svg, x: number, y: number, label: string, delay = 0.1): string {
  const t = s.t;
  return (
    '<rect class="fb" style="transform-origin:left;' + anim('drawx', 0.5, delay) + '" x="' + n(x) + '" y="' + n(y - 5) + '" width="16" height="2" fill="' + t.accent + '"/>' +
    s.text('mono', 12, x + 26, y, label.toUpperCase(), { fill: t.ink2, tracking: 0.08, style: anim('fade', 0.4, delay + 0.15) })
  );
}

/** The site's HUD scan: a beam that sweeps down a block once and leaves. */
export function scan(s: Svg, x: number, w: number, from: number, to: number, delay: number, dur = 1): string {
  const id = s.id('sc');
  const g = s.id('g');
  s.def('<linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.t.accent + '" stop-opacity="0"/><stop offset="1" stop-color="' + s.t.accent + '" stop-opacity=".16"/></linearGradient>');
  s.style('.' + id + '{opacity:0;animation:' + id + ' ' + dur + 's cubic-bezier(.77,0,.175,1) ' + delay + 's both}@keyframes ' + id + '{0%{opacity:0;transform:translateY(' + n(from) + 'px)}12%,80%{opacity:1}100%{opacity:0;transform:translateY(' + n(to) + 'px)}}');
  return '<g class="' + id + '"><rect x="' + n(x) + '" y="-40" width="' + n(w) + '" height="40" fill="url(#' + g + ')"/><rect x="' + n(x) + '" y="-1" width="' + n(w) + '" height="1.5" fill="' + s.t.accent + '"/></g>';
}
