import type { Locale } from '../config/site';

// Optional editorial summaries. The event kind is part of the key so that a
// merged pull request never inherits its former draft description.
export const summaries: Record<string, Record<Locale, string>> = {
  'vardiel/merged/34': {
    'zh-cn': '路线图明确了自动恢复的授权和复查步骤。现有工具仍以只读诊断为主。',
    en: 'The roadmap now specifies approval and verification steps for recovery. Current tools run read-only checks.',
  },
  'vigilia/draft/9': {
    'zh-cn': '草案通过监听 Noctalia v5 的锁屏事件，避免锁屏期间提前撤防。',
    en: 'The proposed Noctalia v5 integration keeps monitoring armed until the session actually unlocks.',
  },
  'vigilia/merged/7': {
    'zh-cn': '现在会记录摄像头实际采用的画面格式和分辨率。',
    en: 'Vigilia now logs the capture format and resolution the camera actually uses.',
  },
  'nivora/merged/10': {
    'zh-cn': '新增租户隔离检查和并发测试工具，可测量流式回复的首字延迟。',
    en: 'New tools check tenant isolation and measure time to first token under concurrent load.',
  },
  'autoqa/design/65f049efc4613b5600d692c34d026f2c8c4e63ab': {
    'zh-cn': '新增站点配置示例，列出检查页面、截图和报告选项。仓库目前只有方案与示例。',
    en: 'A sample configuration lists pages, screenshots and report options. Only the design and examples are available.',
  },
  'astralith/commit/a4732af6d05d9e0cabc7fc4dc524809ce314102e': {
    'zh-cn': 'v1.0.8 发布后，主分支改进了参数表单和 JSON 错误提示。',
    en: 'Parameter forms and JSON error messages were improved on the main branch after the last release.',
  },
  'neurolink/commit/c70ba939b4aafce71f60aeaa4ae952389648e7f1': {
    'zh-cn': '新增交互式玩家查询，可直接在终端查看玩家数据。',
    en: 'An interactive lookup now shows player statistics directly in the terminal.',
  },
  'vardiel/merged/15': {
    'zh-cn': '加入 Loki 就绪检查和日志流概览，查询时无需读取日志正文。',
    en: 'New Loki checks report readiness and summarize streams without reading log lines.',
  },
  'vigilia/merged/6': {
    'zh-cn': '安装前会检查所需依赖，避免依赖缺失时只安装部分组件。',
    en: 'The installer checks for missing dependencies before making changes.',
  },
  'nivora/merged/9': {
    'zh-cn': '支持将对话记录和脱敏后的审计信息保存到 SQLite 或 PostgreSQL。',
    en: 'Conversations and sanitized audit records can now be stored in SQLite or PostgreSQL.',
  },
};
