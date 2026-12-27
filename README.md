# Nesoriel 网站

Nesoriel 是一个基于 **Astro + TypeScript + Tailwind CSS + MDX** 构建的静态组织官网项目，用同一套代码同时生成两个正式站点：

- `https://nesoriel.com`：全球站，部署到 GitHub Pages
- `https://nesoriel.cn`：中国大陆站，部署到 EdgeOne Pages

这两个域名对应的是 **同一个 Nesoriel 官方网站**，共享项目目录、开发进度、组织公告和历史存档。`nesoriel.com` 的无前缀路径默认英文，`nesoriel.cn` 的无前缀路径默认简体中文；两个域名都同时生成 `/en/` 与 `/zh-cn/` 路径并支持语言切换。

---

## 群岛之光

圆弧、金星和群岛延续组织头像的视觉意象。首页的夜海与项目页的象牙色海图保留固定画面配色，正文、目录、菜单与页脚跟随深色、浅色或系统主题。海图航线连接本期精选，组织的其他项目保留在 `/projects/#directory`。

- 三岛按 Astralith、Vardiel、Vigilia 排列。修改精选时同步维护 `src/lib/atlas/islands.ts`、双语项目条目和 `Atlas.astro` 的锚点。`public/atlas/chart.webp` 与 `src/data/coasts.json` 使用同一套 1254 × 1254 坐标，海岸采用绝对 M/L/Z 路径。`relief.ts` 中的山脊点记录横坐标、纵坐标和相对高度。
- 地层与进度页共用 `src/data/github-progress.json`。Astralith 的正式发布按时间从早到晚生成地层，排除草稿与预发布。运行 `pnpm collect:releases` 可单独刷新 Astralith 的进度与发布。可选的中英版本摘要放在 `src/lib/releases.ts`。
- `/projects/#vardiel` 和 `/projects/astralith/#v1.0.0` 可直接分享。方向键切换岛屿与版本，时间轴支持拖动及 Home / End。无 WebGL 时保留 SVG 地层，无脚本时可沿锚点浏览完整发布列表。减少动态效果时跳过海浪和镜头。菜单可暂停海浪。
- 维护时核对双域构建、语言链接、手机触控、禁用脚本的导航和原始发布地址。旧 LWE、Proxio 页面仅作历史索引，确认归属与项目用途后再补仓库链接。

### 导航与页脚

页首菜单和页脚索引共用 `src/i18n/ui.ts` 的双语导航，新增入口时同步为 `NavIcon.astro` 补图标。页脚按正文宽度排版。语言、项目和首页链接从页首同步岛屿或版本片段。回到顶部保留选择。部署与构建说明见下文，备案信息仍由站点配置控制。

### 组织标志与浏览器图标

- 夜海左上角使用 `atlas/Logo.astro` 的方标。按原版 `public/nesoriel.png`（1254 × 1254）左上角起算，从 (300, 160) 取 654 × 654 像素，去除纸白并沿用夜海浅墨，等比缩至 `public/brand/island-night.webp`。保留细弧、星山间隙、四粒金点、远近群岛和双浪，仅去掉下方字标及其 i 上的金星。中央大标题及金星由 `Wordmark.astro` 独立呈现。
- 内页和页脚使用同套 `public/nesoriel_header.png` 导出的透明横标，保留完整字标。海图固定深墨，其余随页面主题切换。两张母图保留原样。
- 浏览器图标独立适配。`public/favicon.svg` 按标签栏明暗调整颜色，`public/favicon.ico` 用中间色提供 16、32、48、64、128、256 像素回退。更新时同步导出全部尺寸并递增 `BaseLayout.astro` 中两条链接的版本号，在深浅背景按 1× 检查 16 和 32 像素下的悬星、细弧与前后山海。

菜单沿用原生 `details`。Esc 或点击空白处关闭并返回菜单按钮，Tab 可自然离开。短屏允许面板内部滚动。主题三选一，系统模式跟随设备。海浪开关只在首页绘制可用时显示，暂停仅影响当前页面。维护时在 320 × 568 和横屏下复核触控范围、键盘焦点、选岛与语言切换。

