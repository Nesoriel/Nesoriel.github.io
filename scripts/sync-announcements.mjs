import { readFile, writeFile, rename } from 'node:fs/promises';
import { source, syncAnnouncements } from './github-announcements.mjs';

const file = new URL('../src/data/announcements.json', import.meta.url);
const previous = JSON.parse(await readFile(file, 'utf8'));
const { items, status, changed, categoryId, total, reason } = await syncAnnouncements(previous);
if (status === 'unavailable')
  throw new Error(
    'Announcements unavailable (' +
      reason +
      '). Check connectivity, rate limits and DISCUSSIONS_TOKEN. Kept the last complete snapshot.',
  );
if (status === 'synced')
  console.log(
    `Read Nesoriel/${source.repository} / ${source.category} (${categoryId}), ${total} discussions before filtering.`,
  );
else process.exitCode = 1;
if (status === 'disabled') console.log('No public Discussions source enabled. Nothing to publish.');
if (status === 'missing') console.log('Announcement category missing or changed. Kept the last complete snapshot.');
if (changed) {
  const temp = new URL(file.href + '.tmp');
  await writeFile(temp, JSON.stringify(items, null, 2) + '\n');
  await rename(temp, file);
}
console.log('Announcements: ' + items.length + (changed ? ' (updated)' : ' (unchanged)'));
