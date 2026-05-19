---
title: 「FLwolfy.ShokaX」博客主题魔改日志
description: 本篇日志撰写的目的是为了记录我魔改的 Hexo 主题 ShokaX 源码的部分功能，对他们进行比较系统的梳理、讲解，作为简易文档供参考和学习。
categories:
  - 编程
  - 前端
tags:
  - 日志
  - 魔改
cover: https://imgs.flwolfy.site/img/post/eustia-review/Cover.webp
date: 2025-11-01
---


# 简要说明
范围：本总结基于当前 fork 分支 `main` 相对上游 `upstream/main` 的差异整理，只统计本人 **FLwolfy** 魔改内容的功能性新增与体验增强。  
排序：按修改发生时间从旧到新排列，**越新的修改越靠下**。  
时间范围主要覆盖 `2025-09-28` 至 `2026-05-17`。同步上游的 merge commit 不计入个人功能新增。
{.note .warning}

## 总览

Fork 之后，Hsuan-Kai Liao 对 ShokaX 主题做了一组面向个人博客实际使用的功能增强，主要包括：

- 站点个性化配置：站点名、菜单、社交链接、图标路径、播放器、Pagefind、Waline 等。
- 首页与视觉体验：沉浸式头图、背景轮播、视差滚动、波浪动画、移动端标题居中。
- 内容组织页：归档、分类、标签页面统一布局，并增强分类卡片封面能力。
- Markdown 与文章阅读体验：标题锚点、图片表格样式、Markdown attributes、文章页脚开关、Shiki 代码块折叠。
- 评论系统：Waline 服务地址规范化、阅读量统计、最近评论、评论深链、输入框样式与本地统计控制。
- 滚动与交互：侧边栏 ToC 实时高亮、目录点击定位修正、Pagefind 点击外部关闭、侧边栏滚动阴影。
- 资源生成与路径兼容：递归读取资源目录、远程分类封面、多语言 root 路径处理。

## 不计入最终功能新增的提交

以下提交属于调试、尝试、撤销或中间状态，不作为最终功能新增统计：

- `4829fb1` / `751a21d`：移除评论后又恢复。
- `45335a9` / `cb7d070` / `c00752e` / `c65bdf7`：Waline path helper 的尝试与撤销。
- `4ed8f15` / `5075468`：分类卡调试信息添加与移除。
- `9790780`：同步上游 `theme-shoka-x:main` 的 merge commit，不计入个人功能新增。

## 1. 初始站点定制与主题功能整合

对应提交：

- `2a56be1` - commit all changes

这一阶段是 fork 后最早的一批大规模定制，奠定了当前博客主题的基础形态。

具体功能包括：

- 将站点大标题改为 `Wolfiora`。
- 调整 favicon 和 Apple Touch Icon 路径，将其移动到 `/core/` 资源目录。
- 更换 iconfont 项目，支持自定义菜单和站点图标。
- 重构导航菜单，增加文章、归档、分类、标签、关于本站、站点统计等入口。
- 配置 GitHub、Twitter、Email 等社交链接。
- 配置侧边栏头像路径为 `core/avatar.jpg`。
- 启用或准备 Pagefind、Waline、播放器、深色模式等站点功能。
- 调整烟花粒子颜色、数量、大小与动画持续时间，使动效更轻量。
- 新增 `_images.yml`，作为网站轮播图片备用配置。

相关文件：

- `_config.yml`
- `_images.yml`
- `source/assets/core/favicon.ico`
- `source/assets/core/apple-touch-icon.png`
- `languages/zh-CN.yml`

## 2. 资源生成器支持递归目录

对应提交：

- `2a56be1` - commit all changes

原本资源生成器只读取一层文件，这一阶段将其扩展为递归读取。

具体功能包括：

- 支持递归读取 `source/_data/{assets}` 下的子目录。
- 输出资源时保留子目录结构。
- 支持把 favicon、avatar 等资源放入 `core/` 等子目录。
- Windows 路径会统一转换为 `/`，避免生成路径不一致。

相关文件：

- `scripts/generaters/images.ts`

## 3. 首页头图与基础视觉风格增强

对应提交：

- `2a56be1` - commit all changes

这一阶段对首页头图、整体配色和 header 区域进行了初始视觉改造。

具体功能包括：

