/**
 * Refreshes data/ from the network. Each source is independent: a failure
 * logs a warning and keeps the cached file, so the README never breaks
 * because one service is down. Only a missing profile with no cache fails.
 *
 *   bun src/fetch.ts                      # production
 *   PROFILE_URL=file:///.../profile.json  # a local suenot.com build
 */
import { mkdir, readdir, rm } from 'node:fs/promises';
import sharp from 'sharp';
import { isFresh, merge, type Payload } from './contributions.ts';
import { DATA, slug, type Contributions, type Focus, type GitHub, type Language, type Profile } from './data.ts';

const SITE = 'https://www.suenot.com';
const PROFILE_URL = process.env.PROFILE_URL ?? SITE + '/profile.json';
const LOGIN = 'suenot';
const UA = { 'User-Agent': 'suenot-profile (+https://github.com/suenot/suenot)' };

const save = (name: string, value: unknown) => Bun.write(DATA + name, JSON.stringify(value, null, 2) + '\n');

async function getJson(url: string, timeout = 30_000): Promise<any> {
  if (url.startsWith('file://')) return Bun.file(new URL(url).pathname).json();
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
  return res.json();
}

/** In GitHub Actions a warning shows on the run page, so stale data is visible. */
const warn = (text: string) => console.warn((process.env.GITHUB_ACTIONS ? '::warning::' : '') + text);

async function step(name: string, run: () => Promise<void>): Promise<boolean> {
  try {
    await run();
    console.log('ok   ' + name);
    return true;
  } catch (err) {
    warn('keep ' + name + ' (cached): ' + (err as Error).message);
    return false;
  }
}

async function profile(): Promise<Profile> {
  const p = (await getJson(PROFILE_URL)) as Profile;
  if (p.schema !== 1 || !p.person?.name || !Array.isArray(p.featured) || !p.labels) throw new Error('unexpected profile.json shape (schema ' + p.schema + ')');
  await save('profile.json', p);
  return p;
}

async function contributions(): Promise<void> {
  const ask = (path: string, timeout: number): Promise<Payload | null> =>
    getJson(SITE + path, timeout).catch((err) => (warn(path + ': ' + (err as Error).message), null));
  const snapshot = await ask('/api/activity', 30_000);
  // The live function may take up to its own 60 s limit.
  const live = isFresh(snapshot) ? null : await ask('/api/contributions', 70_000);
  const cache = Bun.file(DATA + 'contributions.json');
  const { data, kept } = merge(snapshot, live, (await cache.exists()) ? ((await cache.json()) as Contributions) : null);
  if (kept.length) warn('contributions: ' + kept.join(', ') + ' unavailable, cached days kept');
  await save('contributions.json', data);
}

async function token(): Promise<string> {
  const env = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (env) return env;
  const out = Bun.spawnSync(['gh', 'auth', 'token']);
  if (out.exitCode === 0) return out.stdout.toString().trim();
  throw new Error('no GITHUB_TOKEN and gh is not signed in');
}

async function graphql(query: string, variables: Record<string, unknown>): Promise<any> {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...UA, Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = (await res.json()) as any;
  if (!res.ok || body.errors) throw new Error('GraphQL: ' + (body.errors?.[0]?.message ?? res.status));
  return body.data;
}

/** Languages kept by name; the rest of the bytes go to "Other". */
const LANGUAGES_SHOWN = 6;
/**
 * Not counted as languages: markup, styles and notebooks. In these repos they
 * are mostly generated pages and saved outputs, and would outweigh the code.
 */
const NOT_CODE = new Set(['HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Jupyter Notebook', 'TeX', 'Markdown', 'MDX', 'Roff', 'Makefile', 'Dockerfile']);

async function github(): Promise<void> {
  let stars = 0;
  let repos = 0;
  let after: string | null = null;
  const bytes = new Map<string, Language>();
  // Same rule as the site hero: stars on own non-fork repos, count of all public repos.
  // Languages: bytes per language over the same repos, as GitHub's linguist counts them.
  for (let page = 0; page < 20; page++) {
    const query = 'query($login:String!,$after:String){user(login:$login){all:repositories(privacy:PUBLIC,ownerAffiliations:OWNER){totalCount} own:repositories(privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false,first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{stargazerCount languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}';
    const user = (await graphql(query, { login: LOGIN, after })).user;
    repos = user.all.totalCount;
    for (const node of user.own.nodes) {
      stars += node.stargazerCount;
      for (const e of node.languages.edges) {
        if (NOT_CODE.has(e.node.name)) continue;
        const l = bytes.get(e.node.name) ?? { name: e.node.name, color: e.node.color, bytes: 0 };
        l.bytes += e.size;
        bytes.set(l.name, l);
      }
    }
    if (!user.own.pageInfo.hasNextPage) break;
    after = user.own.pageInfo.endCursor;
  }
  const sorted = [...bytes.values()].sort((a, b) => b.bytes - a.bytes);
  const languages = sorted.slice(0, LANGUAGES_SHOWN);
  const other = sorted.slice(LANGUAGES_SHOWN).reduce((a, l) => a + l.bytes, 0);
  if (other) languages.push({ name: 'Other', color: null, bytes: other });
  await save('github.json', { repos, stars, languages } satisfies GitHub);
}

