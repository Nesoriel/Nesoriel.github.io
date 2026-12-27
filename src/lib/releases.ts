import type { Locale } from '../config/site';
import snapshot from '../data/github-progress.json';

export const astralith = {
  syncedAt: snapshot.astralith.syncedAt,
  releases: snapshot.astralith.events
    .filter((e) => e.kind === 'release')
    .reverse()
    .map((e) => ({ tag: e.ref, date: e.date, title: e.title, url: e.source })),
};

const summaries: Record<string, [string, string]> = {
  'v0.1.0': ['搭起运维服务和控制台的基础框架。', 'Introduced the FastAPI service and Vue console.'],
  'v0.2.2': ['完善任务执行流程并修复稳定性问题。', 'Refined job execution and fixed stability issues.'],
  'v0.5.0': ['加入登录、写入鉴权和定时任务。', 'Added sign-in, write authorization and scheduled tasks.'],
  'v1.0.0': [
    '新增 GitOps 仓库同步、差异预览与策略规划。',
    'Added GitOps repository sync, diff previews and policy planning.',
  ],
  'v1.0.5': ['加入总览面板，完善各项工作台。', 'Added a dashboard overview and completed the workbenches.'],
  'v1.0.8': ['优化工作台的操作反馈。', 'Improved feedback on workbench actions.'],
};
export const releaseSummary = (r: { tag: string; title: string }, locale: Locale) =>
  summaries[r.tag]?.[locale === 'zh-cn' ? 0 : 1] ??
  (r.title !== r.tag
    ? r.title
    : locale === 'zh-cn'
      ? '查看此版本的完整发布说明。'
      : 'Read the full release notes for this version.');