### 首页互动与回退

首页副标题定为「群岛以光通信」和 “The islands speak in light.”。点按航灯或编号、用键盘激活时，微光从选中的岛出发，依次点亮另外两座岛，按 01 → 02 → 03 → 01 的顺序只走两段。回应只改变灯光，链接和当前项目始终属于起点。悬停、焦点预览及恢复网址片段不重播。

`src/lib/atlas/signals.ts` 读取实际灯位、水面上缘和项目文字位置，以浏览器原生动画同步光点与倒影。更换原画或裁切时，同时校准桌面和手机的 `shores` 靠岸横坐标。换岛、缩放、进入后台或水面离屏时结束传光。主动暂停海浪、减少动态效果或不支持路径动画时只保留静态选灯和航线。主动暂停以菜单开关的 `aria-checked="false"` 为准。慢帧保护或 WebGL 上下文丢失会自动关闭海浪，仍可点灯传光，不重启海浪绘制。

在夜海上轻划或点按，波纹沿浪向扩散并改变倒影。触屏保留纵向滚动和双指缩放。点山岸航灯或底部编号可选岛，鼠标移到项目名上或用 Tab 聚焦也可预览用途。项目名始终直达详情。键盘可用空格或回车点灯，按 ↑ 聚焦「探索项目」，按 Esc 清除选择。

- 首页和海图共用项目 slug 作为网址片段，例如 `/zh-cn/#vardiel` 和 `/zh-cn/projects/#vardiel`。切换岛屿时用 `replaceState` 更新当前记录。「返回海面」带回海图当前选岛，浏览器后退回到出发时的选择。无片段时沿用默认海图。两页在解析时定位金星，支持跨文档视图过渡的浏览器会在导航时移动它。
- `HomePage.astro` 中的 `landings` 按精选顺序记录宽屏和窄屏坐标，每轴从 0 到 1000。更换夜海或调整 `sea.css` 裁切时，核对峰顶、灯塔、倒影和航线端点。用途沿用双语项目的 `description`，保持简短以适应窄屏。
- `tide.ts` 将触点传入原有海浪着色器，单次最多保留 12 个采样，每个在 1.6 秒内衰减。离屏、切到后台或 30 秒无输入即停绘。菜单暂停、减少动态效果、低性能设备或 WebGL 2 不可用时，静态海景仍支持选岛和导航。禁用脚本时航灯与项目名直接打开详情，「探索项目」仍通往完整海图与目录。

## 1. 项目目标

本项目用于维护 Nesoriel 的官方静态网站，目标包括：

- 展示组织项目、开发进度与正式公告，保留历史链接
- 通过 Astro Content Collections 管理结构化内容
- 从公开来源同步项目进度与组织公告
- 以纯静态方式输出页面、RSS、Sitemap 与搜索索引
- 静态生成英文与简体中文页面
- 在全球站与中国大陆站之间复用相同主内容
- 保持部署简单、构建稳定、长期可维护

本项目**不支持**以下模式：

- 不存在单独的“备案版内容站”
- 不存在单独的“技术笔记模式”
- 不允许仅在 `nesoriel.cn` 隐藏组织身份或移除项目作品集
- 不允许通过 IP、地区、User-Agent、URL 参数、localStorage 或隐藏开关做运行时内容切换

---

## 2. 技术栈

- **Astro**：静态站点生成
- **TypeScript**：类型安全与配置约束
- **Tailwind CSS**：样式系统
- **MDX**：内容编写
- **Astro Content Collections**：项目与笔记内容建模
- **pnpm**：依赖管理与脚本执行

设计原则：

- 静态优先
- 内容结构清晰
- JavaScript 最小化
- 双域名部署但单一主内容
- 易维护、易迁移、易审查

---

## 3. 目录与内容结构

典型内容结构如下：

