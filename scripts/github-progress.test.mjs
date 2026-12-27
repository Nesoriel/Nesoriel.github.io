import { test } from 'node:test';
import assert from 'node:assert/strict';
import { client, collect, refresh } from './github-progress.mjs';

const date = '2026-01-02T00:00:00Z';
const newer = '2026-01-03T00:00:00Z';
const release = (tag = 'v1') => ({
  draft: false,
  prerelease: false,
  published_at: date,
  tag_name: tag,
  html_url: 'https://github.com/Nesoriel/astralith/releases/tag/' + tag,
  author: { type: 'Bot' },
});
const pr = (number, props = {}) => ({
  number,
  state: 'closed',
  merged_at: date,
  created_at: date,
  title: 'Add server checks',
  base: { ref: 'main' },
  ...props,
});
const commit = (sha = 'a', title = 'feat: new dashboard') => ({
  sha: sha.repeat(40),
  parents: [{}],
  commit: { committer: { date: newer }, message: title },
});
const fixture =
  ({ releases = [release()], pulls = [], commits = [commit()] } = {}) =>
  async (path) => {
    if (!path.includes('/'))
      return {
        visibility: 'public',
        private: false,
        fork: false,
        full_name: 'Nesoriel/' + path,
        default_branch: 'main',
      };
    if (path.includes('/releases?')) return releases;
    if (path.includes('/pulls?')) return pulls;
    if (path.includes('/commits?')) return commits;
    throw new Error('unexpected path');
  };

test('official releases survive bot publishing, prereleases, drafts and PR duplicates do not', async () => {
  const read = fixture({
    releases: [release(), { ...release('beta'), prerelease: true }, { ...release('draft'), draft: true }],
    pulls: [
      pr(1, { merge_commit_sha: 'a'.repeat(40) }),
      pr(2, { user: { type: 'Bot' } }),
      pr(3, { merged_at: null }),
    ],
    commits: [
      commit(),
      commit('b', 'chore: dependencies'),
      { ...commit('c'), author: { type: 'Bot' } },
      commit('d', 'feat: server checks (#1)'),
    ],
  });
  assert.deepEqual(
    (await collect('astralith', read)).map((e) => e.ref),
    ['PR #1', 'v1'],
  );
});

test('only trusted open work is featured and cannot be mistaken for a merge', async () => {
  const proposal = {
    merged_at: null,
    state: 'open',
    head: { repo: { full_name: 'Nesoriel/vigilia' } },
    author_association: 'MEMBER',
    draft: true,
  };
  const read = fixture({
    releases: [],
    pulls: [pr(1, proposal), pr(2, { ...proposal, author_association: 'NONE' }), pr(3)],
    commits: [{ ...commit(), parents: [{}, {}] }],
  });
  assert.deepEqual(
    (await collect('vigilia', read)).map((e) => e.kind),
    ['draft', 'merged'],
  );
});

test('follow pagination, skip quiet results and never leak token or response body', async () => {
  let pages = 0;
  const read = client(async (url, options) => {
    assert.ok(url.startsWith('https://api.github.com/repos/Nesoriel/'));
    assert.equal(options.redirect, 'error');
    if (url.includes('releases?')) {
      pages++;
      return {
        ok: true,
        json: async () => (url.includes('page=2') ? [release()] : Array(100).fill({ draft: true })),
      };
    }
    return { ok: true, json: async () => fixture()(url.split('Nesoriel/')[1]) };
  }, 'test-only');
  const events = await collect('astralith', read);
  assert.equal(pages, 2);
  assert.ok(!JSON.stringify(events).includes('test-only'));
  assert.equal(events[1].ref, 'v1');
});

test('new release updates one snapshot, a repeat is byte stable, another repository can fail', async () => {
  const names = ['astralith', 'vardiel'];
  const read = fixture();
  const first = await refresh({}, { names: ['astralith'], read, now: () => date });
  const before = {
    ...first.next,
    vardiel: { syncedAt: date, events: [{ kind: 'commit', source: 'cached' }] },
  };
  const updated = fixture({ releases: [release(), { ...release('v2'), published_at: newer }] });
  const partial = async (path) => {
    if (path.startsWith('vardiel')) throw new Error('offline');
    return updated(path);
  };
  const second = await refresh(before, { names, read: partial, now: () => newer });
  assert.deepEqual(second.changed, ['astralith']);
  assert.deepEqual(second.failed, ['vardiel']);
  assert.deepEqual(second.next.vardiel, before.vardiel);
  assert.equal(second.next.astralith.events[0].ref, 'v2');
  const again = await refresh(second.next, { names, read: partial });
  assert.deepEqual(again.changed, []);
  assert.equal(JSON.stringify(again.next), JSON.stringify(second.next));
});

test('offline, rate limits, private or forked repos and invalid lists preserve known evidence', async () => {
  const names = ['astralith', 'vigilia'];
  const before = {
    astralith: { syncedAt: date, events: [{ kind: 'release', source: release().html_url }] },
    vigilia: { syncedAt: date, events: [] },
  };
  let requests = 0;
  const limited = client(async () => {
    requests++;
    return { ok: false, status: 429 };
  }, '');
  for (const read of [
    limited,
    async () => {
      throw new Error('network down');
    },
    async () => ({ private: true }),
    async () => ({ fork: true }),
  ]) {
    const result = await refresh(before, { names, read });
    assert.deepEqual(result.failed, names);
    assert.deepEqual(result.next, before);
  }
  assert.equal(requests, 1);
  for (const releases of [
    [],
    [release('v2')],
    [release(), release()],
    [{ ...release(), html_url: 'https://example.org' }],
  ]) {
    const result = await refresh(before, { names: ['astralith'], read: fixture({ releases }) });
    assert.deepEqual(result.next, before);
    assert.deepEqual(result.failed, ['astralith']);
  }
  await assert.rejects(collect('other', fixture()));
});

test('clip long external text, discard bodies and construct links from known IDs', async () => {
  const events = await collect(
    'neurolink',
    fixture({ releases: [], commits: [commit('c', 'feat: ' + 'x'.repeat(140) + '\nBODY')] }),
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].title.length, 120);
  assert.ok(!events[0].title.includes('BODY'));
  assert.ok(events[0].source.endsWith('/commit/' + 'c'.repeat(40)));
});
test('missing merge history or invalid input cannot silently erase the project', async () => {
  const names = ['vigilia'];
  const previous = { vigilia: { syncedAt: date, events: [{ kind: 'merged', source: 'known' }] } };
  const partial = await refresh(previous, { names, read: fixture({ releases: [] }) });
  assert.deepEqual(partial.next, previous);
  assert.deepEqual(partial.failed, names);
});

test('render only a plain public subject, with no markup, control codes or commit body', async () => {
  const read = fixture({ releases: [], commits: [commit('a', 'fix: <em>demo</em>\u202e\nprivate details')] });
  const [event] = await collect('neurolink', read);
  assert.equal(event.title, 'fix: ‹em›demo‹/em›');
});