- 将首页 header 和 brand 区域从半屏改为更沉浸的大屏展示。
- 背景图轮播动画变慢，过渡更柔和。
- 增加暗角和点阵叠加层，提升文字可读性。
- 调整波浪动画的速度、透明度和位置。
- 重新定义浅色/深色模式下的灰阶、阴影、文字色和主题色。
- 调整工具栏位置，使其配合新的大屏首页结构。

相关文件：

- `source/css/_colors.styl`
- `source/css/_common/outline/header/header.styl`
- `source/css/_common/outline/header/brand.styl`
- `source/css/_common/outline/header/image.styl`
- `source/css/_common/outline/header/waves.styl`
- `source/css/_common/outline/header/tool.styl`

## 4. Markdown 正文样式增强

对应提交：

- `2a56be1` - commit all changes
- `d0aef81` - Update new changes
- `2c76434` - Update new changes

这一组改动增强了文章正文的可读性和可定制性。

具体功能包括：

- H1、H2、H3、H4 标题增加不同的装饰样式。
- 标题锚点位置重新调整，兼容移动端。
- 行内 code 增加背景、圆角和内边距。
- 正文图片统一为固定高度、等比裁切、圆角和 hover 阴影。
- 表格默认居中，移动端使用固定布局。
- 表格单元格增加边框和内边距。
- 新增 Markdown attributes 样式：
  - `.no-borders`：取消表格边框。
  - `.medium-imgs`：中等高度图片。
  - `.large-imgs`：大尺寸图片。
  - `.max-imgs`：图片宽度撑满。

相关文件：

- `source/css/_common/components/post/expand.styl`
- `source/css/_common/components/post/md-attrs.styl`
- `source/css/_common/components/post/post.styl`
- `source/css/_common/components/pages/pages.styl`

## 5. 侧边栏目录初步处理

对应提交：

- `2a56be1` - commit all changes

这一阶段开始调整文章侧边栏目录的显示逻辑。

具体功能包括：

- 侧边栏目录生成时移除正文中的 H1。
- 让 H1 可以在正文里承担特殊提示或装饰用途，而不进入 ToC。
- 为后续目录滚动同步和高亮优化打下基础。

相关文件：

- `layout/_mixin/sidebar.pug`
- `source/js/_app/components/sidebar.ts`

## 6. 归档页布局初步改造

对应提交：

- `2a56be1` - commit all changes

最早的布局改造从归档页开始。

具体功能包括：

- 调整归档页结构，为后续统一的 `index wrap` 页面布局做准备。
- 保留原有按年/月聚合文章的能力。
- 调整归档页与首页视觉风格的一致性。

相关文件：

- `layout/archive.pug`

## 7. 响应式样式与视差效果优化

对应提交：

- `16b5046` - Improve responsive styles and parallax effect

这一阶段重点是首页滚动体验和响应式修正。

具体功能包括：

- 首页背景图容器支持滚动视差，通过 CSS 变量 `--parallax-offset` 实时更新。
- 滚动监听使用 `requestAnimationFrame` 节流，减少性能压力。
- 调整 header、footer、sidebar、quick toolbar 在不同屏幕下的样式。
- 优化波浪、头图、快捷工具栏在响应式布局下的位置。
- 修正移动端锚点和正文布局的显示细节。

相关文件：

- `source/js/_app/pjax/domInit.ts`
- `source/css/_common/outline/header/image.styl`
- `source/css/_common/outline/sidebar/sidebar.styl`
- `source/css/_common/outline/sidebar/quick.styl`
- `source/css/_common/components/post/expand.styl`

## 8. 内容组织页统一布局

对应提交：

- `d0aef81` - Update new changes

这一阶段将归档、分类、标签等页面统一成更一致的页面结构。

具体功能包括：

- 归档页、分类页、标签页外层统一包裹为 `index wrap`。
- 增加页面分隔标题：
  - `文章归档`
  - `文章分类`
  - `文章标签`
- 分类总览页和标签云页也增加对应标题区。
- 将分页组件放入新的布局层级中，让整体页面结构更统一。
- 增加相关中文翻译字段。

相关文件：

- `layout/archive.pug`
- `layout/category.pug`
- `layout/tag.pug`
- `layout/page.pug`
- `languages/zh-CN.yml`

## 9. 分类卡片展示增强

对应提交：

- `d0aef81` - Update new changes

这一阶段增强了首页分类卡片。

