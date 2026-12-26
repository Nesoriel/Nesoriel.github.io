import { writeFile } from 'node:fs/promises';

// Deliberately anonymous. Never include drafts, prereleases, author profiles or release bodies.
const source = 'https://api.github.com/repos/Nesoriel/astralith/releases';
const releases = [];
for (let page = 1; ; page++) {
  const response = await fetch(`${source}?per_page=100&page=${page}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: globalThis.AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Release lookup failed (${response.status})`);
  const entries = await response.json();
  for (const { draft, prerelease, tag_name: tag, name, published_at: date, html_url: url } of entries) {
    if (draft || prerelease) continue;
    if (!tag || !Date.parse(date) || !url.startsWith('https://github.com/Nesoriel/astralith/releases/tag/')) {
      throw new Error('Unexpected release metadata');
    }
    releases.push({ tag, title: name || tag, date, url });
  }
  if (entries.length < 100) break;
}
if (!releases.length || new Set(releases.map((r) => r.tag)).size !== releases.length) {
  throw new Error('Empty or duplicate release data');
}
releases.sort((a, b) => a.date.localeCompare(b.date) || a.tag.localeCompare(b.tag));
const snapshot = { source, checkedOn: new Date().toISOString().slice(0, 10), releases };
await writeFile(
  new URL('../src/data/astralith.json', import.meta.url),
  JSON.stringify(snapshot, null, 2) + '\n',
);
console.log(`Saved ${releases.length} public releases.`);
