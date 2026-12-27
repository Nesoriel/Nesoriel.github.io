import { z } from 'astro/zod';
import records from './announcements.json';

// Keep the original language. Only surrounding site labels are translated.
export const announcements = z
  .array(
    z.object({
      number: z.number().int().positive(),
      date: z.iso.datetime(),
      title: z.string().min(1).max(320),
      summary: z.string().max(440),
      source: z.url({ protocol: /^https$/, hostname: /^github\.com$/ }),
    }),
  )
  .parse(records);
