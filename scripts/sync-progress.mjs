import { readFile, writeFile, rename } from 'node:fs/promises';
import { projects, refresh } from './github-progress.mjs';

const file = new URL('../src/data/github-progress.json', import.meta.url);
const before = JSON.parse(await readFile(file, 'utf8'));
const names = process.argv.includes('--astralith') ? ['astralith'] : projects;
const { next, changed, failed } = await refresh(before, { names });
if (failed.length)
  console.warn('::warning::GitHub progress unavailable. Retained cached entries for ' + failed.join(', '));
if (failed.some((name) => !before[name]) || failed.length === names.length)
  throw new Error('No complete usable refresh. Snapshot left intact.');
if (changed.length) {
  const temp = new URL(file.href + '.tmp');
  await writeFile(temp, JSON.stringify(next, null, 2) + '\n');
  await rename(temp, file);
  console.log('Updated ' + changed.join(', '));
} else console.log('No changes.');
