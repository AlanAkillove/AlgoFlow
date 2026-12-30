# AlgoFlow v2 架构重构与产品设计方案（RFC）

> **状态**：已定稿（Approved — Executing on `feat/v2-studio`）  
> **目标版本**：`v2.0.0`  
> **设计路线**：路线 A — 聚焦「算法追踪与物理补间可视化内核 + 交互式 Web Studio + 轻量嵌入能力」，剥离自研 PPT 框架包袱  
> **美学体系**：**Monograph & Cyanotype（数理图版 × 氰版蓝图）**  
> **默认语言**：UI 默认 **English**（支持一键切换 **EN / 中文**）；代码栏首位 **C++**，其次 **Python**，再其次 **TypeScript**  
> **适用仓库**：`AlanAkillove/AlgoFlow`

---

## 1. 背景与第一性原理

### 1.1 我们在解决什么不可替代的问题？

在算法教学、ACM/OI 题解分享与数据结构课程中，存在一条长期未被填平的断层：

| 工具形态 | 代表产品 | 优势 | 根本短板 |
| --- | --- | --- | --- |
| 通用演示文稿 | PowerPoint / Slidev / Marp / Typst | 排版、演讲者模式、导出体系已极度成熟 | 无法驱动算法状态，讲师只能手动绘制数十张静态帧 |
| 在线算法可视化站 | VisuAlgo / Algorithm Visualizer / Python Tutor | 能单步运行固定算法 | 脱离讲演叙事与自定义代码，难以嵌入幻灯片、博客与课程笔记 |
| 离线数学动画引擎 | Manim | 画面表现力极强 | 不可交互、编译链路重，无法实时改输入数据或听众自主拖进度 |

从第一性原理出发，**AlgoFlow 的真正护城河**只有一句话：

> **让「算法执行轨迹（Trace） ↔ 物理连贯的视觉演进（Visual State） ↔ 代码行与变量不变量（Code & Invariants）」三者严格同步，既能打开网页即交互把玩，又能以单标签 / 单文件零摩擦嵌入 Slidev、博客和课程文档。**

### 1.2 v0.1 现状的结构性病灶（为什么必须重构而非打补丁）

对现有代码库的全面审计暴露了五个无法靠修补皮肤解决的底层问题：

1. **假动画（无物体恒常性）**：`AnimationPlayer.ts` 仅用 `anime({ targets: {}, duration })` 充当定时器，各视图直接离散改状态并整帧重绘；`GraphViz.vue` 在每次 `render()` 中重新运行含 `Math.random()` 的 `d3-force`，导致单步切换时节点可能抖动重排。
2. **代码与状态割裂**：v1 的 `animation.json` 仅有 `action / target / value / description`，缺乏 `activeLines`（代码行映射）、`variables`（变量表）、`callStack`（递归栈）与操作计数器，学生看不到"哪一行代码触发了这次变化"。
3. **单一数据结构限制**：每段动画只能绑定一种 `type`，无法表达真实 ACM 算法的多视图联动（例如 Dijkstra 同时需要 **图 + 优先队列 + `dist[]` 数组**，单调栈同时需要 **原数组 + 栈**）。
4. **架构空转与死代码堆积**：
   - `@algoflow/core` 引入了 `@slidev/parser`，但主应用 `useApp.ts` 并未调用，而是手写按行扫 `---` 的切页循环；
   - `src/composables/` 下 6 个拆分模块被 734 行 `useApp.ts` 复制吞并；
   - `@algoflow/effects` 构建了但从未接入渲染器；
   - `TreeViz` / `GraphViz` 绕开 `AnimationPlayer` 手写 `while + setTimeout`，且后退（`prev()`）无法撤销历史高亮；
   - PDF/PNG 导出模式在 `SlideRenderer.vue` 中直接把 `algoflow` 块替换成占位文本，核心画面在导出时完全丢失。
5. **脚本创作双重记账与伪沙箱**：用户必须同时维护本地数组并手动同步调用 `algoflow.swapAnimated()`（v1 内置的 JS 冒泡模板甚至因此出现本地 `arr` 未交换的真实逻辑 Bug）；JS 执行器用主进程 `AsyncFunction` + `Promise.race`，同步死循环无法被超时终止。

---

## 2. 产品定位、目标与明确边界（Non-Goals）

### 2.1 v2 三大核心形态

1. **AlgoFlow Studio（旗舰 Web 交互工作台，托管于 GitHub Pages）**
   - 零安装打开即用；内置高频 ACM / 数据结构经典算法目录；
   - 支持**实时编辑输入数据**（手动输入 / 随机 / 几乎有序 / 逆序 / 边界用例），浏览器内毫秒级重新生成完整 Trace；
   - 三区联动界面：**SVG 主画布（支持多视图同屏）+ 代码/变量/指标侧栏 + 可拖拽时间轴底座**；
   - 支持一键导出当前帧 **SVG / PNG**、导出**离线单文件 HTML**、复制 **Embed URL / Slidev 代码片段**。
