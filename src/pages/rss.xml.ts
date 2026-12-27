import rss from '@astrojs/rss';

import { absoluteLocalizedUrl, siteConfig } from '../config/site';
import { feed } from '../lib/indexes';
import { getUi } from '../i18n/ui';

export async function GET() {
  const locale = siteConfig.defaultLocale;
  const t = getUi(locale);
  return rss({
    title: 'Nesoriel · ' + t.progress.title + ' / ' + t.announcements.title,
    description: t.siteDescription,
    site: absoluteLocalizedUrl(locale, '/'),
    items: await feed(locale),
  });
}