```text
src/
  config/
    site.ts              # 站点统一配置入口
    pulse.ts             # Pulse 跟踪仓库配置（如项目已启用）
  data/
    pulse/               # Pulse 生成数据 JSON
  i18n/
    ui.ts                # 双语 UI 文案
  content/
    projects/            # 项目内容
    notes/               # Notes / 记录与决策内容
  views/                 # 复用的页面视图组件
scripts/
  collect-pulse.mjs      # 采集并生成 Pulse 数据
  pulse-repositories.mjs # Pulse 跟踪仓库清单
.github/
  archive/
    collect-pulse.yml    # 已注释停用的 Pulse 工作流
```

推荐页面能力：

```text
/
/projects/
/projects/[slug]/
/progress/
/announcements/
/notes/
/notes/[slug]/
/about/
/rss.xml
/sitemap-index.xml
/search.json
/en/
/en/projects/
/en/projects/[slug]/
/en/progress/
/en/announcements/
/en/notes/
/en/notes/[slug]/
/en/about/
/en/search/
/en/rss.xml
/en/search.json
/zh-cn/
/zh-cn/projects/
/zh-cn/projects/[slug]/
/zh-cn/progress/
/zh-cn/announcements/
/zh-cn/notes/
/zh-cn/notes/[slug]/
/zh-cn/about/
/zh-cn/search/
/zh-cn/rss.xml
/zh-cn/search.json
```

站点配置必须集中在：

```text
src/config/site.ts
```

不要在多个组件中散落读取 `process.env` 或 `import.meta.env`。

---

## 4. 本地开发

### 4.1 环境要求

- Node.js 22.12.0 或更高版本
- pnpm 10 或更高版本

### 4.2 安装依赖

```bash
pnpm install
```

### 4.3 启动开发环境

```bash
pnpm dev
```

默认会启动 Astro 本地开发服务器，用于预览页面、调试样式与检查内容路由。

### 4.4 常用命令

```bash
pnpm dev
pnpm build
pnpm build:github
pnpm build:edgeone
pnpm preview
pnpm check
pnpm lint
pnpm format
```

命令说明：

- `pnpm dev`：启动本地开发服务器
- `pnpm build`：执行默认静态构建
- `pnpm build:github`：按 GitHub Pages 目标构建并写入 `dist/CNAME`
- `pnpm build:edgeone`：按 EdgeOne Pages 目标构建
- `pnpm preview`：本地预览构建产物
- `pnpm check`：运行 Astro 类型与内容检查
- `pnpm lint`：运行代码规范检查
- `pnpm format`：格式化项目文件

---

## 5. 环境变量

本项目通过环境变量控制站点部署目标与合规信息，但**不用于切换主内容模式**。

推荐变量如下：

```env
SITE_URL=https://nesoriel.com
SITE_NAME=Nesoriel
SITE_DOMAIN=nesoriel.com
SITE_TARGET=global
ICP_RECORD=
PSB_RECORD=
```

### 5.1 全球站示例

```env
SITE_URL=https://nesoriel.com
SITE_NAME=Nesoriel
SITE_DOMAIN=nesoriel.com
SITE_TARGET=global
ICP_RECORD=
PSB_RECORD=
```

### 5.2 中国大陆站示例

```env
SITE_URL=https://nesoriel.cn
SITE_NAME=Nesoriel
SITE_DOMAIN=nesoriel.cn
SITE_TARGET=cn
ICP_RECORD=请替换为真实备案号
PSB_RECORD=请替换为真实公安备案号，可选
```

### 5.3 变量使用规则

- `SITE_URL`：用于 canonical、Open Graph、RSS、Sitemap 等绝对 URL 输出
- `SITE_NAME`：站点名称
- `SITE_DOMAIN`：域名标识与部署相关输出
- `SITE_TARGET`：**仅可用于元数据、部署输出、备案/合规信息展示，以及无前缀路径的默认语言**
- `ICP_RECORD`：ICP备案号，仅在需要展示时使用
- `PSB_RECORD`：公安备案号，可选