2. **`@algoflow/ui` 可复用组件库（原生兼容 Slidev 与任意 Vue 3 应用）**
   - 一个组件 `<AlgoEmbed :trace="trace" layout="split" />` 即可把完整交互播放器嵌进 Slidev、VitePress 或个人博客；
   - 支持纯无壳模式 `?embed=1&algo=dijkstra&theme=dark`，可通过 `<iframe>` 嵌入 Notion、Obsidian 或静态网页。
3. **`@algoflow/cli` 轻量轨迹录制与验证工具**
   - 通过无双重记账的 `Tracked*` SDK（TypeScript / Python）将用户自定义算法录制为标准 **Trace IR v2 JSON**，并支持本地预览、Schema 校验与单文件 HTML 打包。

### 2.2 明确不做什么（Non-Goals）

为了避免再次陷入「半成品 PPT 框架」泥潭，v2 明确**不做**：
- 不再自研 Markdown 幻灯片切页引擎（`---` 分页、frontmatter 布局、`v-click`、页面切换转场）；幻灯片编排完全交给 Slidev / Reveal.js / Marp。
- 不再维护画笔涂鸦层、激光笔、双屏演讲者同步窗口与演讲计时器。
- 不再依赖 Playwright 启动无头浏览器截图导出 PPT（改为零依赖原生 SVG 序列化与单文件 HTML 导出）。
- 不做大而全的在线 IDE 或远程判题评测机（聚焦可视化与教学追踪）。

---

## 3. 总体架构与仓库拓扑

### 3.1 Monorepo 瘦身：从 5 个重叠包收束为「3 核心包 + 1 Studio 应用」

```mermaid
flowchart LR
    subgraph Core["@algoflow/core (Pure TS, Zero DOM)"]
        IR["Trace IR v2 & Ajv Schema"]
        SDK["Tracked* Tracer SDK"]
        PLAYER["TracePlayer State Machine"]
        ALGOS["Built-in ACM Algorithm Runners"]
    end

    subgraph UI["@algoflow/ui (Vue 3 + SVG Motion)"]
        TWEEN["TweenScheduler (FLIP / Arc / Spring)"]
        VIEWS["5 SVG View Renderers"]
        PANELS["CodePanel / InspectorPanel / TimelineBar"]
        EMBED["AlgoEmbed (Slidev / Vue / iframe)"]
    end

    subgraph Studio["apps/studio (Web App -> GitHub Pages)"]
        CATALOG["Algorithm Catalog & Input Editor"]
        WORKSPACE["3-Zone Slate Studio Workspace"]
        EXPORTER["SVG / Standalone HTML Exporter"]
    end

    subgraph CLI["@algoflow/cli (Node CLI)"]
        TRACE["trace (Worker JS / Python -> IR v2)"]
        VALID["validate / preview / export"]
    end

    SDK --> IR
    ALGOS --> SDK
    IR --> PLAYER
    PLAYER --> UI
    TWEEN --> VIEWS
    UI --> Studio
    Core --> Studio
    Core --> CLI
    UI --> CLI
```

### 3.2 目标目录结构

```text
AlgoFlow/
├── packages/
│   ├── core/                    # @algoflow/core — 纯 TS，零浏览器依赖
│   │   ├── src/
│   │   │   ├── ir/              # TraceDocument / TraceFrame / ViewState 类型与 JSON Schema
│   │   │   ├── tracer/          # Tracer + TrackedArray / Stack / Queue / Tree / Graph / Matrix
│   │   │   ├── player/          # TracePlayer 确定性状态机（play/pause/seek/step/speed）
│   │   │   └── algorithms/      # 内置经典算法 Runner（纯函数 Input -> TraceDocument）
│   │   └── tests/
│   ├── ui/                      # @algoflow/ui — Vue 3 可视化组件库（可独立发布/接入 Slidev）
│   │   ├── src/
│   │   │   ├── theme/           # Slate Studio CSS Tokens（Light / Dark 全变量化）
│   │   │   ├── motion/          # TweenScheduler、缓动曲线、换位弧线与退场残影计算
│   │   │   ├── layouts/         # 确定性布局引擎（Array / TidyTree / SeededGraph / Matrix）
│   │   │   ├── renderers/       # ArrayRenderer / LinearRenderer / TreeRenderer / GraphRenderer / MatrixRenderer
│   │   │   └── components/      # AlgoStage / CodePanel / InspectorPanel / TimelineBar / AlgoEmbed
│   │   └── tests/
│   └── cli/                     # @algoflow/cli — trace / validate / preview / export
│       ├── src/
│       │   ├── sandbox/         # Node worker_threads 隔离执行器 + Python Tracked* 包装器
│       │   └── commands/        # trace.ts / validate.ts / preview.ts / export.ts
│       └── tests/
├── apps/
│   └── studio/                  # 旗舰交互式 Web Studio（构建后直接发布 GitHub Pages）
│       ├── src/
│       │   ├── components/      # TopBar / CatalogDrawer / InputEditor / ExportDialog
│       │   ├── views/           # StudioView / EmbedView
│       │   └── utils/           # urlState.ts / exportSvg.ts / exportHtml.ts
│       └── index.html
├── docs/
│   ├── design/
│   │   └── v2-architecture.md   # 本文档
│   └── assets/                  # Studio 实机截图与示例资源
└── .github/workflows/
    ├── ci.yml                   # typecheck + lint + unit test + build
    └── deploy-pages.yml         # 自动部署 apps/studio 至 GitHub Pages
```

