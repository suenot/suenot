/**
 * Inputs of the README, all cached in data/ so a failed fetch keeps the last
 * good copy and rendering works offline.
 *
 *   profile.json        https://www.suenot.com/profile.json (schema 1)
 *   contributions.json  https://www.suenot.com/api/activity, else /api/contributions (GitHub + GitLab)
 *   github.json         GitHub GraphQL: public repos, stars and languages of own non-fork repos
 *   focus.json          GitHub GraphQL: commits per public repo over the last 30 days
 *   icons/<slug>.svg    featured project icons: the site's SVG, cleaned, drawn as vector
 *   icons/<slug>.webp   or a 72 px WebP when the site has only a raster icon
 */
export interface Channel { name: string; handle: string; url: string }
export interface Section { eyebrow: string; heading: string; intro?: string }
export interface Featured {
  name: string;
  url: string | null;
  host: string | null;
  icon: string | null;
  title: string | null;
  role: string;
  status: string;
  years: (number | string)[] | null;
  tags: string[];
  description: string;
}
export interface Profile {
  schema: 1;
  site: string;
  version: string;
  person: { name: string; handle: string; tagline: string; description: string; badge: string; motto: string; since: { code: number; dev: number; trading: number } };
  links: Channel[];
  featured: Featured[];
  posts: { title: string; description: string; url: string; date: string }[];
  labels: {
    present: string;
    available: string;
    stats: { dev: string; trading: string; stars: string; repos: string };
    roles: Record<string, string>;
    status: Record<string, string>;
    sections: Record<'projects' | 'tech' | 'contact' | 'activity' | 'writing', Section>;
  };
  tech: { name: string; primary: boolean; items: { name: string; color: string }[] }[];
}
export interface Contributions {
  from: string;
  to: string;
  sources: { id: string; label?: string; status: string; total?: number; days: { date: string; count: number }[] }[];
}
export interface Language { name: string; color: string | null; bytes: number }
export interface GitHub { repos: number; stars: number; languages?: Language[] }
export interface Focus {
  from: string;
  to: string;
  /** Public repos only, most commits first. */
  repos: { name: string; url: string; commits: number; days: { date: string; count: number }[] }[];
}
/** A vector icon (inner markup and viewBox of the site's SVG) or a raster data URI. */
export type Icon = { svg: string; viewBox: string } | { uri: string };

export interface Data {
  profile: Profile;
  contributions: Contributions | null;
  github: GitHub | null;
  focus: Focus | null;
  icons: Record<string, Icon>;
  /** The year the README is rendered in (for "20+ years"). */
  year: number;
  /** This generator's version, shown in the footer. */
  version: string;
}

export const DATA = new URL('../data/', import.meta.url).pathname;
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function readJson<T>(path: string): Promise<T | null> {
  const f = Bun.file(path);
  return (await f.exists()) ? ((await f.json()) as T) : null;
}

export async function loadData(): Promise<Data> {
  const profile = await readJson<Profile>(DATA + 'profile.json');
  if (!profile) throw new Error('data/profile.json is missing: run bun run fetch');
  const icons: Record<string, Icon> = {};
  for (const p of profile.featured) {
    const base = DATA + 'icons/' + slug(p.name);
    const svg = Bun.file(base + '.svg');
    const webp = Bun.file(base + '.webp');
    if (await svg.exists()) {
      const src = await svg.text();
      const viewBox = /viewBox="([^"]+)"/.exec(src)?.[1];
      const inner = /^<svg[^>]*>([\s\S]*)<\/svg>\s*$/.exec(src)?.[1];
      if (viewBox && inner) icons[p.name] = { svg: inner, viewBox };
    } else if (await webp.exists()) icons[p.name] = { uri: 'data:image/webp;base64,' + Buffer.from(await webp.arrayBuffer()).toString('base64') };
  }
  const pkg = await Bun.file(new URL('../package.json', import.meta.url).pathname).json();
  return {
    profile,
    contributions: await readJson<Contributions>(DATA + 'contributions.json'),
    github: await readJson<GitHub>(DATA + 'github.json'),
    focus: await readJson<Focus>(DATA + 'focus.json'),
    icons,
    year: new Date().getUTCFullYear(),
    version: pkg.version,
  };
}