具体功能包括：

- 分类卡片支持 `item.cardCover` 作为封面来源。
- 子分类展示从 `li > a` 调整为更直接的链接元素。
- 子分类链接按钮化显示，支持居中、圆角、背景、阴影和 hover 上移效果。
- 卡片标题增加文字描边，提高在封面图上的可读性。

相关文件：

- `layout/_mixin/card.pug`
- `source/css/_common/components/pages/home.styl`

## 10. 文章页结构控制

对应提交：

- `d0aef81` - Update new changes

新增文章页页脚开关。

具体功能包括：

- 当页面 front-matter 中设置 `footer: false` 时，不渲染文章页脚。
- 可隐藏上一篇/下一篇、赞赏、版权等文章底部信息。
- 适合独立页面、说明页或特殊文章布局。

相关文件：

- `layout/_partials/post/post.pug`

## 11. Waline 初始样式与播放器样式

对应提交：

- `d0aef81` - Update new changes

这一阶段新增第三方组件样式接入。

具体功能包括：

- 新增 Waline 样式文件，定义评论系统的主题色、背景色、边框色、头像尺寸等变量。
- 分别适配浅色模式和深色模式。
- 新增音乐播放器样式，为 `#MusicPlayerRoot` 添加半透明背景、模糊、圆角、边框与光晕阴影。
- 将 Waline 和播放器样式统一接入 `third-party.styl`。

相关文件：

- `source/css/_common/components/third-party/waline.styl`
- `source/css/_common/components/third-party/player.styl`
- `source/css/_common/components/third-party/third-party.styl`

## 12. 侧边栏与快捷工具栏体验增强

对应提交：

- `d0aef81` - Update new changes
- `16b5046` - Improve responsive styles and parallax effect

具体功能包括：

- 侧边栏最小高度设置为视口高度。
- 侧边栏内部滚动区高度根据视口计算。
- 当侧边栏内容可继续向上/向下滚动时，显示内阴影提示。
- 监听侧边栏内部滚动和窗口 resize，动态更新阴影状态。
- 快捷工具栏从 sticky 调整为 fixed，固定在视口底部附近。
- 快捷工具栏通过透明度显示/隐藏，减少布局跳动。
- 平板和移动端隐藏固定快捷工具栏，避免遮挡内容。
- 无评论区页面自动隐藏评论按钮。

相关文件：

- `source/js/_app/pjax/domInit.ts`
- `source/css/_common/outline/sidebar/sidebar.styl`
- `source/css/_common/outline/sidebar/quick.styl`

## 13. 页面可见性标题随机文案

对应提交：

- `d0aef81` - Update new changes

增强离开/回到页面时的标题变化逻辑。

具体功能包括：

- `LOCAL.favicon.hide` 和 `LOCAL.favicon.show` 支持使用 `|` 分隔多个候选文案。
- 页面隐藏或恢复时随机选择一条文案作为 `document.title`。
- 保留原有 favicon 切换逻辑。

相关文件：

- `source/js/_app/globals/handles.ts`

## 14. 全局响应式 siteData 实验能力

对应提交：

- `d0aef81` - Update new changes

新增了一个全局响应式数据辅助脚本。

具体功能包括：

- 新增 `window.createReactiveObject`。
- 使用 `Proxy` 深层监听对象变更。
- 数据变化时派发 `siteDataChange` 自定义事件。
- 为后续站点级动态数据联动预留能力。

相关文件：

- `layout/_partials/siteData.pug`

## 15. 移除内置 osu wheel，改用注入方式

对应提交：

- `e4de4b6` - Remove osu wheel (use hexo inject instead)

曾经添加过内置 osu wheel / track 相关页面与样式，后续将其移除，改为通过 Hexo Inject 或外部注入方式维护。

这类变更的意义：

- 减少主题核心代码中的强耦合娱乐组件。
- 降低维护成本。
- 保留通过注入系统扩展该功能的可能。

相关文件：

- `layout/_mixin/track.pug`
- `source/css/_common/components/pages/track.styl`
- `source/js/_app/pjax/domInit.ts`

## 16. Waline 服务地址自动补全 HTTPS

对应提交：

- `b290fde` - Add https protocol to waline server URL

新增 Waline 服务地址规范化逻辑。

具体功能包括：

