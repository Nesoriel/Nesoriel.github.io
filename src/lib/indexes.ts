import { absoluteUrl, localizedPath, type Locale } from '../config/site';
import { announcements } from '../data/announcements';
import { getUi } from '../i18n/ui';
import { getPublishedNotes } from './content';
import { portfolio } from './progress';
import { getPulseEntries, localizePulseSummary } from './pulse';

export async function indexItems(locale: Locale) {
  const t = getUi(locale);
  const projects = await portfolio(locale);
  const progress = localizedPath(locale, '/progress/');
  const notices = localizedPath(locale, '/announcements/');
  return [
    ...projects.map(({ project: { data }, href }) => ({
      type: 'project',
      label: t.search.projectType,
      title: data.title,
      description: data.longDescription ?? data.description,
      href,
      tags: data.tags,
      techStack: data.techStack,
      meta: data.techStack.join(' · '),
    })),
    {
      type: 'section',
      label: t.search.projectType,
      title: t.progress.title,
      href: progress,
      description: t.progress.intro,
      tags: ['Development progress'],
      meta: '',
    },
    {
      type: 'section',
      label: 'Nesoriel',
      title: t.announcements.title,
      href: notices,
      description: t.announcements.intro,
      tags: ['Notices'],
      meta: '',
    },
    ...announcements.map((item) => ({
      type: 'announcement',
      label: t.announcements.title,
      title: item.title,
      description: item.summary,
      href: notices + '#notice-' + item.number,
      date: item.date,
      source: item.source,
      tags: ['GitHub Discussions', item.date.slice(0, 10)],
      meta: item.date.slice(0, 10),
    })),
    ...projects.flatMap(({ project: { data }, events, href }) =>
      events.map((event) => ({
        type: 'progress',
        label: t.progress.title,
        title: data.title + ' · ' + t.progress.kinds[event.kind] + ' ' + event.ref,
        description: event.description,
        href: event.layer ? href + '#' + event.ref : progress + '#' + event.id,
        date: event.date,
        source: event.source,
        tags: [event.date.slice(0, 10), event.ref, data.slug],
        meta: event.date.slice(0, 10),
      })),
    ),
    ...(await getPublishedNotes(locale)).map(({ data }) => ({
      type: 'note',
      label: t.search.noteType,
      title: data.title,
      description: data.description,
      href: localizedPath(locale, '/notes/' + data.slug + '/'),
      tags: data.tags,
      category: data.category,
      date: data.publishedAt.toISOString(),
      meta: data.category + ' · ' + data.publishedAt.toISOString().slice(0, 10),
    })),
    ...getPulseEntries().map((entry) => ({
      type: 'pulse',
      label: t.search.pulseType,
      title: t.pulse.detailTitle + ' ' + entry.date,
      description: localizePulseSummary(entry, locale),
      href: localizedPath(locale, '/pulse/' + entry.date + '/'),
      date: entry.date,
      tags: ['pulse', entry.date],
      category: t.search.pulseType,
      metrics: entry.metrics,
      highlights: entry.highlights,
      repositories: entry.repositories.map((repo) => repo.name),
      meta: entry.date + ' · ' + entry.metrics.totalActivities + ' ' + t.pulse.metrics.totalActivities,
    })),
  ];
}

export async function feed(locale: Locale) {
  return (await indexItems(locale))
    .flatMap((item) =>
      'date' in item
        ? [
            {
              title: item.title,
              description: item.description,
              pubDate: new Date(item.date),
              // Relative RSS links receive a trailing slash even after a fragment.
              link: absoluteUrl(item.href),
            },
          ]
        : [],
    )
    .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}
