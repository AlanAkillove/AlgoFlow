# AlgoFlow

**交互式 ACM 算法可视化引擎与数理图版工作台（Monograph & Cyanotype Studio）**

[English](./README.md) | 简体中文 · [在线体验 Studio](https://alanakillove.github.io/AlgoFlow/) · [v2 架构设计文档](./docs/design/v2-architecture.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-144d8a.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-144d8a.svg)](https://www.typescriptlang.org/)
[![Vue 3](https://img.shields.io/badge/Vue-3.4-166534.svg)](https://vuejs.org/)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/studio-dijkstra-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/studio-dijkstra-light.png" />
    <img src="./docs/assets/studio-dijkstra-light.png" alt="AlgoFlow v2 Studio — Dijkstra 三视图数理图版与氰版蓝图界面" width="100%" />
  </picture>
</p>

AlgoFlow v2 将**实体化算法执行轨迹（Trace IR v2）**、**物理补间矢量 SVG 图形**与 **C++ / Python / TypeScript 代码行高亮**严格同步，以专属设计的 **Monograph & Cyanotype（经典数理图版 × 普鲁士氰版蓝图）** 视觉语言呈现。

---

## 实机视觉展示

<table>
  <tr>
    <td width="50%">
      <img src="./docs/assets/studio-quicksort-dark.png" alt="QuickSort 氰版蓝图暗色模式" width="100%" />
      <p align="center"><sub><strong>Cyanotype 氰版蓝图（暗色）</strong> — 快速排序：分区括号、滑行卡尺指针与实时递归调用栈。</sub></p>
    </td>
    <td width="50%">
      <img src="./docs/assets/studio-knapsack-zh.png" alt="0/1 背包 2D DP 矩阵中文模式" width="100%" />
      <p align="center"><sub><strong>Monograph 数理图版（亮色 · 中文）</strong> — 0/1 背包二维 DP 表、槽沟贝尔曼转移箭头与一键中英切换。</sub></p>
    </td>
  </tr>
</table>

---

## v2 核心特性

- **物体恒常性与真实物理补间**：所有数据元素在不可变帧快照中拥有稳定 `uid`，前进、后退、进度条任意拖拽均可 `O(1)` 精准定位并平滑插值（排序交换带抛物线弧线），彻底消除回溯脏状态。
- **多视图同屏联动**：突破"单算法单结构"限制——Dijkstra 同步展示 **带权图 + `dist[]` + 小根堆 PQ**，单调栈同步 **输入数组 + 答案表 + 栈**，大根堆同步 **完全二叉树 + 底层数组**。
- **面向 ACM 的代码联动（C++ → Python → TypeScript）**：通过 `stepLine` 行号映射表解耦代码语言，播放途中切换语言 Tab 仍精确高亮当前执行行，并自动标红发生变化的监视变量。
- **专属自绘 Monograph & Cyanotype 美学**：零廉价投影、零原生 Emoji 控件；自绘版面裁切角标（`┌ ┐ └ ┘`）、斜纹版画完成态填充、双环罗盘图节点、显式 `∅` 空槽位 BST 与 5 枚算法分类几何徽标。
- **零 Playwright 导出与原生嵌入**：浏览器内一键导出内联主题色值的矢量 `.svg`；CLI 支持离线单文件 `.html` 导出；支持 `<AlgoEmbed>`（原生兼容 Slidev / Vue 3）与 `?embed=1` 纯净 iframe 嵌入。

---

## 内置 16 个经典 ACM 算法图版

| 图版 | 分类 | 算法 | 联动视图 | 复杂度 |
| :---: | --- | --- | --- | --- |
| `01` | 图论 | **Dijkstra 单源最短路径** | 带权有向图 + `dist[]` + 小根堆 PQ | `O((V + E) log V)` |
| `02` | 图论 | **BFS 广度优先最短路** | 无权无向图 + FIFO 队列 + 层数表 `dist[]` | `O(V + E)` |
| `03` | 图论 | **拓扑排序（Kahn 入度法）** | DAG 有向无环图 + `indeg[]` + 零入度队列 | `O(V + E)` |
| `04` | 图论 | **Kruskal 最小生成树（并查集）** | 带权无向图 + 并查集 `parent[]` | `O(E log E)` |
| `05` | 排序 | **快速排序（Lomuto 分区）** | 柱状高程图 + 递归调用栈 | `O(n log n)` 均摊 |
| `06` | 排序 | **归并排序** | 主数组 + 辅助缓冲区 + 调用栈 | `O(n log n)` |
| `07` | 排序 | **堆排序（原地大根堆）** | 柱状数组 + 实时收缩大根堆树 | `O(n log n)` |
| `08` | 线性 | **单调栈（下一个更大元素）** | 输入数组 + 答案数组 + 单调递减栈 | `O(n)` |
| `09` | 线性 | **滑动窗口（最长子数组和 ≤ K）** | 单元格 + `L / R` 指针 + 窗口括号 | `O(n)` |
| `10` | 线性 | **二分查找** | 有序单元格 + `l / mid / r` 不变量 | `O(log n)` |
| `11` | 字符串 | **KMP 字符串匹配（前缀函数 π）** | 文本串 `T[]` + 模式串 `P[]` + `π[]` 表 | `O(n + m)` |
| `12` | 树结构 | **二叉搜索树查找与插入** | 显式左右槽位 + `∅` 空槽提示 | `O(h)` |
| `13` | 树结构 | **大根堆插入与上浮** | 完全二叉树 + 底层数组 `⌊(i-1)/2⌋` | `O(log n)` |
| `14` | 树结构 | **线段树（区间和查询）** | 区间和线段树 `[l..r]` + 原数组 + 调用栈 | `O(log n)` |
| `15` | 动态规划 | **0/1 背包问题（二维 DP）** | 2D 矩阵 + 贝尔曼转移箭头 + 最优回溯 | `O(n · W)` |
| `16` | 动态规划 | **最长公共子序列（LCS · 二维 DP）** | 二维字符矩阵 + 匹配箭头 + 最优回溯 | `O(n · m)` |

---

## 快速启动

```bash
pnpm install
pnpm dev
```

打开 `http://localhost:3000` 即可使用。顶栏支持切换预设用例、**编辑输入**实时重算轨迹、一键切换 **EN / 中文** 与 **图版亮色 / 蓝图暗色**、复制嵌入链接或导出矢量 SVG。

快捷键：`Space` 播放/暂停 · `←` / `→` 上/下一步 · `Home` / `End` 回到首/末帧

---

## 嵌入 Slidev、博客与文档

**iframe 零配置嵌入（纯净无侧栏模式 `?embed=1`）：**

```html
<iframe
  src="https://alanakillove.github.io/AlgoFlow/?algo=dijkstra&theme=dark&locale=zh&embed=1"
  width="100%"
  height="620"
  style="border: 0;"
></iframe>
```

**Vue 3 / Slidev 组件嵌入（`@algoflow/ui`）：**

```vue
<script setup lang="ts">
import '@algoflow/ui/style.css'
import { AlgoEmbed } from '@algoflow/ui'
import { dijkstraAlgorithm, runDijkstra } from '@algoflow/core'

const trace = runDijkstra(dijkstraAlgorithm.presets[0].input)
</script>

<template>
  <AlgoEmbed :trace="trace" theme="light" locale="zh" default-language="cpp" />
</template>
```

---

## CLI 安全录制与离线导出（`@algoflow/cli`）

通过 Node `worker_threads` 隔离沙箱（可强杀同步死循环）或 Python 子进程零双重记账录制自定义轨迹：

```bash
# 生成模板脚本（js 或 py）
pnpm cli trace --template py -o my-sort.py

# 隔离运行脚本并输出校验通过的 Trace IR v2 JSON
pnpm cli trace examples/bubble-sort.js -o bubble.trace.json

# 双层校验 Trace IR v2 JSON（Ajv Draft-07 + 语义不变量）
pnpm cli validate bubble.trace.json

# 零 Playwright 导出离线单文件 HTML 或矢量 SVG
pnpm cli export bubble.trace.json --format html --theme dark -o bubble.html
pnpm cli export bubble.trace.json --format svg --frame 0 --theme light -o plate.svg
```

---

## 仓库结构

```text
packages/
├── core/   # @algoflow/core — 零 DOM 纯 TS 内核（IR v2、Tracked* SDK、TracePlayer、8 个算法）
├── ui/     # @algoflow/ui   — Monograph & Cyanotype SVG 渲染器、补间引擎、<AlgoEmbed>
└── cli/    # @algoflow/cli  — Worker JS / Python 录制器、校验器、HTML/SVG 导出器
src/        # AlgoFlow v2 交互式 Web Studio（自动部署至 GitHub Pages）
examples/   # JS & Python 自定义轨迹脚本示例
docs/       # 架构设计 RFC（v2-architecture.md）与实机截图
```

## 本地验证

```bash
pnpm lint       # 全仓 ESLint 检查
pnpm typecheck  # 严格 tsc + vue-tsc 类型检查
pnpm test       # Vitest 单元测试（Schema、算法正确性、播放器、UI 挂载、沙箱超时强杀）
pnpm build      # 构建全部 3 个包 + Studio 静态站点
```

## License

[MIT](./LICENSE) © Jianqiu Zheng
