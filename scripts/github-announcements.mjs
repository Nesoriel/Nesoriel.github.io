import config from '../src/data/discussion-source.json' with { type: 'json' };
export const source = config;

const identity = 'nameWithOwner visibility isPrivate isFork hasDiscussionsEnabled';
const category = 'discussionCategories(first:100) { totalCount nodes { id slug isAnswerable } }';
export const resolveCategory = `query Category($repo:String!) {
  repository(owner:"Nesoriel",name:$repo){ ${identity} ${category} }
}`;
export const fetchPage = `query Announcements($repo:String!,$id:ID!,$cursor:String) {
  repository(owner:"Nesoriel",name:$repo) {
    ${identity} ${category}
    discussions(categoryId:$id,first:50,after:$cursor,orderBy:{field:CREATED_AT,direction:DESC}) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        number title bodyText publishedAt url authorAssociation
        author { __typename login }
        category { id }
        repository { nameWithOwner visibility }
      }
    }
  }
}`;

export function github(request = fetch, token = process.env.DISCUSSIONS_TOKEN) {
  const options = () => ({ redirect: 'error', signal: globalThis.AbortSignal.timeout(18000) });
  return {
    async metadata(repo) {
      // Confirm anonymous visibility separately from any token's private access.
      const response = await request('https://api.github.com/repos/Nesoriel/' + repo, {
        ...options(),
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (response.status === 404 || response.status === 410 || response.status === 301) return null;
      if (!response.ok) throw new Error('public lookup failed');
      return response.json();
    },
    async query(query, variables) {
      if (!token) throw new Error('missing token');
      const response = await request('https://api.github.com/graphql', {
        ...options(),
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
      });
      if (!response.ok) throw new Error('GraphQL request failed');
      return response.json();
    },
  };
}

function plain(value, limit) {
  if (typeof value !== 'string') throw new Error('incomplete text');
  const chars = [
    ...value
      .replace(/\s+/gu, ' ')
      .replace(/[\p{Cc}\p{Cf}]/gu, '')
      .replaceAll('<', '‹')
      .replaceAll('>', '›')
      .trim(),
  ];
  return chars.length > limit ? chars.slice(0, limit - 1).join('') + '…' : chars.join('');
}

function notice(node, config, id) {
  const { number, author, authorAssociation, category, repository, publishedAt, url } = node;
  if (!author || author.__typename !== 'User' || !author.login || node.isDraft || !publishedAt) return;
  if (
    !['OWNER', 'MEMBER'].includes(authorAssociation) &&
    !(authorAssociation === 'COLLABORATOR' && config.maintainers.includes(author.login))
  )
    return;
  const name = 'Nesoriel/' + config.repository;
  if (repository?.nameWithOwner !== name || repository.visibility !== 'PUBLIC' || category?.id !== id) return;
  if (!Number.isSafeInteger(number) || number < 1 || !Number.isFinite(Date.parse(publishedAt)))
    throw new Error('invalid metadata');
  if (Date.parse(publishedAt) > Date.now()) return;
  if (
    ![name, 'orgs/Nesoriel'].some((path) => url === 'https://github.com/' + path + '/discussions/' + number)
  )
    return;
  const title = plain(node.title, 160);
  if (!title) return;
  return { number, title, summary: plain(node.bodyText, 220), date: publishedAt, source: url };
}

function inspect(payload, config) {
  const repo = payload.data?.repository;
  if (
    repo &&
    (repo.isPrivate === true ||
      repo.visibility === 'PRIVATE' ||
      repo.visibility === 'INTERNAL' ||
      repo.isFork === true)
  )
    return null;
  // A token scoped to the website may see the public repository but not
  // its Discussions. A hidden category must never erase a valid snapshot.
  if (payload.errors?.length) {
    const code = payload.errors[0]?.type;
    throw new Error(['NOT_FOUND', 'FORBIDDEN', 'RATE_LIMITED'].includes(code) ? code : 'partial query');
  }
  if (repo?.hasDiscussionsEnabled === false) throw new Error('Discussions not visible to GraphQL');
  if (
    !repo ||
    repo.isPrivate !== false ||
    repo.isFork !== false ||
    repo.visibility !== 'PUBLIC' ||
    repo.hasDiscussionsEnabled !== true
  )
    throw new Error('incomplete metadata');
  if (repo.nameWithOwner !== 'Nesoriel/' + config.repository) return null;
  const list = repo.discussionCategories;
  if (!Array.isArray(list?.nodes) || !list.nodes.length || list.totalCount !== list.nodes.length)
    throw new Error('empty or incomplete category list');
  const cat = list.nodes.find((node) => node.slug === config.category);
  if (!cat) throw new Error('category not found');
  if (!cat?.id) throw new Error('incomplete category');
  if (cat.isAnswerable !== false) throw new Error('category not found');
  return { ...repo, discussionCategory: cat };
}

export async function syncAnnouncements(previous, api = github(), config = source) {
  const { repository: repo, category: slug } = config;
  if (!/^[.a-z0-9_-]+$/i.test(repo) || repo === '.' || repo === '..' || !slug)
    throw new Error('invalid source configuration');
  const save = (items, status) => ({
    items,
    status,
    changed: JSON.stringify(previous) !== JSON.stringify(items),
  });
  try {
    const meta = await api.metadata(repo);
    if (
      meta === null ||
      meta.private === true ||
      meta.fork === true ||
      ['private', 'internal'].includes(meta.visibility) ||
      meta.has_discussions === false
    )
      return save([], 'disabled');
    if (
      meta.full_name !== 'Nesoriel/' + repo ||
      meta.private !== false ||
      meta.visibility !== 'public' ||
      meta.fork !== false ||
      meta.has_discussions !== true
    )
      throw new Error('incomplete source');
    const resolved = inspect(await api.query(resolveCategory, { repo }), config);
    if (!resolved) return save([], 'disabled');
    const id = resolved.discussionCategory.id;
    let cursor = null,
      count = 0,
      total;
    const items = [],
      seen = new Set();
    for (let page = 0; page < 100; page++) {
      const result = inspect(await api.query(fetchPage, { repo, id, cursor }), config);
      if (!result) return save([], 'disabled');
      if (result.discussionCategory.id !== id) return save(previous, 'missing');
      const { nodes, pageInfo, totalCount } = result.discussions;
      if (
        !Number.isSafeInteger(totalCount) ||
        !Array.isArray(nodes) ||
        typeof pageInfo?.hasNextPage !== 'boolean' ||
        (page > 0 && total !== totalCount)
      )
        throw new Error('inconsistent page');
      total = totalCount;
      for (const node of nodes) {
        if (!node || seen.has(node.number)) throw new Error('inconsistent nodes');
        seen.add(node.number);
        count++;
        const item = notice(node, config, id);
        if (item) items.push(item);
      }
      if (!pageInfo.hasNextPage) {
        if (count !== total) throw new Error('incomplete result');
        const snapshot = save(
          items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.number - a.number),
          'synced',
        );
        return { ...snapshot, categoryId: id, total };
      }
      if (!pageInfo.endCursor || pageInfo.endCursor === cursor) throw new Error('invalid cursor');
      cursor = pageInfo.endCursor;
    }
    throw new Error('too many pages');
  } catch (error) {
    if (error?.message === 'category not found') return save(previous, 'missing');
    // Only expose known diagnostics, never response bodies or credentials.
    const reason = [
      'partial query',
      'NOT_FOUND',
      'FORBIDDEN',
      'RATE_LIMITED',
      'Discussions not visible to GraphQL',
      'empty or incomplete category list',
    ].includes(error?.message)
      ? error.message
      : 'request or validation failed';
    return { ...save(previous, 'unavailable'), reason };
  }
}
