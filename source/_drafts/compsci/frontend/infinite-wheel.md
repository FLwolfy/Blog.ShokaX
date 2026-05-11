---
title: 【技巧分享】关于无限轮盘的显示与优化算法
description: 本篇文章会分享一种基于固定时间渲染间隔实现的流程加载无限轮盘的方式，希望能帮助到你～
categories:
  - 编程
  - 前端
tags:
  - 技巧
  - 优化
  - 算法
cover: https://imgs.flwolfy.site/img/post/infinite-wheel/Cover.webp
date: 2026-05-03
---

# 前言和申明
本方法只是个人对于无限轮盘的一种优化方式，比这种方法跟简单、高效、优雅的方式多了去了，本人仅仅是分享自己对于这种方式的设计思路，请键盘下留情～
本文介绍的无限轮盘的外观样式实际参考的是 *Osu! Lazer* 的谱面选取界面的轮盘，但并不代表我使用的方法与实现它的方法类似。
如果有更好的设计和方法，或者发现本方法的缺点，请各位评论区点出啦，谢谢。
{.note .warning}

## 引言 | Intro

本人在美化博客的时候，突发奇想想说复刻一个类似 *Osu! Lazer* 那样的轮盘系统来选文章一定很酷，刚好网络上没有找到完全契合我的需求的，想说就自己手写一个。我的需求其实很简单，就只要满足：**可以滚动**挑选、有**预览展示**、支持**无上限**的文章（其实本质上一个博客的文章基本上不会超过三位数，其实这一步可以不用考虑，但是我想说既然做了，那么就尽量做一个一劳永逸的功能）。

