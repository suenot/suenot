/**
 * The README, top to bottom. Each entry is one image (four files). Blocks that
 * always sit together share one image (hero and stats; a section head and its
 * content), so the page loads fewer files and embeds each font subset once.
 */
import type { Data } from '../data.ts';
import type { Tile } from '../render.ts';
import { activity, activityOf, dayLabel } from './activity.ts';
import { footer } from './footer.ts';
import { hero } from './hero.ts';
import { link, linksOf } from './links.ts';
import { post, postDate } from './writing.ts';
import { project, yearsOf } from './project.ts';
import { section } from './section.ts';
import { LANGUAGES_LABEL, languagesOf, stack } from './stack.ts';
import { statsOf } from './stats.ts';

export function tiles(d: Data): Tile[] {
  const p = d.profile;
  const L = p.labels;
  const site = p.site.replace(/\/$/, '');
  const head = (key: keyof typeof L.sections, anchor: string): Tile => {
    const sec = L.sections[key];
    return { file: 'section-' + key + '.svg', draw: section(key), width: '100%', alt: sec.heading + (sec.intro ? '. ' + sec.intro : ''), href: site + '/#' + anchor };
  };
  const out: Tile[] = [
    { file: 'hero.svg', draw: hero, width: '100%', alt: p.person.name + '. ' + p.person.tagline + '. ' + p.person.description + ' ' + p.person.badge + ' ' + statsOf(d).map((s) => s.value + ' ' + s.label).join(', ') + '.', href: site },
  ];
  const links = linksOf(d);
  links.forEach((ch, i) => out.push({ file: 'links/' + (i + 1) + '.svg', draw: link(ch, i, i === links.length - 1), width: (100 / links.length) + '%', alt: ch.name + ': ' + ch.handle, href: ch.url, sameRow: i > 0 }));

  out.push(head('projects', 'projects'));
  const featured = p.featured.slice(0, 8);
  featured.forEach((f, i) =>
    out.push({
      file: 'projects/' + (i + 1) + '.svg',
      draw: project(f, i, featured.length),
      width: '50%',
      alt: f.name + ': ' + f.description + ' (' + [f.title ?? L.roles[f.role], yearsOf(f, L.present), L.status[f.status] ?? f.status].filter(Boolean).join(', ') + ')',
      href: f.url ?? undefined,
      sameRow: i % 2 === 1,
    }),
  );

  const a = activityOf(d);
  if (a) {
    const sec = L.sections.activity;
    out.push({
      file: 'activity.svg',
      draw: activity,
      width: '100%',
      alt: sec.heading + '. ' + a.total.toLocaleString('en-US') + ' contributions in the last year (' + a.sources.map((x) => x.name + ' ' + x.total.toLocaleString('en-US')).join(', ') + '), ' + a.active + ' active days, longest streak ' + a.longest + ' days' + (a.busiest ? '. Busiest day ' + dayLabel(a.busiest.date) + ', with ' + a.busiest.count.toLocaleString('en-US') + '.' : '.'),
      href: site + '/#contributions',
    });
  }

  if (p.posts.length) {
    out.push({ ...head('writing', 'blog'), href: site + '/blog/' });
    p.posts.slice(0, 4).forEach((x, i) => out.push({ file: 'writing/' + (i + 1) + '.svg', draw: post(x, i), width: '100%', alt: x.title + ' (' + postDate(x.date) + ')', href: x.url }));
  }

  const langs = languagesOf(d);
  out.push({ file: 'stack.svg', draw: stack, width: '100%', alt: L.sections.tech.heading + '. ' + (langs.length ? LANGUAGES_LABEL + ': ' + langs.map((l) => l.name + ' ' + l.pct + '%').join(', ') + '. ' : '') + p.tech.map((c) => c.name + ': ' + c.items.map((i) => i.name).join(', ')).join('. '), href: site + '/#tech' });
  out.push({ file: 'footer.svg', draw: footer, width: '100%', alt: p.person.motto, href: site });
  return out;
}
