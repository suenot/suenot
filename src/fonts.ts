/**
 * Fonts: the site's Schibsted Grotesk and JetBrains Mono (variable, OFL-1.1),
 * pinned to one weight per face. Each SVG embeds only the glyphs it uses, as
 * base64 WOFF2, because an SVG shown through <img> cannot load anything.
 * The same instances measure text, so layout matches what the browser draws.
 */
import subsetFont from 'subset-font';
import * as opentype from 'opentype.js';

const NM = new URL('../node_modules/', import.meta.url).pathname;
const FILES = {
  sans: NM + '@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2',
  mono: NM + '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
} as const;

export const FACES = {
  display: { file: 'sans', wght: 800, family: 'sd' },
  sans: { file: 'sans', wght: 400, family: 'sr' },
  sansBold: { file: 'sans', wght: 650, family: 'sb' },
  mono: { file: 'mono', wght: 500, family: 'mr' },
  monoBold: { file: 'mono', wght: 700, family: 'mb' },
} as const;
export type Face = keyof typeof FACES;

const CHARSET = (() => {
  let s = '';
  for (let c = 32; c < 127; c++) s += String.fromCharCode(c);
  for (let c = 160; c < 256; c++) s += String.fromCharCode(c);
  return s + '\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u2022\u20ac\u2122\u2212';
})();

const sources = new Map<string, Buffer>();
const metric = new Map<Face, opentype.Font>();
const subsets = new Map<string, string>();

async function source(file: keyof typeof FILES): Promise<Buffer> {
  if (!sources.has(file)) sources.set(file, Buffer.from(await Bun.file(FILES[file]).arrayBuffer()));
  return sources.get(file)!;
}

export async function loadFonts(): Promise<void> {
  for (const face of Object.keys(FACES) as Face[]) {
    const { file, wght } = FACES[face];
    const ttf: Buffer = await subsetFont(await source(file), CHARSET, { targetFormat: 'sfnt', variationAxes: { wght } });
    metric.set(face, opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength)));
  }
}

function font(face: Face): opentype.Font {
  const f = metric.get(face);
  if (!f) throw new Error('loadFonts() first');
  return f;
}

/** Start x of every character, then the end; tracking is in em, as CSS letter-spacing. */
export function positions(face: Face, text: string, size: number, tracking = 0): number[] {
  const f = font(face);
  const scale = size / f.unitsPerEm;
  const glyphs = [...text].map((ch) => f.charToGlyph(ch));
  const xs: number[] = [];
  let x = 0;
  glyphs.forEach((g, i) => {
    xs.push(x);
    x += (g.advanceWidth ?? 0) * scale + tracking * size;
    if (i + 1 < glyphs.length) x += f.getKerningValue(g, glyphs[i + 1]) * scale;
  });
  xs.push(x - (glyphs.length ? tracking * size : 0));
  return xs;
}

export const measure = (face: Face, text: string, size: number, tracking = 0) => positions(face, text, size, tracking).at(-1)!;

/** Greedy word wrap; a word longer than the line stays whole. */
export function wrap(face: Face, text: string, size: number, maxWidth: number, tracking = 0): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? line + ' ' + word : word;
    if (line && measure(face, next, size, tracking) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Wrap to at most `max` lines, ending the last with an ellipsis when cut. */
export function clamp(face: Face, text: string, size: number, maxWidth: number, max: number): string[] {
  const lines = wrap(face, text, size, maxWidth);
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (last && measure(face, last + '\u2026', size) > maxWidth) last = last.replace(/\s*\S+$/, '');
  kept[max - 1] = last.replace(/[\s,.;:]+$/, '') + '\u2026';
  return kept;
}

/** Cap height and descender in px. */
export function vmetrics(face: Face, size: number) {
  const f = font(face);
  const os2 = (f.tables as any).os2;
  const scale = size / f.unitsPerEm;
  return { cap: (os2?.sCapHeight || f.ascender * 0.7) * scale, descender: -f.descender * scale };
}

/**
 * Subset options. Only kerning is kept: ligatures and contextual forms are off
 * in the SVGs anyway, and keeping every GSUB feature pulled alternates, small
 * caps and fractions into the closure (a label subset went from 4.7 KB to 2.6 KB).
 * GPOS stays so the browser kerns exactly as positions() measures. name and
 * post stay: some font sanitizers reject a font without them.
 */
const LEAN = { keepFeatures: ['kern'], noHinting: true, dropTables: ['GSUB', 'GDEF', 'STAT', 'gasp', 'DSIG', 'meta'] };

/** A WOFF2 subset of `face` with exactly these characters, base64. */
export async function embed(face: Face, chars: Set<string>): Promise<string> {
  const text = [...chars].sort().join('');
  const key = face + '|' + text;
  if (!subsets.has(key)) {
    const { file, wght } = FACES[face];
    const woff2: Buffer = await subsetFont(await source(file), text, { targetFormat: 'woff2', variationAxes: { wght }, ...LEAN } as any);
    subsets.set(key, woff2.toString('base64'));
  }
  return subsets.get(key)!;
}
