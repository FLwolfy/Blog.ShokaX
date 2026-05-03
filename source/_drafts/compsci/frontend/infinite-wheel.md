---
title: 【技巧分享】关于无限轮盘的显示与优化算法
description: 结合我在 osu track 项目里的实战，拆解无限轮盘从“能跑”到“丝滑”的显示逻辑与性能优化点。
categories:
  - 编程
  - 前端
tags:
  - 前端
  - 算法
  - 性能优化
  - 游戏开发
---

# 前言
最近在做 osu track 的选曲界面时，我踩了一个很典型的坑:  
轮盘看起来很好做，真做起来却会遇到跳帧、抖动、索引错位、边界回弹不自然等问题。

这篇就不讲太虚的理论，直接分享我最后采用的方案:  
一个“视觉无限 + 数据有限 + 节点复用”的无限轮盘实现。

目标很明确:
1. 滑动必须连续，不能有“翻页感”。
2. 数据量变大后，帧率不能明显掉。
3. 键鼠/触摸/滚轮三种输入都能统一处理。

## 先说结论
无限轮盘的核心不是“无限数据”，而是这三件事:

1. 用 **环形索引（mod）** 把有限数据映射成无限视觉。
2. 只渲染 **可见窗口 + 缓冲区**，其余一律不进 DOM。
3. 滚动过程中只更新 `transform`，避免反复改 layout 属性。

## 场景抽象（以 osu track 为例）
在 osu track 里，轮盘每一项可以理解成一个 `track card`，包含:

- 曲名 / 难度 / 时长
- 封面缩略图
- 当前选中态（放大、亮度、描边）

数据是有限的，例如只有 `N=300` 首歌。  
但在交互上，用户会一直滚，不希望遇到“滚到头了”的阻断感。

## 结构设计
我把它拆成三层:

1. `data layer`: 原始曲目数组 `tracks[]`
2. `state layer`: 当前滚动偏移 `offset`、中心索引 `center`
3. `view layer`: 固定数量的 DOM 节点池 `pool[]`

```mermaid
flowchart LR
  A[Input: wheel/drag/key] --> B[Update offset]
  B --> C[Compute center index]
  C --> D[Map virtual index -> real index by mod]
  D --> E[Update pooled nodes]
  E --> F[transform + opacity + scale]
```

## 核心算法
### 1) 环形索引
`JS` 的 `%` 对负数不友好，所以要手写一个安全版:

```ts
const mod = (x: number, n: number) => ((x % n) + n) % n;
```

比如可视中心在虚拟索引 `v= -1` 时，真实索引是:

```ts
real = mod(v, tracks.length)
```

这样不管向上滚还是向下滚，都不会越界。

### 2) 可视窗口 + 缓冲
不要渲染全量项目。我的做法是:

- 可见项: `VISIBLE = 9`
- 缓冲项: `BUFFER = 4`
- 节点池总数: `POOL = VISIBLE + BUFFER * 2 = 17`

滚动时，17 个节点反复复用，只替换它们绑定的数据和样式。

### 3) 位置与缩放函数
我用“距离中心的相对位移 `d`”控制每个节点样式:

```ts
// d: itemVirtualIndex - offset
const y = d * itemGap;
const scale = Math.max(0.82, 1 - Math.abs(d) * 0.08);
const opacity = Math.max(0.25, 1 - Math.abs(d) * 0.18);
const z = 100 - Math.abs(d) * 10;
```

再统一写入:

```ts
el.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
el.style.opacity = String(opacity);
el.style.zIndex = String(z);
```

## 滚动更新流程
实际每帧做的事情非常少:

1. 根据输入增量更新 `targetOffset`
2. 用阻尼让 `currentOffset` 追 `targetOffset`
3. 计算中心虚拟索引 `base = floor(currentOffset)`
4. 遍历节点池，映射到真实数据索引并更新样式

```mermaid
flowchart TD
  A[delta input] --> B[targetOffset += delta]
  B --> C[current += (target - current) * damping]
  C --> D[base = floor(current)]
  D --> E[for each pooled node]
  E --> F[realIndex = mod(base + localIndex, N)]
  F --> G[render text/cover/style]
```

## 关键代码（精简版）
```ts
type Track = { title: string; artist: string; cover: string };

const VISIBLE = 9;
const BUFFER = 4;
const POOL = VISIBLE + BUFFER * 2;
const GAP = 72;
const DAMPING = 0.16;

let currentOffset = 0;
let targetOffset = 0;

const mod = (x: number, n: number) => ((x % n) + n) % n;

function tick(pool: HTMLElement[], tracks: Track[]) {
  currentOffset += (targetOffset - currentOffset) * DAMPING;
  const base = Math.floor(currentOffset);
  const frac = currentOffset - base;

  for (let i = 0; i < pool.length; i++) {
    const vIndex = base + i - BUFFER;
    const real = mod(vIndex, tracks.length);
    const d = (i - BUFFER) - frac;

    const y = d * GAP;
    const scale = Math.max(0.82, 1 - Math.abs(d) * 0.08);
    const opacity = Math.max(0.25, 1 - Math.abs(d) * 0.18);

    const el = pool[i];
    const data = tracks[real];
    el.dataset.key = String(real);
    el.querySelector('.title')!.textContent = data.title;
    el.querySelector('.artist')!.textContent = data.artist;
    (el.querySelector('img') as HTMLImageElement).src = data.cover;

    el.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
    el.style.opacity = String(opacity);
    el.style.zIndex = String(100 - Math.abs(d) * 10);
  }

  requestAnimationFrame(() => tick(pool, tracks));
}
```

## 我在 osu track 里做过的几个优化
### 1. 输入归一化
滚轮、拖拽、键盘上下键统一转成 `delta`，都只改 `targetOffset`。  
这样交互逻辑不会分裂，调参也只调一处。

### 2. 资源预热
中心项前后各 2 项的封面优先预加载。  
快速滚动时，视觉上不会出现“白块闪一下”。

### 3. 防抖与限速
极端高频滚轮事件下，给 `delta` 上限，避免一次跳太多项导致眩晕。

### 4. 只用 transform 动画
避免修改 `top/left/height` 触发布局回流，性能会稳很多。

## 常见坑位
1. `mod` 对负数处理错误，导致向上滚时索引乱跳。
2. 节点复用时忘记更新 `key` 或状态类名，出现“选中态串台”。
3. 使用 `setInterval` 驱动动画，容易和渲染节奏不同步，建议 `requestAnimationFrame`。
4. 一次渲染太多图片，GPU/内存压力过大，建议做分层加载。

## 可直接套用的参数建议
- 休闲观感: `GAP 68~76`，`DAMPING 0.14~0.18`
- 偏硬核: `GAP 62~70`，`DAMPING 0.20~0.24`
- 移动端建议把 `VISIBLE` 从 `9` 降到 `7`

## 结语
无限轮盘本质上是“数学映射 + 视图复用 + 输入平滑”的组合题。  
只要把这三块拆开做，复杂度会明显下降，代码也更稳。

如果你也在做音乐游戏、图库、卡片选择器，这套思路基本都能直接迁移。  
后续如果我把 osu track 里这块再拆成独立组件，会再补一篇工程化版本（含 hooks / typed API / 单测思路）。
