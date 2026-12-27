// Explicit public showcase allowlist. Never enumerate a user's or token's repositories.
export const projects = ['astralith', 'vardiel', 'vigilia', 'nivora', 'autoqa', 'neurolink'];

const sort = (a, b) => b.date.localeCompare(a.date) || a.source.localeCompare(b.source);
const bot = (user) => user?.type === 'Bot' || /\[bot\]$/i.test(user?.login ?? '');
const clean = (value) => {
  if (typeof value !== 'string') throw new Error('missing public title');
  const text = value
    .split(/[\r\n]/)[0]
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replaceAll('<', '‹')
    .replaceAll('>', '›')
    .replace(/\s+/gu, ' ')
    .trim();
  if (!text) throw new Error('empty public title');
  const chars = [...text];
  return chars.length > 120 ? chars.slice(0, 119).join('') + '…' : text;
};
const timestamp = (value) => {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new Error('invalid event time');
  }
  return value;
};

// Ignore housekeeping, dependency rolls and routine documentation. Allow design
// artifacts and roadmap decisions explicitly so they cannot masquerade as code.
function meaningful(title) {
  if (
    /^(?:chore|ci|build|style|test|merge|bump|release)(?:\b|:)|^\[?(?:dependabot|renovate)\b|^update dependencies/i.test(
      title,
    )
  )
    return false;
  if (/^docs?\b/i.test(title)) return /roadmap|refocus|config example/i.test(title);
  return true;
}

class RateLimit extends Error {}
export function client(request = fetch, token = process.env.GITHUB_TOKEN) {
  return async (path) => {
    const response = await request('https://api.github.com/repos/Nesoriel/' + path, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      redirect: 'error',
      signal: globalThis.AbortSignal.timeout(18000),
    });
    if (
      response.status === 429 ||
      (response.status === 403 &&
        (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after')))
    ) {
      throw new RateLimit('GitHub rate limit');
    }
    if (!response.ok) throw new Error('GitHub HTTP ' + response.status);
    return response.json();
  };
}

async function pages(read, path) {
  const all = [];
  for (let n = 1; n <= 20; n++) {
    const rows = await read(path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + n);
    if (!Array.isArray(rows)) throw new Error('invalid list');
    all.push(...rows);
    if (rows.length < 100) return all;
  }
  throw new Error('pagination limit');
}

export async function collect(name, read) {
  if (!projects.includes(name)) throw new Error('unknown repository');
  const repo = await read(name);
  const full = 'Nesoriel/' + name;
  if (
    repo.full_name !== full ||
    repo.private !== false ||
    repo.visibility !== 'public' ||
    repo.fork !== false ||
    !repo.default_branch
  )
    throw new Error('unexpected repository');
  const root = 'https://github.com/' + full;
  const releases = [];
  for (const r of await pages(read, name + '/releases')) {
    if (r.draft || r.prerelease) continue;
    if (
      r.draft !== false ||
      r.prerelease !== false ||
      !r.tag_name ||
      clean(r.tag_name) !== r.tag_name ||
      /[#?\s]/.test(r.tag_name)
    )
      throw new Error('invalid release');
    const source = r.html_url;
    if (
      typeof source !== 'string' ||
      !source.startsWith(root + '/releases/tag/') ||
      decodeURIComponent(source.slice((root + '/releases/tag/').length)) !== r.tag_name
    )
      throw new Error('invalid release URL');
    releases.push({
      kind: 'release',
      date: timestamp(r.published_at),
      ref: r.tag_name,
      title: clean(r.name || r.tag_name),
      source,
    });
  }

  const merged = [],
    pending = [],
    mergeShas = new Set();
  for (const pr of await pages(read, name + '/pulls?state=all&sort=updated&direction=desc')) {
    if (pr.base?.ref !== repo.default_branch) continue;
    if (pr.merge_commit_sha) mergeShas.add(pr.merge_commit_sha);
    if (bot(pr.user)) continue;
    const open =
      pr.state === 'open' &&
      pr.head?.repo?.full_name === full &&
      ['MEMBER', 'OWNER', 'COLLABORATOR'].includes(pr.author_association);
    if (!pr.merged_at && !open) continue;
    const title = clean(pr.title);
    if (!meaningful(title)) continue;
    if (!Number.isSafeInteger(pr.number) || pr.number < 1) throw new Error('invalid pull request');
    const kind = pr.merged_at ? 'merged' : pr.draft ? 'draft' : 'open';
    (pr.merged_at ? merged : pending).push({
      kind,
      date: timestamp(pr.merged_at || pr.created_at),
      ref: 'PR #' + pr.number,
      title,
      source: root + '/pull/' + pr.number,
    });
  }
  // Include only the newest direct change after any recorded release or merge.
  const mostRecent = [...merged, ...releases].sort(sort)[0]?.date ?? '';
  const commits = await read(name + '/commits?per_page=50&sha=' + encodeURIComponent(repo.default_branch));
  if (!Array.isArray(commits) || !commits.length) throw new Error('empty default branch');
  const direct = [];
  for (const c of commits) {
    const date = timestamp(c.commit.committer.date);
    if (date <= mostRecent || c.parents.length > 1 || bot(c.author) || mergeShas.has(c.sha)) continue;
    const title = clean(c.commit.message);
    if (!meaningful(title) || /\(#\d+\)$/.test(title)) continue;
    if (!/^[a-f0-9]{40}$/.test(c.sha)) throw new Error('invalid commit');
    direct.push({
      kind: /^docs?\b/i.test(title) ? 'design' : 'commit',
      date,
      ref: c.sha.slice(0, 7),
      title,
      source: root + '/commit/' + c.sha,
    });
  }
  const events = [
    ...releases,
    ...merged.sort(sort).slice(0, 2),
    ...pending.sort(sort).slice(0, 1),
    ...direct.sort(sort).slice(0, 1),
  ].sort(sort);
  if (
    !events.length ||
    new Set(events.map((e) => e.source)).size !== events.length ||
    (name === 'astralith' && !releases.length)
  )
    throw new Error('empty or duplicate progress');
  return events;
}

export async function refresh(
  previous,
  { names = projects, read = client(), now = () => new Date().toISOString() } = {},
) {
  const next = { ...previous },
    changed = [],
    failed = [];
  for (const name of names) {
    try {
      const events = await collect(name, read);
      const before = previous[name]?.events;
      // Reject truncated release lists even if another endpoint still returned data.
      if (before?.some((old) => old.kind === 'release' && !events.some((e) => e.source === old.source)))
        throw new Error('missing release');
      if (before?.some((old) => old.kind === 'merged') && !events.some((e) => e.kind === 'merged'))
        throw new Error('missing merge history');
      if (JSON.stringify(before) !== JSON.stringify(events)) {
        next[name] = { syncedAt: now(), events };
        changed.push(name);
      }
    } catch (error) {
      // Errors may contain third-party response text. Only log fixed names and status.
      failed.push(name);
      if (error instanceof RateLimit) {
        failed.push(...names.slice(names.indexOf(name) + 1));
        break;
      }
    }
  }
  return { next, changed, failed };
}
