import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPage, github, resolveCategory, source, syncAnnouncements } from './github-announcements.mjs';

// In-memory fixtures only. Never load or write a production snapshot.
const full = 'Nesoriel/' + source.repository;
const cat = { id: 'fixture-id', slug: source.category, isAnswerable: false };
const meta = { full_name: full, visibility: 'public', private: false, fork: false, has_discussions: true };
const repo = {
  nameWithOwner: full,
  visibility: 'PUBLIC',
  isPrivate: false,
  isFork: false,
  hasDiscussionsEnabled: true,
  discussionCategories: { totalCount: 1, nodes: [cat] },
};
const response = (fields) => ({ data: { repository: { ...repo, ...fields } } });
const post = (number, extra = {}) => ({
  number,
  title: 'Fixture ' + number,
  bodyText: '测试样本 — test only',
  publishedAt: '2020-06-01T12:34:56Z',
  url: 'https://github.com/orgs/Nesoriel/discussions/' + number,
  authorAssociation: 'MEMBER',
  author: { __typename: 'User', login: 'fixture-member' },
  category: cat,
  repository: repo,
  ...extra,
});
const api = (nodes, options = {}) => ({
  metadata: async () => meta,
  query: async (query, vars) => {
    assert.equal(vars.repo, source.repository);
    if (query === resolveCategory) return response({});
    assert.equal(query, fetchPage);
    assert.ok(query.includes('categoryId:$id'));
    assert.equal(vars.id, cat.id);
    const more = nodes.length > 2 && !vars.cursor;
    return response({
      discussions: {
        nodes: vars.cursor ? nodes.slice(2) : nodes.slice(0, 2),
        totalCount: nodes.length,
        pageInfo: { endCursor: more ? 'next' : null, hasNextPage: more },
      },
    });
  },
  ...options,
});
const previous = [{ number: 55, title: 'previous' }];

test('resolve, paginate, sort on publication date, clip a plain summary and keep stable output', async () => {
  const sample = api([
    post(1),
    post(2),
    post(3, { publishedAt: '2021-01-01T00:00:00Z', bodyText: '<b>text</b>\n' + 'z'.repeat(280) }),
  ]);
  const { items, changed } = await syncAnnouncements([], sample);
  assert.equal(changed, true);
  assert.deepEqual(
    items.map((i) => i.number),
    [3, 2, 1],
  );
  assert.equal(items[0].summary.length, 220);
  assert.ok(!items[0].summary.includes('<'));
  assert.equal((await syncAnnouncements(items, sample)).changed, false);
  assert.ok(!JSON.stringify(items).includes('fixture-member'));
});