---

## 4. 核心数据模型：Snapshot Trace IR v2

v2 架构的灵魂是**「基于稳定实体 ID 的不可变帧快照（Identity-Keyed Immutable Frame Snapshots）」**。

### 4.1 为什么抛弃纯操作日志（Delta Log），改用不可变帧快照？

| 维度 | v1 操作日志 (`swap [0,1]`) | v2 实体化不可变帧快照 (`frames[t]`) |
| --- | --- | --- |
| 后退一步 / 拖拽进度条 | 必须从第 0 步重放至 `t`，稍有漏状态即脏数据 | **`O(1)` 瞬时随机访问**，绝对零状态漂移 |
| 物体恒常性动画 | 数组值互换但索引不变，渲染器不知道谁去了哪 | 每个元素带唯一 `uid`，渲染器直接对 `uid` 的旧坐标→新坐标插值 |
| 重复值区分 | `[5, 3, 5]` 无法区分两个 `5` 的轨迹 | `item-0 (5)` 与 `item-2 (5)` 轨迹完全独立 |
| 多视图联动 | 无法表达 | 单帧 `views[]` 原生容纳多个同步视图 |
| 内存开销 | 极小 | 教学轨迹通常 20–400 帧（单帧约 1–2 KB，总计 < 600 KB）；超过 500 帧时可选启用 Keyframe(每 32 帧)+JSON Patch 压缩，对外 API 仍透明返回完整帧 |

### 4.2 核心 TypeScript 接口设计

```ts
export type SemanticTone =
  | 'default'   // 常规元素
  | 'active'    // 当前焦点 / 游标所在（主松青色）
  | 'compare'   // 正在比较 / 探测（暖琥珀色）
  | 'mutate'    // 交换 / 写入 / 松弛更新（珊瑚红）
  | 'done'      // 已就位 / 已确定最短路 / 不变量成立（翡翠绿）
  | 'aux'       // 基准 pivot / 入队待处理 / 辅助边界（靛蓝）
  | 'muted'     // 已排除区间 / 不可达节点（低对比度灰）

export interface SourceSnippet {
  language: 'cpp' | 'python' | 'typescript' | 'pseudocode'
  label: string
  code: string
  /** 可选：将逻辑步骤号映射到该语言的真实行号 */
  lineMap?: Record<number, number[]>
}

export interface TraceDocument {
  version: '2.0'
  meta: {
    id: string
    title: string
    subtitle?: string
    category: 'sorting' | 'linear' | 'tree' | 'graph' | 'dp' | 'custom'
    difficulty?: 'intro' | 'classic' | 'acm'
    complexity: { time: string; space: string }
    tags: string[]
    summary?: string
  }
  sources: SourceSnippet[]
  /** 可用于外部 UI 展示当前运行的输入摘要 */
  inputSummary?: string
  frames: TraceFrame[]
}

export interface TraceFrame {
  index: number
  /** 逻辑行号（经 SourceSnippet.lineMap 映射到各语言真实高亮行） */
  stepLine?: number
  /** 直接指定高亮行（当仅单语言源码时使用） */
  activeLines?: number[]
  /** 教学解说与不变量提示 */
  callout: {
    badge?: string        // 如 "COMPARE" / "SWAP" / "RELAX" / "INVARIANT"
    message: string       // 一句清晰中文/英文讲解
    tone?: SemanticTone
  }
  /** 帧内变量监视器 */
  variables?: Array<{
    name: string
    value: string
    changed?: boolean
  }>
  /** 递归调用栈（快排 / 归并 / DFS） */
  callStack?: Array<{
    fn: string
    args: string
    depth: number
  }>
  /** 累计操作计数器 */
  metrics?: Record<string, number>
  /** 从上一帧过渡到当前帧的动效提示 */
  motion?: {
    kind: 'instant' | 'glide' | 'swap-arc' | 'pulse' | 'relax-edge'
    durationMs?: number
  }
  /** 本帧同屏展示的 1~3 个数据结构视图 */
  views: ViewState[]
}
```

### 4.3 五大基础视图原语（覆盖 95% ACM 与数据结构教学）

