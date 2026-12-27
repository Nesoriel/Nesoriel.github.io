import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site';
import { indexItems } from '../lib/indexes';

export const GET: APIRoute = async () => Response.json(await indexItems(siteConfig.defaultLocale));