![Overview](https://imgs.flwolfy.site/img/post/infinite-wheel/OsuWheel.webp)
{ .medium-imgs }

最开始我的想法很简单也实现了几乎所有的功能，那就是直接通过 *hexo* 模板先把文章卡片都渲染出来，然后在前端用 `querySelectorAll('.track')` 一次性把全部文章信息抓进来（标题、描述、封面、链接、日期这些），再交给轮盘去排位置和滚动。这套做法在文章少的时候其实很好用，开发成本也低，功能很快就齐了。但问题也很快出现：当我开始高速滚轮、快速拖动，DOM 更新会变得很重，掉帧和闪烁也开始冒出来。  

## 实战方案拆解 | Workflow

由于上面提到的掉帧等问题，我不得不考虑在实际渲染中，添加一些优化模块，这些优化模块虽说可能不能解决真正的**无限**滚轮（由于 *hexo* 是静态页面，文章数量不可能无限制的网上张，本质内存也会受不住），但至少能保证在有限的界面中渲染可以保证高效且不失美观的显示效果。即便我敢保证我的方法一定不是最优甚至可能有很多欠妥当的地方，但我仍然认为我应该把这里的方法给大家分享一下，至少也能当作一个技能记录，给可能会需要类似功能的人提供一个参考想法。

概括的来讲，我的优化其实就只有三件事：**节点复用**、**异步回填**、**轻量化修改**。  

### 节点复用：把“重建”改成“搬运”

我一开始最卡的点就是：滚一次就改一批节点内容，滚快一点就开始抖。  
后来改成“固定槽位池”之后，体感立刻不一样。

我的做法是：
- 先创建固定数量的 `.track` 槽位（不是文章数量，而是可见数量的两倍左右）。
- 每次滚动不新增/删除节点，而是把离场节点搬到另一端继续用。
- 具体就是 `shift/push` 和 `pop/unshift` 这种循环复用。

代码骨架大概就是这样（和你当前实现一致）：

```js
function initTracks() {
  const poolSize = getPoolSize(); // visibleCount * 2
  trackPool = [];
  poolAssignments = new Array(poolSize).fill(-1);

  osuWheel.innerHTML = '';
  for (let i = 0; i < poolSize; i++) {
    const slot = document.createElement('div');
    slot.className = 'track';
    slot.style.position = 'absolute';
    slot.style.willChange = 'transform, opacity';
    trackPool.push(slot);
    osuWheel.appendChild(slot);
  }
}

function syncPoolAssignments() {
  const desiredHead = Math.floor(offset) - getLeadSlotCount();

  while (currentPoolHeadSource < desiredHead) {
    const firstTrack = trackPool.shift();
    trackPool.push(firstTrack);
    currentPoolHeadSource += 1;
    bindSlotSourceAsync(trackPool.length - 1, currentPoolHeadSource + trackPool.length - 1);
  }

  while (currentPoolHeadSource > desiredHead) {
    const lastTrack = trackPool.pop();
    trackPool.unshift(lastTrack);
    currentPoolHeadSource -= 1;
    bindSlotSourceAsync(0, currentPoolHeadSource);
  }
}
```

这一步的收益是：  
DOM 数量恒定，浏览器不用频繁创建/销毁，布局树稳定很多。  
你会发现“滚很快的时候画面还是稳的”，这个就是基础盘。

### 异步回填：先占位，再补真内容

节点复用解决了“壳子”的问题，但内容还是要换。  
如果每次一换位就立刻 `innerHTML = html`，高速滚动时还是会掉帧。

所以我这边做成两阶段：

1. 先给槽位放一个空卡占位（保留 height / dataset）。  
2. 真内容进入待回填队列，晚一点再填。

这个思路对应到你现在的函数就是：
- `applyEmptyCardToSlot()`
- `slotPendingSourceIndex`
- `processOneSlotRender()`

简化版代码：

```js
function bindSlotSourceAsync(slotIndex, sourceIndex) {
  const slot = trackPool[slotIndex];
  poolAssignments[slotIndex] = sourceIndex;
  slotPendingSourceIndex[slotIndex] = sourceIndex;

  if (sourceIndex >= 0 && sourceIndex < sourceTracks.length) {
    applyEmptyCardToSlot(slot, sourceTracks[sourceIndex], sourceIndex);
  } else {
    applyEmptySlot(slot);
  }
}

function processOneSlotRender(slotIndex, now) {
  const sourceIndex = slotPendingSourceIndex[slotIndex];
  const slot = trackPool[slotIndex];
  const expectedIndex = poolAssignments[slotIndex];

  // 如果任务过期（槽位已经分配给别的 source），直接丢掉
  if (sourceIndex !== expectedIndex) {
    slotPendingSourceIndex[slotIndex] = null;
    return;
  }

  applyTrackDataToSlot(slot, sourceTracks[sourceIndex], sourceIndex);
  slotContentReadyAt[slotIndex] = now; // 用于淡入
  slotPendingSourceIndex[slotIndex] = null;
}
```

这块是防“串位”的关键。  
因为你高速滚动时，旧任务真的很容易晚到，如果不做过期判定，会出现 A 卡位突然显示 B 的内容，画面会很怪。

### 轻量化修改：每帧只动样式，不动结构

最后一层是渲染阶段的“克制”。

你现在的 `render()` 里做得很对：
- 每帧主要改 `transform / opacity / zIndex / visibility`
- 不在每帧重建节点结构
- 详情区只有 activeIndex 改变时才更新

也就是把“重活”从每帧中剥离出去。

核心片段：

```js
function render() {
  const activeIndex = clamp(Math.round(offset), 0, sourceTracks.length - 1);
  syncPoolAssignments();

  for (let i = 0; i < trackPool.length; i++) {
    const track = trackPool[i];
    const sourceIndex = poolAssignments[i];
    const sourceDiff = sourceIndex - offset;

    const angle = ((i - (offset - Math.floor(offset))) - getLeadSlotCount()) * getSpacing();
    const rad = angle * Math.PI / 180;
    const x = CONFIG.offsetX + Math.cos(rad) * CONFIG.radius - CONFIG.radius;
    const y = centerY - trackHeight / 2 + Math.sin(rad) * CONFIG.radius;

    track.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    track.style.opacity = String(opacity);
    track.style.zIndex = String(CONFIG.activeZIndex - Math.round(Math.abs(sourceDiff)));
  }
}
```

然后再加上你的“异步队列节流”（`asyncRenderInternal`）：

```text
┌────────────────────────────┐
│ 队列扫描开始               │
└────────────┬───────────────┘
             ↓
      ┌──────────────────┐
      │ 有 pending slot? │
      └───────┬──────────┘
          否   │   是
           ↓   │   ↓
┌──────────────────────┐   ┌────────────────────────────────────┐
│ 等待下一帧           │   │ 按 slotRenderCursor 选下一个 slot │
└──────────────────────┘   └────────────────┬───────────────────┘
                                             ↓
                               ┌──────────────────────────┐
                               │ 回填该 slot 的真实内容   │
                               └────────────┬─────────────┘
                                            ↓
                               ┌──────────────────────────┐
                               │ 记录 slotContentReadyAt  │
                               └────────────┬─────────────┘
                                            ↓
                               ┌──────────────────────────┐
                               │ 设置 slotRenderUnlockAt  │
                               └────────────┬─────────────┘
                                            ↓
                                     ┌──────────────┐
                                     │ 还有 pending?│
                                     └──────┬───────┘
                                        有   │   无
                                         ↓   │   ↓
                            ┌──────────────────────────┐
                            │ requestAnimationFrame    │
                            │ 下一轮继续处理           │
                            └────────────┬─────────────┘
                                         └────→ 回到「选下一个 slot」
```

这个节流非常实用。  
虽然看起来像“故意拖慢”，但实际上是在保护主线程，避免某一帧突然吃一大坨 `innerHTML` 更新。

## 小结 | Conclusion

如果你也想做这种“看起来无限”的轮盘，真不用一上来就整特别复杂。  
先把下面这三步做稳，效果就很够用了：

1. 固定池子，节点复用。
2. 先占位，再异步回填。
3. 每帧只做样式更新，重活拆到队列里慢慢做。

我自己这版上线后最大的感受是：  
平时看起来只是“顺一点”，但当你高速滚轮的时候，差距会非常明显。