```ts
export type ViewState =
  | ArrayViewState
  | LinearViewState
  | TreeViewState
  | GraphViewState
  | MatrixViewState

export interface ArrayViewState {
  id: string
  title?: string
  kind: 'array'
  /** bars 适合排序；cells 适合二分、双指针、滑动窗口、dist[] 表格 */
  mode: 'bars' | 'cells'
  items: Array<{
    uid: string
    value: number | string
    tone?: SemanticTone
    subLabel?: string     // 如节点名 "A" 或下标之外的辅助标记
  }>
  /** 指针徽章按 id 跨帧平滑滑动，而非闪烁跳变 */
  pointers?: Array<{
    id: string
    label: string         // 如 "l", "r", "mid", "pivot", "i", "j"
    index: number
    position?: 'top' | 'bottom'
    tone?: SemanticTone
  }>
  /** 区间括号高亮（如快排当前分区 [low..high] 或滑动窗口 [L..R]） */
  ranges?: Array<{
    id: string
    from: number
    to: number
    label?: string
    tone?: SemanticTone
  }>
}

export interface LinearViewState {
  id: string
  title?: string
  kind: 'stack' | 'queue' | 'priority-queue'
  items: Array<{
    uid: string
    value: number | string
    priority?: number     // priority-queue 展示 key/dist
    tone?: SemanticTone
  }>
  capacity?: number
}

export interface TreeViewState {
  id: string
  title?: string
  kind: 'tree' | 'bst' | 'heap'
  nodes: Array<{
    uid: string
    parentUid: string | null
    /** 二叉树/BST 显式区分左右槽位，避免单右子节点居中坍缩 */
    slot?: 'left' | 'right'
    value: number | string
    badge?: string        // 如高度 h=2 / 平衡因子 bf=-1
    tone?: SemanticTone
  }>
  /** 可选高亮边（如搜索路径 / 堆上浮路径） */
  activeEdges?: Array<{ from: string; to: string; tone?: SemanticTone }>
}

export interface GraphViewState {
  id: string
  title?: string
  kind: 'graph'
  directed: boolean
  weighted: boolean
  /** 布局策略：优先确定性坐标或带固定种子的布局，严禁帧内随机抖动 */
  layoutHint: 'preset' | 'circular' | 'layered' | 'seeded-force'
  seed?: number
  nodes: Array<{
    uid: string
    label: string
    x?: number            // 归一化坐标 [0, 1] 或预设像素坐标
    y?: number
    badge?: string        // 如 Dijkstra 中的 dist = 7 / ∞
    tone?: SemanticTone
  }>
  edges: Array<{
    uid: string
    from: string
    to: string
    weight?: number | string
    tone?: SemanticTone
    curved?: boolean      // 双向边自动错开曲率
  }>
}

export interface MatrixViewState {
  id: string
  title?: string
  kind: 'matrix'
  rowHeaders?: string[]
  colHeaders?: string[]
  cells: Array<Array<{
    uid: string
    value: number | string
    tone?: SemanticTone
  }>>
  /** DP 状态转移来源箭头，如 (i-1, j-w) -> (i, j) */
  transitions?: Array<{
    from: [number, number]
    to: [number, number]
    label?: string
    tone?: SemanticTone
  }>
}
```

> **多语言行号解耦设计亮点**：算法 Runner 只需标注语义步骤号（`stepLine: 4`），而 `C++ / Python / TypeScript` 三套源码各自维护 `lineMap` 将步骤 `4` 映射到对应语言的真实代码行。用户在 Studio 切换编程语言标签时，**无需重跑算法即可实时保持高亮行精确对齐**。

---

## 5. 渲染引擎与真实物理补间架构（SVG-First）

### 5.1 为什么主渲染层从 Canvas 2D 切换为 SVG？

1. **像素级锐利度与主题响应**：算法教学 99% 场景元素数量在 5–80 之间。SVG 节点天然矢量锐利、直接读取 CSS 变量 `--af-*`（亮暗模式切换 0ms 同步，无需重绘 Canvas），字体遵循 `tabular-nums` 不跳动。
2. **零成本交互与可访问性**：节点悬停高亮、点击聚焦、查看边权与不变量提示直接利用 DOM 事件，不再手写碰撞检测。
3. **无损导出**：直接序列化当前 `<svg>` DOM 并内联计算样式即可导出矢量 `.svg` 或 2× Retina `.png`，彻底告别 Playwright 截图黑箱。
4. **可扩展性能底线**：若未来支持 300+ 条大规模排序竞赛对比视图，可在 `ArrayRenderer` 内部按 `items.length > 200` 自动降级为轻量 Canvas 快路径，对外接口保持一致。

### 5.2 确定性布局 + 跨帧补间管线（`TweenScheduler`）

```mermaid
sequenceDiagram
    participant P as TracePlayer
    participant L as LayoutEngine (Pure)
    participant T as TweenScheduler (rAF)
    participant S as SVG Renderer

    P->>L: computeScene(prevFrame, viewport)
    P->>L: computeScene(nextFrame, viewport)
    L-->>T: Prev Geometry Map and Next Geometry Map (keyed by uid)
    loop Every animation frame (p in 0..1)
        T->>T: Interpolate by uid (cubicOut / swap-arc / enter-exit)
        T->>S: Emit InterpolatedScene(p)
        S-->>S: Patch SVG transform / fill / opacity
    end
```

关键运动学规则：
- **Swap 抛物线弧（Swap Arc）**：当数组中两个 `uid` 互换水平位置 `x_prev != x_next` 且帧标记 `motion.kind === 'swap-arc'` 时，在 `p ∈ [0, 1]` 内叠加垂直偏移：
  $$\Delta y(p) = \pm A \cdot \sin(\pi p)$$
  右移元素向上拱起，左移元素轻微下沉，视觉上清晰呈现"跨过彼此"的物理轨迹，杜绝重叠混淆。