- 自动去掉 `serverURL` 末尾多余 `/`。
- 当配置中只写域名时，自动补全 `https://`。
- 避免 Waline 初始化或请求最近评论接口时因为协议缺失而失败。

相关文件：

- `source/js/_app/components/comments.ts`

## 17. 头像阴影显示修正

对应提交：

- `c026f20` - Add little padding to avatar to avoid shadow being covered

具体功能包括：

- 为侧边栏头像增加少量 padding。
- 避免头像阴影被容器裁切。
- 提升侧边栏头像卡片的视觉完整度。

相关文件：

- `source/css/_common/outline/sidebar/author.styl`

## 18. 多语言 root 与路径兼容

对应提交：

- `b63602c` - Support multiple language root

针对多语言站点或非根目录部署场景，增强路径处理。

具体功能包括：

- 最近评论链接会通过当前站点 `CONFIG.root` 自动补齐 root。
- 当评论链接已经包含当前 root 时不会重复拼接。
- `waline.mergeByRoot` 被加入配置，用于表达多语言评论/浏览量键是否共享的站点意图。
- 锚点定位不再直接用 `querySelector(decodeURI(anchor))`，而是使用 `getElementById(decodeURIComponent(...))`，避免特殊字符导致 selector 解析错误。

相关文件：

- `_config.yml`
- `source/js/_app/components/comments.ts`
- `source/js/_app/globals/tools.ts`

## 19. Pagefind 点击外部自动关闭

对应提交：

- `2443356` - Add pagefind autoclose on outside click

为 Pagefind 搜索面板新增点击外部自动关闭功能。

具体功能包括：

- 当 Pagefind 搜索面板打开时，点击面板外部会自动触发关闭按钮。
- 点击搜索面板内部或搜索入口按钮时不会关闭。
- 通过全局标记避免重复绑定点击事件。
- 使用非冒泡 click 事件关闭，减少对其他组件交互的影响。

相关文件：

- `source/js/_app/pjax/siteInit.ts`

## 20. Waline 阅读量统计独立控制

对应提交：

- `827f040` - fix pageView lag due to pjax and fix shouldSkipLocalPageview
- `da11aec` - Fix bug where Pjax refresh cause non-post page add waline pageview

将 Waline 评论初始化中的 `pageview` 改为 `false`，改由独立的 `walinePageview()` 负责统计。

具体功能包括：

- 阅读量统计可以在页面刷新/PJAX 后立即执行。
- 评论区仍然可以懒加载，不影响阅读量显示。
- 支持 `countLocalhost` 配置，本地开发时可以只读取阅读量，不增加计数。
- 修复 PJAX 刷新导致非文章页错误增加 Waline pageview 的问题。
- 修复 pageview 因 PJAX 与本地跳过逻辑导致的延迟问题。

相关文件：

- `source/js/_app/components/comments.ts`
- `source/js/_app/pjax/refresh.ts`

## 21. 移动端标题居中

对应提交：

- `e4373bf` - Make mobile mode title centered

具体功能包括：

- 移动端导航标题居中显示。
- 使用绝对定位与 `translateX(-50%)` 修正标题偏移。
- 增加 `white-space: nowrap`，避免标题换行影响导航栏。

相关文件：

- `source/css/_common/outline/header/menu.styl`

## 22. 分类卡片远程封面支持

对应提交：

- `193feab` - Move cateCard image to cloud

首页分类卡片封面能力进一步增强。

具体功能包括：

- `homeConfig.cateCards` 支持配置远程图片 URL。
- 若配置的是远程 URL，直接写入 `cat.cardCover`，不再尝试读取本地文件。
- 若配置的是本地文件，继续读取并生成对应的分类封面资源。
- 支持从 `category_map` 和 `category-tree.json` 解析分类 slug。
- 分类 slug 匹配时统一转小写，减少配置大小写不一致导致的失败。

相关文件：

- `scripts/generaters/index.ts`
- `layout/_mixin/card.pug`

## 23. 最近评论加载修复与增强

对应提交：

- `142bc8a` - Fix recent comments not showing on the article page

修复并增强 Waline 最近评论加载。

具体功能包括：

