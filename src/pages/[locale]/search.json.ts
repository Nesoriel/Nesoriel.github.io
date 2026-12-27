import type { APIRoute } from 'astro';
import { supportedLocales, type Locale } from '../../config/site';
import { indexItems } from '../../lib/indexes';
export function getStaticPaths() {
  return supportedLocales.map((locale) => ({ params: { locale }, props: { locale } }));
}
export const GET: APIRoute = async (context) =>
  Response.json(await indexItems(context.props.locale as Locale));