- **指针滑轨（Gliding Pointers）**：`l` / `r` / `mid` / `pivot` 指针按 `pointer.id` 参与补间，跨索引移动时顺滑滑行，并在多个指针重叠于同一索引时自动垂直堆叠防遮挡。
- **图布局缓存（Layout Memoization）**：`GraphLayout` 以 `(nodeUids, edgeTopology, layoutHint, seed, viewport)` 为缓存键只算一次，帧切换期间节点坐标绝对锁定，仅插值颜色、描边宽度、脉冲光环与 `dist` 徽章。
- **二叉树左右槽位保真（Binary Slot Tidy Tree）**：BST 与堆布局在递归分配子树水平区间时为缺失的左/右子树保留半槽位，确保「仅有右子节点」在视觉上明确向右倾斜，绝不误画成垂直居中。
- **无障碍与急速拖拽**：当用户拖动进度条（`seek`）或开启系统 `prefers-reduced-motion` 时，自动将 `durationMs = 0`，实现零延迟实时预览。

---

## 6. 零双重记账的 Tracer SDK 与内置算法库

### 6.1 解决 v1 双重记账缺陷：`Tracked*` 代理原语

算法作者（无论是内置 Runner 还是外部用户脚本）只操作一套对象——**数据结构变更与帧录制原子绑定**：

```ts
// 内置 QuickSort Runner 示例：零双重记账、自带指标与递归栈
export function runQuickSort(input: number[]): TraceDocument {
  const tracer = createTracer({
    meta: QUICK_SORT_META,
    sources: QUICK_SORT_SOURCES,
    inputSummary: `[${input.join(', ')}]`,
  })

  const a = tracer.array('main', input, { title: 'Array', mode: 'bars' })

  function partition(low: number, high: number): number {
    tracer.pushCall('partition', `low=${low}, high=${high}`)
    const pivotVal = a.get(high)
    a.setRange('part', low, high, `partition [${low}..${high}]`, 'aux')
    a.setPointer('pivot', high, 'pivot', 'aux')
    tracer.snapshot({
      stepLine: 2,
      callout: { badge: 'PIVOT', message: `选取右端元素 ${pivotVal} 作为基准`, tone: 'aux' },
      variables: { low, high, pivot: pivotVal },
    })

    let i = low - 1
    for (let j = low; j < high; j++) {
      a.setPointer('i', Math.max(low, i), 'i', 'active')
      a.setPointer('j', j, 'j', 'compare')
      const cmp = a.compare(j, high, {
        stepLine: 4,
        message: `比较 a[${j}]=${a.get(j)} 与 pivot=${pivotVal}`,
        variables: { low, high, i, j, pivot: pivotVal },
      })
      if (cmp < 0) {
        i++
        if (i !== j) {
          a.swap(i, j, {
            stepLine: 6,
            message: `a[${j}] < ${pivotVal}，交换位置 ${i} 与 ${j}`,
            variables: { low, high, i, j, pivot: pivotVal },
          })
        }
      }
    }

    if (i + 1 !== high) {
      a.swap(i + 1, high, {
        stepLine: 8,
        message: `将基准 ${pivotVal} 放到最终位置 ${i + 1}`,
      })
    }
    a.markTone(i + 1, 'done')
    tracer.popCall()
    return i + 1
  }

  // ... quickSort(0, a.length - 1)
  return tracer.build()
}
```

### 6.2 首批 8 个旗舰内置算法（覆盖全部 5 种视觉原语与多视图联动）

| 分类 | 算法 | 展示视图组合 | 教学亮点与输入可编辑性 |
| --- | --- | --- | --- |
| 排序 | **Quick Sort** | `Array (bars)` + `CallStack` | 分区括号 `[low..high]`、`i / j / pivot` 滑动指针、swap 弧线、可切换随机/逆序最坏用例 |
| 排序 | **Merge Sort** | `Array (bars)` + `Auxiliary Array (cells)` | 双数组对照演示分治归并写入过程 + 递归栈 |
| 线性与双指针 | **Binary Search** | `Array (cells)` | `l / mid / r` 三指针、`muted` 排除区实时灰化、自定义目标值 `target` |
| 线性与栈 | **Monotonic Stack (Next Greater)** | **`Array (cells)` + `Stack`**（双视图联动） | 完美体现多视图价值：右侧元素弹栈与左侧结果数组同步写入 |
| 树结构 | **BST Insert & Search** | `Tree (bst)` | 真实左右槽位、路径高亮、比较不变量解说、支持动态插入新键值 |
| 堆结构 | **Binary Heap (Build & Pop)** | **`Tree (heap)` + `Array (cells)`**（双视图联动） | 树形父子关系与底层数组下标 `2i+1 / 2i+2` 同步高亮，上浮/下沉一目了然 |
| 图论 | **Dijkstra Shortest Path** | **`Graph (weighted)` + `Priority Queue` + `dist[] Array`**（三视图联动） | 旗舰招牌示例：边松弛脉冲、节点 `dist` 徽章更新、优先队列弹出顺序全同步 |
| 动态规划 | **0/1 Knapsack DP** | **`Matrix (2D DP)` + `Items Summary`** | 网格填表 + SVG 状态转移来源箭头 `(i-1, w)` / `(i-1, w-wi) → (i, w)`，悬停可见公式代入值 |