- 支持 Waline `RecentComments` 返回结构的多种格式。
- 当 SDK 返回空结果时，增加直接请求 `/api/comment?type=recent` 的 fallback。
- 支持清空旧内容后重新渲染，避免 PJAX 下重复追加。
- 记录加载数量到 `data-loaded`。
- 评论正文会转为纯文本，并将表情图片的 `alt` 转为文本。
- 评论内容超过 50 字会自动截断。
- 昵称为空时显示“匿名”。
- 增加二次加载机制：首次为空时延迟重试，并在最近评论区域进入视口时再尝试加载。

相关文件：

- `source/js/_app/components/comments.ts`
- `source/js/_app/pjax/refresh.ts`

## 24. 侧边栏 ToC 自动对齐

对应提交：

- `3e7cec7` - Add auto aligned toc for sidebar

开始重做文章目录的滚动同步体验。

具体功能包括：

- 调整目录点击后的滚动目标位置。
- 结合导航栏高度和主内容偏移修正跳转位置。
- 增加目录点击时的高亮锁定，避免动画滚动过程中高亮被滚动监听抢占。

相关文件：

- `source/js/_app/components/sidebar.ts`

## 25. Waline 最近评论深链处理

对应提交：

- `4cb585c` - Fix and Handle Waline recent comment deep links

新增对评论深链的完整处理。

具体功能包括：

- 支持 URL hash 中的 Waline 评论 ID。
- 支持 `?comment=` 查询参数。
- 如果评论区尚未渲染，会主动加载评论区。
- 使用 `MutationObserver` 与轮询等待目标评论节点出现。
- 找到目标评论后平滑滚动到对应评论。
- 跳转完成后清理 URL 中的 `comment` 参数和 hash，避免刷新后重复跳转。
- 最近评论中指向当前文章的链接会拦截默认跳转，直接在当前页展开评论并定位。
- 最近评论链接兼容站点 root，避免子目录或多语言路径下跳转错误。

相关文件：

- `source/js/_app/components/comments.ts`
- `source/js/_app/pjax/refresh.ts`
- `source/js/_app/globals/tools.ts`

## 26. Waline 输入框高亮边框

对应提交：

- `4c7ebaf` - Add input highlight border for waline

具体功能包括：

- 修复评论输入框在特定尺寸下出现异常红线的问题。
- 输入框聚焦时使用主题色内描边高亮。
- 统一评论输入区与当前站点调色板的视觉风格。

相关文件：

- `source/css/_common/components/third-party/waline.styl`

## 27. 侧边栏 ToC 高亮准确性优化

对应提交：

- `e3683ad` - Make sidebar toc more accurate

进一步优化 ToC 高亮算法。

具体功能包括：

- 从原本基于 `IntersectionObserver` 的高亮判断，改为基于实时滚动位置计算。
- 新增激活线比例，标题进入视口指定位置后才切换目录项。
- 通过 `requestAnimationFrame` 节流滚动监听，减少滚动时的性能压力。
- 避免 PJAX 后重复绑定旧的滚动监听。

相关文件：

- `source/js/_app/components/sidebar.ts`

## 28. 侧边栏 ToC 实时滚动状态与最终停靠一致

对应提交：

- `b2d9718` - Make sidebar realtime scrolling identical to final snap

继续修正 ToC 高亮在滚动过程中的体感一致性。

具体功能包括：

- 滚动过程中实时同步当前激活标题。
- 使用 `scrollend` 在滚动结束时再同步一次。
- 保证滚动中看到的高亮项与最终停靠后的高亮项一致。
- 减少“滚动时一个目录项、停下后另一个目录项”的跳变感。

相关文件：

- `source/js/_app/components/sidebar.ts`

## 29. Shiki 代码块自动折叠

对应提交：

- `e252095` - Add codeline collapse for Shiki codeblock

这是当前时间线中最新的功能新增。

具体功能包括：

- 针对 `code-block` / Shiki 代码块新增自动折叠能力。
- 当代码块行数超过阈值，或代码块高度超过阈值时，自动包裹为可折叠容器。
- 默认限制最大显示高度，底部显示渐隐遮罩，提示还有隐藏内容。
- 添加展开/收起按钮，按钮使用图标旋转表现当前状态。
- 展开时自动计算完整高度，收起时回到折叠高度。
- 收起后自动滚回代码块位置，避免用户在长代码块中迷失当前位置。
- 对 Web Component / Shadow DOM 渲染延迟做了重试处理，避免代码块还没渲染完成就错过初始化。

相关文件：

- `source/js/_app/page/post.ts`
- `source/css/_common/components/post/post.styl`

