import { localizedPath, type Locale } from '../config/site';
import { getUi } from '../i18n/ui';
import { summaries } from '../data/progress';
import snapshot from '../data/github-progress.json';
import { getPortfolioProjects, type ProjectEntry } from './content';
import { releaseSummary } from './releases';

const sources: Record<string, typeof snapshot.astralith> = snapshot;
type Kind = keyof ReturnType<typeof getUi>['progress']['kinds'];

export function progressFor({ data }: ProjectEntry) {
  const { slug, locale, repoUrl } = data;
  if (data.status === 'archived') return [];
  const saved = sources[slug];
  if (!saved?.events?.length || repoUrl !== 'https://github.com/Nesoriel/' + slug)
    throw new Error('Missing public progress for ' + slug);
  return saved.events.map(({ kind: raw, ref, date, title, source }) => {
    if (!Object.hasOwn(getUi(locale).progress.kinds, raw) || !source.startsWith(repoUrl + '/'))
      throw new Error('Invalid progress for ' + slug);
    const kind = raw as Kind;
    const key = source.split('/').pop()!;
    const layer = kind === 'release' && slug === 'astralith';
    const id = slug + '-' + (kind === 'release' ? ref : ref.startsWith('PR #') ? 'pr-' + key : ref);
    const description = layer
      ? releaseSummary({ tag: ref, title }, locale)
      : (summaries[slug + '/' + kind + '/' + key]?.[locale] ?? title);
    return { id, kind, date, ref, source, description, layer };
  });
}

export async function portfolio(locale: Locale) {
  const projects = await getPortfolioProjects(locale);
  return projects
    .map((project) => ({
      project,
      href: localizedPath(locale, '/projects/' + project.data.slug + '/'),
      events: progressFor(project),
      syncedAt: sources[project.data.slug].syncedAt,
    }))
    .sort((a, b) => b.events[0].date.localeCompare(a.events[0].date));
}

export type ProgressEvent = ReturnType<typeof progressFor>[number];