### 6.3 外部脚本 CLI 的安全与对称设计（`@algoflow/cli`）

- **JS / TS 沙箱**：废弃主进程 `AsyncFunction`，改为 Node `worker_threads` 独立 Worker + `vm.createContext`（剥离 `process / fs / require`），超时后调用 `worker.terminate()` 强制杀死同步死循环。
- **Python 录制器**：提供与 TS 对齐的 `TrackedArray / TrackedGraph / TrackedMatrix` Python 包装类，脚本零依赖输出标准 Trace IR v2 JSON，并通过 Ajv 严格校验。
- **零 Playwright 导出**：
  - `algoflow export trace.json --format html -o out.html`：将 Trace JSON 内联进预构建的极简单页 Embed Bundle，双击或任意静态托管即可完整交互播放；
  - `algoflow export trace.json --format svg -o frames/`：基于同一纯数学布局引擎直接输出纯净矢量 SVG 帧序列（无需浏览器进程）。

---

## 7. Studio 视觉设计系统与自绘素材体系

### 7.1 美学定位：Monograph & Cyanotype（数理图版 × 氰版蓝图）

致敬 Knuth *The Art of Computer Programming*、瑞士国际主义网格与经典工程氰版蓝图，彻底摆脱千篇一律的通用后台或赛博紫模板感：

| Token | Light Mode（经典数理图版） | Dark Mode（普鲁士氰版蓝图） | 用途 |
| --- | --- | --- | --- |
| `--af-bg` | `#f8f7f3` | `#0c1826` | 主背景 + `32px` 工程坐标网格底纹 |
| `--af-bg-well` | `#efede6` | `#08121d` | 凹槽容器、语言切换底槽、时间轴轨道 |
| `--af-surface` | `#ffffff` | `#112236` | 图版卡片、侧栏、控制台表面 |
| `--af-surface-2` | `#faf9f5` | `#0e1d2e` | 次级单元格、变量卡片、代码区底色 |
| `--af-border` | `#1f2937` | `rgba(186, 220, 255, 0.28)` | 锐利 `1px` 出版级结构线（零廉价投影） |
| `--af-border-strong` | `#111827` | `rgba(186, 220, 255, 0.52)` | 强调边框、裁切角标、基线刻度 |
| `--af-ink` | `#111827` | `#eaf3fc` | 主文字、公式与数值 |
| `--af-muted` | `#525d6c` | `#8fb0cf` | 辅助标注、图号 `FIG. 01`、复杂度 |
| `--af-tone-active` | `#144d8a` | `#60c5ff` | 当前焦点 / 游标 / 活跃节点（图版钴蓝 / 蓝图天青） |
| `--af-tone-compare` | `#b45309` | `#fbbf24` | 比较 / 探测状态（铜版琥珀 / 粉笔金） |
| `--af-tone-mutate` | `#b91c1c` | `#fb7185` | 交换 / 写入 / 松弛更新（朱砂红 / 珊瑚粉） |
| `--af-tone-done` | `#166534` | `#4ade80` | 已就位 / 不变量成立（墨绿 / 翡翠绿） |
| `--af-tone-aux` | `#4338ca` | `#a5b4fc` | Pivot / 入队待处理 / 区间括号（靛蓝） |

### 7.2 专属自绘 SVG 素材与排版规范

- **排版组合**：Display / 品牌标题采用 `Instrument Serif`（衬线数理专著气质），正文采用 `Inter`，所有代码、图号、变量、下标与计数采用 `JetBrains Mono` 并强制开启 `font-variant-numeric: tabular-nums`。
- **零廉价阴影与零原生 Emoji**：层次完全由 `2px` 锐利圆角、纸面色阶与 `1px` 细线建立；所有控件图标、分类徽章、品牌 Logo 均为统一 `1.5px` 线宽自绘矢量 SVG。
- **自绘视觉原语套件**：
  1. **AlgoFlow 品牌印记**：交织节点与抛物线交换弧构成的几何徽标；
  2. **版面裁切角标（Corner Crop Marks `┌ ┐ └ ┘`）**与图版编号（`FIG. 04 · STEP 14 / 32`）；
  3. **斜纹版画填充（Diagonal Engraving Hatch `<pattern>`）**：用于已排序 / 已确定最短路的 `done` 状态，在黑白打印或色弱视角下仍具高辨识度；
  4. **游标卡尺指针（Caliper Pins）**、**抛物线 Swap Arc**、**双环罗盘图节点**、**贝尔曼 DP 槽沟转移箭头**与**显式空槽位 `∅` 二分树节点**；
  5. **5 枚专属算法分类几何徽标**（Sorting Wave / Linear Caliper / Binary Compass / Graph Constellation / DP Lattice）。
