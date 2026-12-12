/**
 * Refreshes data/ from the network. Each source is independent: a failure
 * logs a warning and keeps the cached file, so the README never breaks
 * because one service is down. Only a missing profile with no cache fails.
 *
 *   bun src/fetch.ts                      # production
 *   PROFILE_URL=file:///.../profile.json  # a local suenot.com build
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { DATA, slug, type Contributions, type GitHub, type Profile } from './data.ts';

const SITE = 'https://www.suenot.com';
const PROFILE_URL = process.env.PROFILE_URL ?? SITE + '/profile.json';
const LOGIN = 'suenot';
const UA = { 'User-Agent': 'suenot-profile (+https://github.com/suenot/suenot)' };

const save = (name: string, value: unknown) => Bun.write(DATA + name, JSON.stringify(value, null, 2) + '\n');

async function getJson(url: string): Promise<any> {
  if (url.startsWith('file://')) return Bun.file(new URL(url).pathname).json();
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
  return res.json();
}

async function step(name: string, run: () => Promise<void>): Promise<boolean> {
  try {
    await run();
    console.log('ok   ' + name);
    return true;
  } catch (err) {
    console.warn('keep ' + name + ' (cached): ' + (err as Error).message);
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
  const c = (await getJson(SITE + '/api/contributions')) as Contributions;
  const ok = c.sources?.filter((s) => s.status === 'ok' && Array.isArray(s.days));
  if (!ok?.length) throw new Error('no source with data');
  // Keep only what the calendar needs; drop empty days to keep the diff small.
  await save('contributions.json', {
    from: c.from,
    to: c.to,
    sources: ok.map((s) => ({ id: s.id, label: s.label, status: s.status, total: s.total ?? s.days.reduce((a, d) => a + d.count, 0), days: s.days.filter((d) => d.count > 0) })),
  });
}

async function token(): Promise<string> {
  const env = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (env) return env;
  const out = Bun.spawnSync(['gh', 'auth', 'token']);
  if (out.exitCode === 0) return out.stdout.toString().trim();
  throw new Error('no GITHUB_TOKEN and gh is not signed in');
}

async function github(): Promise<void> {
  const auth = await token();
  let stars = 0;
  let repos = 0;
  let after: string | null = null;
  // Same rule as the site hero: stars on own non-fork repos, count of all public repos.
  for (let page = 0; page < 20; page++) {
    const query = 'query($login:String!,$after:String){user(login:$login){all:repositories(privacy:PUBLIC,ownerAffiliations:OWNER){totalCount} own:repositories(privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false,first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{stargazerCount}}}}';
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { ...UA, Authorization: 'Bearer ' + auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { login: LOGIN, after } }),
      signal: AbortSignal.timeout(30_000),
    });
    const body = (await res.json()) as any;
    if (!res.ok || body.errors) throw new Error('GraphQL: ' + (body.errors?.[0]?.message ?? res.status));
    const user = body.data.user;
    repos = user.all.totalCount;
    for (const node of user.own.nodes) stars += node.stargazerCount;
    if (!user.own.pageInfo.hasNextPage) break;
    after = user.own.pageInfo.endCursor;
  }
  await save('github.json', { repos, stars } satisfies GitHub);
}

async function icons(p: Profile): Promise<void> {
  await mkdir(DATA + 'icons', { recursive: true });
  const failed: string[] = [];
  for (const project of p.featured) {
    if (!project.icon) continue;
    try {
      const res = await fetch(project.icon, { headers: UA, signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const png = await sharp(Buffer.from(await res.arrayBuffer()), { density: 300 })
        .resize(72, 72, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png({ compressionLevel: 9, palette: true })
        .toBuffer();
      await Bun.write(DATA + 'icons/' + slug(project.name) + '.png', png);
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
await Promise.all([step('contributions', contributions), step('github', github), step('icons', () => icons(p!))]);