/**
 * Commits per repo over the last 30 days. Private repos are dropped here, so
 * their names never reach data/ or the README, whatever the token can see.
 */
async function focus(): Promise<void> {
  const to = new Date();
  const from = new Date(to.getTime() - 30 * 86400000);
  const query = 'query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){commitContributionsByRepository(maxRepositories:25){repository{nameWithOwner url isPrivate} contributions(first:100){totalCount nodes{occurredAt commitCount}}}}}}';
  const data = await graphql(query, { login: LOGIN, from: from.toISOString(), to: to.toISOString() });
  const repos = (data.user.contributionsCollection.commitContributionsByRepository as any[])
    .filter((r) => r.repository && r.repository.isPrivate === false)
    .map((r) => ({
      name: r.repository.nameWithOwner as string,
      url: r.repository.url as string,
      commits: r.contributions.totalCount as number,
      days: (r.contributions.nodes as any[]).map((x) => ({ date: String(x.occurredAt).slice(0, 10), count: x.commitCount as number })).sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name));
  if (!repos.length) throw new Error('no public commits in 30 days');
  await save('focus.json', { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10), repos } satisfies Focus);
}

/**
 * The site's SVG icon as plain shapes, or null when it holds anything that is
 * not a plain drawing (scripts, links, images, styles, ids that could clash).
 * The tile draws it inline as vector: a few hundred bytes instead of a PNG.
 */
export function cleanSvg(src: string): string | null {
  const s = src
    .replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<!--[\s\S]*?-->/g, '')
    .replace(/<(title|desc|metadata)\b[\s\S]*?<\/\1>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/> </g, '><')
    .trim();
  if (!/^<svg[\s>]/.test(s) || !/<\/svg>$/.test(s)) return null;
  if (/<(script|style|image|foreignObject|use|a|iframe)\b|\son\w+=|href=|url\(|\sid=/i.test(s)) return null;
  const open = /^<svg[^>]*>/.exec(s)![0];
  let viewBox = /viewBox="([^"]+)"/.exec(open)?.[1];
  if (!viewBox) {
    const w = /\swidth="([\d.]+)"/.exec(open)?.[1];
    const h = /\sheight="([\d.]+)"/.exec(open)?.[1];
    if (!w || !h) return null;
    viewBox = '0 0 ' + w + ' ' + h;
  }
  const preserve = /preserveAspectRatio="([^"]+)"/.exec(open)?.[1];
  return '<svg viewBox="' + viewBox + '"' + (preserve ? ' preserveAspectRatio="' + preserve + '"' : '') + '>' + s.slice(open.length);
}

async function icons(p: Profile): Promise<void> {
  const dir = DATA + 'icons/';
  await mkdir(dir, { recursive: true });
  const failed: string[] = [];
  for (const project of p.featured) {
    if (!project.icon) continue;
    const base = slug(project.name);
    try {
      const res = await fetch(project.icon, { headers: UA, signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      const isSvg = /svg/.test(res.headers.get('content-type') ?? '') || /\.svg($|\?)/.test(project.icon);
      const svg = isSvg ? cleanSvg(buf.toString('utf8')) : null;
      let name: string;
      if (svg) {
        name = base + '.svg';
        await Bun.write(dir + name, svg + '\n');
      } else {
        // 72 px is twice the largest drawn size, for sharp icons on 2x screens.
        const webp = await sharp(buf, { density: 300 })
          .resize(72, 72, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp({ quality: 82, alphaQuality: 90, effort: 6 })
          .toBuffer();
        name = base + '.webp';
        await Bun.write(dir + name, webp);
      }
      // One file per project: drop what an earlier format left behind.
      for (const f of await readdir(dir)) if (f.startsWith(base + '.') && f !== name) await rm(dir + f);
    } catch (err) {
      failed.push(project.name + ' (' + (err as Error).message + ')');
    }
  }
  if (failed.length) throw new Error('icons kept for ' + failed.join(', '));
}

await mkdir(DATA, { recursive: true });
let p: Profile | null = null;
await step('profile', async () => { p = await profile(); });
p ??= (await Bun.file(DATA + 'profile.json').exists()) ? await Bun.file(DATA + 'profile.json').json() : null;
if (!p) throw new Error('no profile.json and no cache');
await Promise.all([step('contributions', contributions), step('github', github), step('focus', focus), step('icons', () => icons(p!))]);