- **语言与代码默认顺序**：Studio 界面默认 **English**，顶栏提供一键 **EN / 中文** 无刷新切换；代码同步栏固定以 **C++** 为第一位（面向 ACM/OI 习惯），其次 **Python**，再其次 **TypeScript**，Shiki 主题随亮/暗自动切换 `github-light` / `github-dark`。

### 7.2 Studio 三区空间布局（`1440×900` & `1280×800` 均零裁切）

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [AlgoFlow]  Dijkstra Shortest Path ▾   [Input: Preset / Edit]  [Share] [☀] │  48px 顶栏
├───────────────────────────────────────────────────┬────────────────────────┤
│  CALLOUT STRIP: [RELAX] dist[D] = 7 → 5 via B     │  [C++] [Python] [TS]   │
│  ───────────────────────────────────────────────  │  1  while (!pq.empty())│
│                                                   │  2    auto [d,u]=...   │
│              ┌─────────────────────┐              │ ▶3    for (auto [v,w]) │  代码高亮区
│              │   Graph (SVG Main)  │              │  4      if (d+w<dist)  │  (Shiki)
│              └─────────────────────┘              │  5        dist[v]=d+w  │
│  ┌─────────────────────┐ ┌─────────────────────┐  ├────────────────────────┤
│  │ Priority Queue (SVG)│ │  dist[] Array (SVG) │  │  VARIABLES & METRICS   │
│  └─────────────────────┘ └─────────────────────┘  │  u = B   d = 3   v = D │  变量监视 +
│  ● Active  ● Compare  ● Relax  ● Settled          │  Relax: 4  Pops: 3     │  调用栈
├───────────────────────────────────────────────────┴────────────────────────┤
│  [⏮] [◀] [▶ Play] [▶] [↻]   ━━━━━●━━━━━━━━━━  14 / 38    [1.0× ▾]  [SVG]  │  56px 时间轴坞
└────────────────────────────────────────────────────────────────────────────┘
```

- **响应式与嵌入模式**：
  - 在 `?embed=1` 模式下隐藏顶栏与算法抽屉，仅保留画布 + 可选代码折叠栏 + 紧凑时间轴坞，适合直接嵌入 Slidev / 博客 `<iframe>`；
  - 宽屏（≥ 1024px）采用左右分栏；窄屏自动堆叠并允许切换「画布优先 / 代码优先」。

---

## 8. 关键架构决策记录（ADR）

| 决策项 | 选择方案 | 被放弃的备选 | 核心理由 |
| --- | --- | --- | --- |
| **ADR-1：渲染底层** | SVG 声明式渲染 + 200+ 柱可选 Canvas | 全量 Canvas 2D | 教学规模小而精，SVG 在清晰度、主题变量、交互与无损导出上全面胜出 |
| **ADR-2：状态模型** | 实体 `uid` + 不可变帧快照 `TraceFrame[]` | 命令式 Delta 日志 | 彻底消灭后退/拖拽脏状态，并天然支持跨帧 FLIP 补间与多视图同步 |
| **ADR-3：PPT 功能去留** | 剥离自研 PPT 壳，提供 `<AlgoEmbed>` 与 `?embed=1` | 维护完整自研 Slidev 竞品 | 停止重复造低完成度轮子，将 100% 精力聚焦于不可替代的算法演进体验 |
| **ADR-4：图布局稳定性** | 布局按拓扑缓存仅计算一次 + 支持预设坐标 | 每帧运行随机 `d3-force` | 消除单步播放时的节点跳动，保证教学讲解视觉锚点稳定 |
| **ADR-5：脚本沙箱** | Node `worker_threads` + `vm` + 超时强杀 | 主进程 `AsyncFunction` | 真正拦截同步死循环，隔离宿主环境文件系统与进程对象 |
| **ADR-6：版本演进策略** | v0.1 保留在历史 tag，v2 干净重构不背负旧包 | 长期兼容 v1 5 个包与旧 JSON | 现有项目未对外大规模发 npm 包，直接轻装上阵收益远高于兼容历史包袱 |

---

## 9. 从现状到 v2 的迁移与清理清单

当前本地仓库停留在 `fix/issues` 分支（含此前完成的 Slate Studio 换皮与旧版 README 更新）。建议按如下方式干净切换：

1. **归档基线**：保留现有 `main`（并可打一个 `v0.1-archive` tag 留档）；从 `main` 切出新分支 `feat/v2-studio` 开展重构（当前 `fix/issues` 上的设计 tokens 与经验直接吸收进 `packages/ui/src/theme/`）。
2. **模块处置对照表**：

| 现有模块 / 文件 | v2 处置方式 | 说明 |
| --- | --- | --- |
| `packages/core/src/theme/vars.css` | **吸收升级** | 迁移至 `packages/ui/src/theme/tokens.css`，补齐 7 语义色与暗色对比度校验 |
| `packages/visualizations/src/layouts/{array,tree,graph}.ts` | **重构保留** | 升级为纯数学确定性布局（补齐 BST 左右槽位与图布局种子缓存） |
| `packages/core/src/parser/*`, `packages/effects/*` | **移除** | 停止自研 Markdown 切页引擎与未接入的特效包，移除 `@slidev/parser` 依赖 |
| `src/composables/use{Drawing,LaserPointer,PresenterMode,Slides,App}.ts` | **移除** | 剥离 PPT 外壳与重复死代码 |
| `packages/animation/src/canvas/CanvasRenderer.ts` | **移除** | 由 SVG Renderer + `TweenScheduler` 取代 |
| `packages/animation/src/player/AnimationPlayer.ts` | **重写** | 升级为 `packages/core/src/player/TracePlayer.ts`（无 `animejs` 依赖） |
| `packages/cli/src/commands/{dev,build,export,embed}.ts` | **精简重写** | 替换为 `trace / validate / preview / export(html\|svg)`，移除 `playwright` 重依赖 |

---

## 10. 分阶段实施路线图与验收标准（DoD）

为了保证每一步都有可运行、可肉眼验证的扎实成果，分 5 个里程碑推进：

### Phase 1：`@algoflow/core` 内核与旗舰算法库
- **交付物**：
  - `Trace IR v2` TypeScript 类型 + `trace-v2.schema.json` + Ajv 校验器；
  - `Tracer` 与 `TrackedArray / TrackedStack / TrackedQueue / TrackedTree / TrackedGraph / TrackedMatrix`；
  - `TracePlayer` 确定性播放控制器；
  - 首批 4 个标杆算法 Runner：`QuickSort`、`MonotonicStack`（双视图）、`Dijkstra`（三视图）、`Knapsack01`（2D DP 矩阵）。
- **验收标准（DoD）**：纯 TS 单元测试覆盖率 ≥ 85%；验证所有 Runner 输出 100% 通过 Schema 校验、单步回溯与随机跳帧状态完全一致、无任何 DOM/Vue 依赖。

### Phase 2：`@algoflow/ui` SVG 补间引擎与核心组件
- **交付物**：
  - `TweenScheduler`（含数组 swap 抛物线弧、指针平滑滑行、节点淡入/缩放）；
  - 5 大 SVG Renderer（`Array` / `Linear` / `Tree` / `Graph` / `Matrix`）与多视图网格容器 `<AlgoStage />`；
  - `<CodePanel />`（亮暗自适应 Shiki + 多语言标签 + 当前行高亮）、`<InspectorPanel />`、`<TimelineBar />`、`<AlgoEmbed />`。
- **验收标准（DoD）**：在真实浏览器中 60fps 播放前进/后退/拖拽无闪烁、无 `ResizeObserver` 报错、亮暗主题一键切换零硬编码残色、组件库可独立构建输出 ESM + `.d.ts`。

### Phase 3：`apps/studio` 旗舰交互工作台
- **交付物**：
  - 补全剩余 4 个内置算法（`MergeSort`、`BinarySearch`、`BST`、`BinaryHeap`），达到 8 个高水准内置示例；
  - 交互式 **Input Editor**（实时编辑数组/图/背包容量 + 随机/最坏用例预设 + 输入校验提示）；
  - **URL 状态同步**与 **`?embed=1` 纯净嵌入模式**；
  - 一键导出 **当前帧 SVG / 2× PNG** 与 **离线单文件 HTML**。
- **验收标准（DoD）**：浏览器全链路 E2E 验收（`1440×900` 与 `1280×800`，Light & Dark 双主题，8 个算法逐一播放/编辑输入/后退/导出，控制台 0 error）。

### Phase 4：`@algoflow/cli` 安全录制与工作流闭环
- **交付物**：
  - `worker_threads` 隔离的 JS/TS 录制器与 Python `Tracked*` 录制器；
  - `algoflow trace / validate / preview / export` 四个清晰子命令；
  - 移除 `playwright`、`@slidev/parser`、`animejs` 等冗余重依赖，大幅缩短 `pnpm install` 与构建时间。
- **验收标准（DoD）**：包含死循环超时强杀测试、Python 录制端到端测试、单文件 HTML 离线双击可运行测试。

### Phase 5：GitHub Pages 上线与主页视觉包装升级
- **交付物**：
  - 配置 `.github/workflows/ci.yml` 与 `.github/workflows/deploy-pages.yml`，发布在线可玩的 `https://alanakillove.github.io/AlgoFlow/`；
  - 截取新版 Studio 高清亮/暗主题实机图（重点展示 **Dijkstra 三视图联动** 与 **0/1 背包 DP 转移箭头**）；
  - 更新 `AlgoFlow` 双语 README，并评估同步升级个人主页 `AlanAkillove` 的展示位。

---

## 11. 已确认决议（Locked Decisions）

1. **分支策略**：在现有 `main` 上打 `v0.1-archive` 标签留档，切出 `feat/v2-studio` 干净推进 v2 重构。
2. **视觉与美术体系**：锁定 **Direction 02 — Monograph & Cyanotype（数理图版 × 氰版蓝图）** + 全套自绘 SVG 原语与分类几何徽标。
3. **默认语言**：Studio 默认 **English**，顶栏提供一键 **EN / 中文** 切换；代码面板默认首位 **C++**，其次 **Python**，再其次 **TypeScript**。
4. **交付节奏**：按 Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 逐阶段落地，每个阶段通过自动化测试与实机浏览器验收后再推进下一阶段。