test('reject pins in other categories, ordinary users, bots, unpublished, foreign or private content', async () => {
  const sample = api([
    post(1, { category: { id: 'other' }, pinned: true }),
    post(2, { authorAssociation: 'NONE' }),
    post(3, { author: { __typename: 'Bot' } }),
    post(4, { publishedAt: null }),
    post(5, { isDraft: true }),
    post(6, { repository: { ...repo, visibility: 'PRIVATE' } }),
    post(7, { url: 'https://example.com/' }),
    post(8, { authorAssociation: 'COLLABORATOR' }),
    post(9, { authorAssociation: 'OWNER' }),
    post(10, { repository: { ...repo, nameWithOwner: 'other' } }),
    post(11, { author: null }),
  ]);
  const result = await syncAnnouncements([], sample);
  assert.deepEqual(
    result.items.map((i) => i.number),
    [9],
  );
  const allowed = await syncAnnouncements([], sample, { ...source, maintainers: ['fixture-member'] });
  assert.deepEqual(
    allowed.items.map((i) => i.number),
    [9, 8],
  );
});
test('editing, moving and deletion fully replace the feed', async () => {
  const { items } = await syncAnnouncements([], api([post(1), post(2)]));
  const edited = await syncAnnouncements(
    items,
    api([post(1, { title: 'Edited' }), post(2, { category: { id: 'different' } })]),
  );
  assert.equal(edited.changed, true);
  assert.equal(edited.items[0].title, 'Edited');
  assert.equal(edited.items.length, 1);
  const removed = await syncAnnouncements(edited.items, api([]));
  assert.deepEqual(removed.items, []);
  assert.ok(removed.changed);
});
test('revoke on private or disabled repository, retain on missing category without unfiltered query', async () => {
  for (const data of [null, { ...meta, private: true }, { ...meta, has_discussions: false }]) {
    const result = await syncAnnouncements(
      previous,
      api([], {
        metadata: async () => data,
        query: async () => {
          throw new Error('unexpected');
        },
      }),
    );
    assert.deepEqual(result.items, []);
    assert.equal(result.status, 'disabled');
  }
  const hidden = await syncAnnouncements(
    previous,
    api([], { query: async () => response({ isPrivate: true }) }),
  );
  assert.equal(hidden.status, 'disabled');
  assert.deepEqual(hidden.items, []);
  for (const payload of [
    response({ discussionCategories: { totalCount: 1, nodes: [{ ...cat, slug: 'general' }] } }),
    response({ discussionCategories: { totalCount: 1, nodes: [{ ...cat, isAnswerable: true }] } }),
  ]) {
    const result = await syncAnnouncements(
      previous,
      api([], {
        query: async (q) => {
          assert.equal(q, resolveCategory);
          return payload;
        },
      }),
    );
    assert.equal(result.status, 'missing');
    assert.deepEqual(result.items, previous);
    assert.equal(result.changed, false);
  }
});
test('a hidden or truncated cross-repository category listing is not a successful empty feed', async () => {
  for (const payload of [
    response({ hasDiscussionsEnabled: false }),
    response({ discussionCategories: { totalCount: 0, nodes: [] } }),
    response({ discussionCategories: { totalCount: 2, nodes: [cat] } }),
    { ...response({}), errors: [{ type: 'NOT_FOUND' }] },
  ]) {
    const result = await syncAnnouncements(previous, api([], { query: async () => payload }));
    assert.equal(result.status, 'unavailable');
    assert.deepEqual(result.items, previous);
  }
  const empty = await syncAnnouncements(previous, api([]));
  assert.equal(empty.status, 'synced');
  assert.equal(empty.categoryId, cat.id);
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.items, []);
});
test('partial, failed or incomplete responses cannot publish partial results', async () => {
  const working = api([post(1), post(2), post(3)]);
  for (const overrides of [
    {
      metadata: async () => {
        throw new Error('offline');
      },
    },
    { query: async () => ({ errors: [{ type: 'FORBIDDEN' }] }) },
    { query: async (q, v) => (v.cursor ? { errors: [{ type: 'RATE_LIMITED' }] } : working.query(q, v)) },
    {
      query: async (q) =>
        q === fetchPage
          ? response({ discussions: { totalCount: 1, nodes: [], pageInfo: { hasNextPage: false } } })
          : response({}),
    },
  ]) {
    const result = await syncAnnouncements(previous, { ...working, ...overrides });
    assert.equal(result.status, 'unavailable');
    assert.deepEqual(result.items, previous);
    assert.equal(result.changed, false);
  }
});
test('public probes are anonymous and only GraphQL receives the credential', async () => {
  const calls = [];
  const g = github(async (url, opts) => {
    calls.push({ url, opts });
    if (url.includes('/repos/')) return { ok: true, json: async () => meta };
    const { query, variables } = JSON.parse(opts.body);
    return { ok: true, json: () => api([post(1)]).query(query, variables) };
  }, 'fixture-credential');
  const result = await syncAnnouncements([], g);
  assert.equal(result.items.length, 1);
  assert.equal(calls[0].opts.headers?.Authorization, undefined);
  assert.ok(
    calls
      .slice(1)
      .every(
        ({ url, opts }) =>
          url === 'https://api.github.com/graphql' &&
          opts.headers.Authorization === 'Bearer fixture-credential' &&
          opts.redirect === 'error',
      ),
  );
  assert.ok(!JSON.stringify(result).includes('fixture-credential'));
  const unavailable = await syncAnnouncements(
    previous,
    github(async () => ({ status: 404 }), ''),
  );
  assert.deepEqual(unavailable.items, []);
});