严格限制：

- 不要用 `SITE_TARGET` 控制项目列表、笔记列表或组织介绍内容
- 不要为 `cn` 目标创建单独内容源
- 不要让 `nesoriel.cn` 退化为“仅笔记站”
- 不要通过 IP、地区、User-Agent、localStorage 或隐藏开关切换语言或内容

---

## 6. 国际化

当前支持两种语言：

- `en`：英文
- `zh-cn`：简体中文

构建规则：

- `pnpm build:github` 使用 `SITE_TARGET=global`，无前缀路径默认英文
- `pnpm build:edgeone` 使用 `SITE_TARGET=cn`，无前缀路径默认简体中文
- 两个构建都会生成 `/en/` 与 `/zh-cn/` 的完整页面、RSS 和搜索索引
- 语言切换使用显式链接，不依赖运行时地域判断

内容规则：

- 同一个项目或笔记的双语条目应共享 `translationKey` 与 `slug`
- 不同语言可以有各自的标题、摘要、正文与分类文案
- 隐藏项目和草稿笔记规则对所有语言一致
- 不允许只在某一个部署目标移除某种语言或某类主内容

---

## 7. 内容管理

项目目录、开发进度和组织公告在两域共享内容。旧工程记录与 Pulse 通过「关于」和搜索进入。存档仍保留原始地址。

### 自动同步项目进度

- 在 `scripts/github-progress.mjs` 的 `projects` 中维护官网展示的组织公开仓库白名单。双语 MDX 的 slug 必须等于仓库名。新增项要核对归属、用途和公开性，再运行 `pnpm sync:progress` 生成首份快照。隐藏或归档项目时也移除白名单项及其快照。当前项目缺少来源时构建会报错。
- `scripts/sync-progress.mjs` 仅请求 GitHub REST API，检查仓库为 Nesoriel 所有、公开、非 fork。正式 Release 允许机器人代发。PR 仅使用目标为默认分支的合并成果和组织成员、所有者或协作者在同仓提出的公开工作。跳过依赖机器人、常规维护和重复合并提交。PR 与发布每页 100 条，最多 20 页，超限保留旧快照。
- 每个项目保留正式发布、最多两条近期合并和一条开放提案。从默认分支最近 50 个提交里补充晚于最新合并或发布的首条有效变化。没有正式版时仍展示真实的 PR 或提交。首页与目录按类型摘要，`/progress/` 按项目展示时间线。点亮航灯后可以直达该项目进度。
- 事件时间依次取实际发布、合并、提案创建或提交者时间。各仓 `syncedAt` 仅在入选数据变化时记录成功同步的 UTC 时间。无变化不写文件。遇到超时、限流、空结果、合并记录缺失或正式版本丢失，保留对应仓库的旧数据和时间。全部失败或新仓没有有效快照时同步退出失败。正常静态构建和访客浏览不请求 GitHub。
- 只存公开标题、时间、类型和来源。新记录默认显示 GitHub 原题，双语标签自动生成。可在 `src/data/progress.ts` 按 `仓库/类型/PR号或完整提交SHA` 补充可选双语摘要。草案转为合并后不会继承旧草案文案。不要从推送时间推断完成度。
- 运行 `pnpm test:progress` 测试新增、分页、去重和回退。联网复查可连续执行两次 `pnpm sync:progress` 并比较文件。可选的 `GITHUB_TOKEN` 只由同步进程读取，不放入站点变量、快照或浏览器。

### 首次启用定时任务

`.github/workflows/sync-progress.yml` 仅在默认分支 main 上按 UTC 00、06、12、18 时的第 17 分运行，也可在 Actions 手动触发。先确认工作流已进入默认分支、Actions 和 Pages 已启用、仓库规则允许刷新任务用内置令牌写入 main，并检查 CNB 与 EdgeOne 的现有密钥。若分支保护禁止机器人推送，任务会失败，不会强推或绕开规则。工作流在本地分支上不会启用远程调度。

