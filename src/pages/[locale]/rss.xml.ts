import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { absoluteLocalizedUrl, supportedLocales, type Locale } from '../../config/site';
import { feed } from '../../lib/indexes';
import { getUi } from '../../i18n/ui';
export function getStaticPaths() {
  return supportedLocales.map((locale) => ({ params: { locale }, props: { locale } }));
}
export async function GET(context: APIContext) {
  const locale = context.props.locale as Locale;
  const t = getUi(locale);
  return rss({
    title: 'Nesoriel · ' + t.progress.title + ' / ' + t.announcements.title,
    description: t.siteDescription,
    site: absoluteLocalizedUrl(locale, '/'),
    items: await feed(locale),
  });
}