刷新任务仅暂存进度和公告两份快照。没有差异就跳过提交与发布。有变化且推送成功时，直接调用可复用的 `deploy.yml`。由内置令牌产生的 push 不会再触发普通 push 工作流，参见 [GitHub 事件说明](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)。发布队列读取最新 main，将实际构建 SHA 固定给 CNB，避免读取同步前的调用者 SHA。普通 main 推送仍按原路径发布。若提交成功但后续发布失败，重跑失败的发布作业，无变化的定时任务不会重复部署。

### 从 GitHub Discussions 同步组织公告

在 [组织的 Announcements 分类](https://github.com/orgs/Nesoriel/discussions/categories/announcements) 发布正式公告。请把主要信息放在正文开头。网站直接保留原帖标题、发布时间、纯文本摘要和链接，中英文界面使用同一原文，无需重复维护。需要双语时请在原帖中提供。最近三条进入首页，全部公告、搜索、RSS 以及 `/announcements/#notice-<帖号>` 随同一批构建更新。

- `src/data/discussion-source.json` 配置组织内的公开源仓库、分类 slug 和经核实的外部维护者登录名。当前来源是 `Nesoriel/.github` 的 `announcements`。更换来源时，组织所有者需在 [组织 Discussions 设置](https://docs.github.com/en/organizations/managing-organization-settings/enabling-or-disabling-github-discussions-for-an-organization) 选择公开仓库，并确认该分类的格式为 Announcement，仅维护者和管理员能发帖。GitHub 的 DiscussionCategory 字段没有独立的公告格式标识，不能用普通讨论分类替代。
- 脚本先匿名确认仓库公开，再通过 [GraphQL](https://docs.github.com/en/graphql/guides/using-the-graphql-api-for-discussions) 由 slug 解析分类 ID。每页只请求该 ID 下的 50 条主题，最多 100 页，复查仓库、分类、发布时间和作者。只接受个人账号的 OWNER、MEMBER，或显式配置的 COLLABORATOR。评论、其他分类的置顶讨论、机器人和未发布内容不进入快照。摘要取 bodyText 的前 220 字符，不渲染外部 HTML。
- 初次启用后在 main 手动运行一次刷新并核对公告步骤。工作流优先使用仓库 Actions Secret `DISCUSSIONS_TOKEN`，否则尝试内置令牌并声明 `discussions: read`。[内置令牌的授权范围限于工作流仓库](https://docs.github.com/en/actions/concepts/security/github_token)。跨仓库读取公共数据需在实际 runner 验证，若出现授权错误，请给官网配置仅覆盖源仓库、Discussions 只读和必要 Metadata 只读的细粒度令牌，按组织策略完成审批。不要授予公告写权限。该密钥只传给公告步骤，不用于提交或部署。内置令牌的 `contents: write` 用于保存官网快照。
- 本地在同步进程环境提供 `DISCUSSIONS_TOKEN` 后运行 `pnpm sync:announcements`。完整成功的查询按发布时间倒序替换 `src/data/announcements.json`，编辑、删除、移出分类会同步反映。已确认的仓库撤下、转私有、停用讨论会清空展示。分类缺失、暂时失联、限流、令牌错误与分页不完整保留上次完整结果，不会改抓全部讨论。
- 项目进度和公告分步同步。任一来源读取失败会标记工作流失败，另一来源有变化仍可发布。公告成功时日志包含分类 ID 和筛选前的讨论数量。无差异时不提交、不部署。运行 `pnpm test:sync` 测试两种来源，随后运行 `pnpm check`、`pnpm lint`、`pnpm build:edgeone` 和 `pnpm build:github`。不要将测试帖写入公开源或正式快照。

### 7.1 项目内容要求

推荐字段：

```ts
locale: "en" | "zh-cn"
translationKey: string
title: string
slug: string
description: string
longDescription?: string
status?: "idea" | "active" | "paused" | "archived"
featured: boolean
tags: string[]
techStack: string[]
repoUrl?: string
demoUrl?: string
docsUrl?: string
cover?: string
startedAt?: Date
updatedAt?: Date
visibility: "public" | "hidden"
```

规则：

- `visibility: hidden` 的项目不应出现在公开列表和搜索索引中
- `featured: true` 的项目应在适当位置优先展示
- 不推断活跃状态。设置 `status: archived` 可保留旧项目详情，并从当前项目列表和搜索中移除
- 双语项目条目应共享 `translationKey` 与 `slug`

### 7.2 Notes 内容要求

推荐字段：

```ts
locale: "en" | "zh-cn"
translationKey: string
title: string
slug: string
description: string
publishedAt: Date
updatedAt?: Date
tags: string[]
category: string
draft: boolean
featured: boolean
```

规则：

- `draft: true` 的笔记不应出现在生产构建结果中
- 笔记应支持目录、代码高亮、阅读时长与 RSS 输出
- 笔记列表与详情页都应参与静态生成
- 双语笔记条目应共享 `translationKey` 与 `slug`

定位说明：

- Notes 是手工维护的正式内容，定位为 Records / Decisions
- Notes 用于沉淀技术说明、方案取舍、部署记录与架构决策
- Notes 不是 Pulse 的替代物，也不应承担自动活动流的职责

## 8. 如何新增项目

1. 在 `src/content/projects/` 下新增一个项目内容文件
2. 为英文和简体中文各新增一条内容，或补齐缺失语言
3. 按项目集合 schema 填写 frontmatter
4. 确保同一项目的双语条目共享 `translationKey` 与 `slug`
5. 补充描述、标签、技术栈、公开组织仓库链接和已核实进度
6. 如需在首页或列表中突出展示，设置 `featured: true`
7. 同步维护公开仓库白名单并生成快照。暂不公开的项目使用 `visibility: hidden` 且不加入白名单
8. 运行检查命令验证内容无误

建议流程：

```bash
pnpm check
pnpm build
```

项目内容编写要求：

- 标题和描述保持真实、克制、技术导向
- 不使用营销化夸张措辞
- 技术栈与链接尽量完整
- 若项目已暂停或归档，应明确状态

---

## 9. 如何新增 Notes

1. 在 `src/content/notes/` 下新增笔记内容文件
2. 为英文和简体中文各新增一条内容，或补齐缺失语言
3. 填写 frontmatter，包括 `locale`、`translationKey`、标题、摘要、发布日期、标签与分类
4. 确保同一笔记的双语条目共享 `translationKey` 与 `slug`
5. 编写正文内容，必要时加入目录层级和代码示例
6. 若内容尚未准备完成，设置 `draft: true`
7. 完成后切换为正式发布状态
8. 运行检查与构建确认页面、RSS 与搜索索引正常生成

建议流程：

```bash
pnpm check
pnpm build
```

Notes 写作建议：

- 以技术说明和工程经验为主
- 摘要应准确说明主题与价值
- 标题避免空泛
- 标签与分类应稳定、可复用
- 优先承载记录与决策，而不是实时活动流水

---

## 10. Nesoriel Pulse 数据维护

旧快照保存在 `src/data/pulse/*.json`。提交 `06cd70e` 已注释采集工作流，不要为了更新进度或公告恢复采集。历史工具 `scripts/collect-pulse.mjs` 按 `scripts/pulse-repositories.mjs` 的仓库清单生成 UTC 快照。只有明确恢复维护时才在该清单增减公开仓库，并复核输出中不含凭据和非公开信息。

---

## 11. 搜索、RSS 与 Sitemap

本项目应保持纯静态输出，并生成：

- `search.json`
- `rss.xml`
- `sitemap-index.xml`

要求：

- 搜索索引包含当前语言的项目、进度、公告入口、已发布公告与历史记录。RSS 按原始事件时间倒序输出，保留存档条目。两者共用 `src/lib/indexes.ts`
- 隐藏项目不得进入索引
- 草稿笔记不得进入索引
- RSS 与 Sitemap 中使用的 URL 必须基于 `SITE_URL`
- `/rss.xml` 与 `/search.json` 输出当前构建默认语言
- `/en/rss.xml`、`/zh-cn/rss.xml`、`/en/search.json`、`/zh-cn/search.json` 输出显式语言内容

---

## 12. GitHub Pages 部署与 CNB 同步

全球站部署目标：`https://nesoriel.com`

### 11.1 预期工作流

工作流文件：

```text
.github/workflows/deploy.yml
```

要求：

- 触发分支：`main`
- 支持手动触发：`workflow_dispatch`
- 使用 `pnpm`
- 构建命令：`pnpm build:github`
- 部署目录：`dist`
- GitHub Pages 构建成功后，将 `main` 分支同步推送到 CNB 仓库

推荐权限配置：

```yaml
permissions:
  contents: read
  pages: write
  id-token: write
```

### 11.2 GitHub 构建命令

```bash
pnpm build:github
```

该命令应完成：

- 以全球站变量执行 Astro 构建
- 无前缀路径默认英文
- 生成静态产物到 `dist`
- 写入 `dist/CNAME`

`dist/CNAME` 内容应为：

```text
nesoriel.com
```

### 11.3 同步到 CNB 仓库

GitHub 仓库是主仓库。`.github/workflows/deploy.yml` 在 `main` 分支 push 后会先完成 GitHub Pages 构建，然后把当前提交同步到 CNB 仓库。进度工作流也复用这一发布路径。GitHub Pages 和 CNB 使用同一构建提交。

```text
https://cnb.cool/Nesoriel/nesoriel.cn
```

同步要求在 GitHub 仓库配置 Actions Secret：

```text
CNB_TOKEN=<用于推送 CNB 仓库的 Token>
```

工作流会使用以下 Git 身份推送：

```text
Git Username: cnb
Git Email: cnb@users.noreply.github.com
```

注意：

- 不要把 CNB Token 写入仓库文件
- 同步任务在普通 main 推送或进度刷新产生新提交时执行。直接手动运行 deploy 仍仅更新 GitHub Pages
- CNB 仓库接收到推送后，由 `.cnb.yml` 接管中国大陆站部署

---

## 13. EdgeOne Pages / CNB 部署

中国大陆站部署目标：`https://nesoriel.cn`

### 12.1 CNB 自动部署流程

CNB 仓库接收到 GitHub Actions 同步推送后，会通过 `.cnb.yml` 自动执行：

1. 导入 CNB 密钥仓库文件
2. 安装依赖
3. 执行 `pnpm build:edgeone`
4. 使用 EdgeOne CLI 将 `dist` 直接部署到 EdgeOne Pages production 环境

当前密钥导入文件：

```text
https://cnb.cool/Nesoriel/secret-prod/-/blob/main/cloud-providers/tencent-cloud.yml
```

该密钥文件需要提供环境变量：

```env
EDGEONE_PAGES_API_TOKEN=请在 CNB 密钥仓库中配置
```

`.cnb.yml` 默认使用的 EdgeOne Pages 项目名为：

```text
nesoriel-cn
```

如 EdgeOne Pages 控制台中的项目名不同，请修改 `.cnb.yml` 中的 `EDGEONE_PAGES_PROJECT_NAME`。

EdgeOne Pages 项目应为可通过 CLI 直接上传产物的项目。部署命令等价于：

```bash
npx edgeone pages deploy ./dist -n "$EDGEONE_PAGES_PROJECT_NAME" -e production -t "$EDGEONE_PAGES_API_TOKEN"
```

### 12.2 EdgeOne Pages 构建设置

如果不使用 CNB 自动部署，而是在 EdgeOne Pages 控制台中配置构建，可使用以下设置：

```text
Install command: pnpm install --frozen-lockfile
Build command: pnpm build:edgeone
Output directory: dist
```

### 12.3 EdgeOne 环境变量

建议设置：

```env
SITE_URL=https://nesoriel.cn
SITE_NAME=Nesoriel
SITE_DOMAIN=nesoriel.cn
SITE_TARGET=cn
ICP_RECORD=请替换为真实备案号
PSB_RECORD=请替换为真实公安备案号，可选
```

### 12.4 合规说明

中国大陆站允许的差异仅包括：

- canonical / sitemap / Open Graph 的 URL 指向 `nesoriel.cn`
- 无前缀路径默认简体中文
- 页脚展示 ICP / PSB 信息
- 部署平台相关输出差异

不允许的差异包括：

- 将站点改造成“Nesoriel 的技术笔记”
- 删除项目作品集
- 隐藏组织身份
- 根据访问来源进行运行时内容切换

---

## 14. ICP / PSB 备案配置

备案信息仅用于合规展示，不应改变站点主体内容。

### 13.1 ICP 备案号

通过环境变量配置：

```env
ICP_RECORD=请替换为真实备案号
```

### 13.2 公安备案号

通过环境变量配置：

```env
PSB_RECORD=请替换为真实公安备案号，可选
```

### 13.3 配置原则

- 备案号展示应集中在站点配置与页脚等合规位置
- 不应由备案信息触发页面结构级的内容分叉
- 若未提供备案号，相关展示可为空，但主内容仍保持一致

---

## 15. 维护规则

维护本项目时，请遵守以下规则：

### 14.1 内容一致性

- `nesoriel.com` 与 `nesoriel.cn` 必须共享相同主内容
- 两个域名都必须保留英文与简体中文路径
- 不为不同域名单独维护两套项目、Notes 或 Pulse 内容
- 若未来确需内容差异，必须显式记录原因与规则

### 14.2 配置集中化

- 站点级配置集中在 `src/config/site.ts`
- 不要在组件中散落环境变量读取
- 不要在多个文件硬编码 `nesoriel.com` 或 `nesoriel.cn`

### 14.3 静态优先

- 不引入数据库、后台服务或动态渲染依赖
- 不引入第三方搜索后端
- 搜索、RSS、Sitemap 均应在构建时生成
- Pulse 数据应通过脚本预生成并提交稳定 JSON，而不是依赖线上动态接口

### 14.4 内容质量

- 项目、Notes 与 Pulse 内容保持真实、可维护、可替换
- 避免 filler text、lorem ipsum 与空泛宣传文案
- 保持技术说明风格稳定、清晰、克制
- Notes 与 Pulse 仅用于历史存档，不替代当前进度与组织公告

### 14.5 变更验证

修改内容、配置或部署脚本后，至少建议运行：

```bash
pnpm check
pnpm build:github
pnpm build:edgeone
```

确保：

- 构建成功
- 静态产物输出正常
- 两个站点共享相同主内容
- `SITE_TARGET` 仅影响元数据、部署和合规信息

---

## 16. 维护者检查清单

提交前建议确认：

- `pnpm install` 可正常执行
- `pnpm dev` 可正常启动
- `pnpm build:github` 成功
- `pnpm build:edgeone` 成功
- `dist` 为静态产物
- GitHub Pages 工作流存在且配置正确
- Pulse 存档日期和采集状态与仓库实际配置一致
- EdgeOne Pages 设置文档保持准确
- 项目集合、Notes 与 Pulse 数据工作正常
- `/`、`/en/`、`/zh-cn/` 的默认语言与显式语言符合预期
- 搜索、RSS、Sitemap 正常生成
- 未引入任何单独的备案内容模式

---

## 17. 结语

Nesoriel 网站的核心不是做两个不同定位的站点，而是以一套稳定、清晰、静态优先的工程体系，为两个正式域名提供一致的官方内容输出。

维护本仓库时，请始终优先保证：

- 主内容一致
- 配置清晰
- 构建可复现
- 部署简单
- 合规差异最小化且显式化
