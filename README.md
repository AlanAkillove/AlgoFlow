# AlgoFlow

**Interactive ACM Algorithm Visualization Engine & Monograph Studio**

English | [简体中文](./README_CN.md) · [Live Studio](https://alanakillove.github.io/AlgoFlow/) · [Architecture RFC](./docs/design/v2-architecture.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-144d8a.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-144d8a.svg)](https://www.typescriptlang.org/)
[![Vue 3](https://img.shields.io/badge/Vue-3.4-166534.svg)](https://vuejs.org/)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/studio-dijkstra-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/studio-dijkstra-light.png" />
    <img src="./docs/assets/studio-dijkstra-light.png" alt="AlgoFlow v2 Studio — Dijkstra 3-view Monograph & Cyanotype interface" width="100%" />
  </picture>
</p>

AlgoFlow v2 synchronizes **identity-keyed algorithm traces**, **physics-interpolated SVG diagrams**, and **C++ / Python / TypeScript code spotlighting** in a bespoke **Monograph & Cyanotype** interface (archival mathematical plate in Light mode; Prussian engineering cyanotype in Dark mode).

---

## Visual Showcase

<table>
  <tr>
    <td width="50%">
      <img src="./docs/assets/studio-quicksort-dark.png" alt="QuickSort in Cyanotype Blueprint Dark Mode" width="100%" />
      <p align="center"><sub><strong>Cyanotype Blueprint (Dark)</strong> — Quick Sort with Lomuto partition brackets, gliding caliper pins, and live recursion call stack.</sub></p>
    </td>
    <td width="50%">
      <img src="./docs/assets/studio-knapsack-zh.png" alt="0/1 Knapsack 2D DP Matrix in Chinese Monograph Mode" width="100%" />
      <p align="center"><sub><strong>Monograph Plate (Light · 中文)</strong> — 0/1 Knapsack 2D DP matrix with clean-gutter Bellman transition arrows and one-click EN / 中文 toggle.</sub></p>
    </td>
  </tr>
</table>

---

## Why v2?

- **Object Constancy & True Motion**: Every visual item carries a stable `uid` across immutable `TraceFrame` snapshots (`Trace IR v2`). Stepping forward, stepping backward, or scrubbing the timeline interpolates smoothly with parabolic swap arcs and zero state drift.
- **Synchronized Multi-View Plates**: Real ACM algorithms rarely fit in one isolated data structure. Dijkstra runs **Weighted Graph + `dist[]` + Min-Heap PQ** simultaneously; Monotonic Stack syncs **Input + Result + Stack**; Binary Heap syncs **Complete Tree + Underlying Array**.
- **Code-First Pedagogy (C++ → Python → TypeScript)**: Semantic `stepLine` mapping keeps active lines highlighted cleanly even when switching languages mid-playback, alongside auto-diffed variable watchers and operation counters.
- **Monograph & Cyanotype Design System**: Hand-crafted SVG primitives (corner crop marks, diagonal engraving hatch for settled invariants, double-ring compass nodes, explicit `∅` binary-tree slots, zero generic OS emojis).
- **Zero-Playwright Export & Slidev/Iframe Ready**: Export themed vector `.svg` plates or self-contained offline `.html` players directly, or embed any algorithm via `<AlgoEmbed>` / `?embed=1`.

---

## Built-in 16 ACM Algorithm Plates

| Plate | Category | Algorithm | Synchronized Views | Complexity |
| :---: | --- | --- | --- | --- |
| `01` | Graphs | **Dijkstra's Shortest Path** | Weighted Graph + `dist[]` + Min-Heap PQ | `O((V + E) log V)` |
| `02` | Graphs | **BFS Level-Order Shortest Path** | Unweighted Graph + FIFO Queue + `dist[]` | `O(V + E)` |
| `03` | Graphs | **Topological Sort (Kahn's)** | DAG + `indeg[]` + Zero-Indegree Queue | `O(V + E)` |
| `04` | Graphs | **Kruskal's MST (Union-Find)** | Weighted Graph + DSU `parent[]` | `O(E log E)` |
| `05` | Sorting | **Quick Sort (Lomuto)** | Bar Elevation + Recursion Call Stack | `O(n log n)` avg |
| `06` | Sorting | **Merge Sort** | Main Array + Auxiliary Buffer + Call Stack | `O(n log n)` |
| `07` | Sorting | **Heap Sort (In-Place)** | Bar Elevation + Active Max-Heap Tree | `O(n log n)` |
| `08` | Linear | **Monotonic Stack (Next Greater)** | Input Array + Answer Array + Stack | `O(n)` |
| `09` | Linear | **Sliding Window (Sum ≤ K)** | Cells + `L / R` Pointers + Window Bracket | `O(n)` |
| `10` | Linear | **Binary Search** | Sorted Cells + `l / mid / r` Invariants | `O(log n)` |
| `11` | Strings | **KMP String Matching (`π[]`)** | Text `T[]` + Pattern `P[]` + Prefix Table `π[]` | `O(n + m)` |
| `12` | Trees | **BST Search & Insert** | Explicit Left/Right Slots + `∅` Markers | `O(h)` |
| `13` | Trees | **Max-Heap Push & Sift-Up** | Binary Tree + Array `⌊(i-1)/2⌋` | `O(log n)` |
| `14` | Trees | **Segment Tree (Range Sum Query)** | Interval Tree `[l..r]` + Base Array + Call Stack | `O(log n)` |
| `15` | DP | **0/1 Knapsack (2D DP)** | 2D Matrix + Bellman Arrows + Traceback | `O(n · W)` |
| `16` | DP | **Longest Common Subsequence (LCS)** | 2D Character Matrix + Match Arrows + Traceback | `O(n · m)` |

---

## Quick Start

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. Use the top bar to switch presets, click **Edit Input** to run custom data in real time, toggle **EN / 中文**, switch **Monograph / Blueprint**, or export crisp vector SVGs.

### Keyboard Shortcuts

`Space` Play / Pause · `←` / `→` Step Backward / Forward · `Home` / `End` First / Last Frame

---

## Embedding in Slidev, Docs, or Blogs

**Via iframe (pure chromeless embed mode):**

```html
<iframe
  src="https://alanakillove.github.io/AlgoFlow/?algo=dijkstra&theme=dark&locale=en&embed=1"
  width="100%"
  height="620"
  style="border: 0;"
></iframe>
```

**Via Vue 3 / Slidev component (`@algoflow/ui`):**

```vue
<script setup lang="ts">
import '@algoflow/ui/style.css'
import { AlgoEmbed } from '@algoflow/ui'
import { dijkstraAlgorithm, runDijkstra } from '@algoflow/core'

const trace = runDijkstra(dijkstraAlgorithm.presets[0].input)
</script>

<template>
  <AlgoEmbed :trace="trace" theme="light" locale="en" default-language="cpp" />
</template>
```

---

## CLI Tracing & Offline Export (`@algoflow/cli`)

Author custom algorithms with zero double bookkeeping using isolated `worker_threads` (JS) or subprocess (Python) sandboxes:

```bash
# Generate a starter script (js or py)
pnpm cli trace --template py -o my-sort.py

# Run script in isolated sandbox -> validated Trace IR v2 JSON
pnpm cli trace examples/bubble-sort.js -o bubble.trace.json

# Validate any Trace IR v2 JSON (Ajv Draft-07 + semantic invariants)
pnpm cli validate bubble.trace.json

# Export self-contained offline interactive HTML or Monograph/Cyanotype SVG (no Playwright)
pnpm cli export bubble.trace.json --format html --theme dark -o bubble.html
pnpm cli export bubble.trace.json --format svg --frame 0 --theme light -o plate.svg
```

---

## Repository Structure

```text
packages/
├── core/   # @algoflow/core — Zero-DOM Trace IR v2, Tracked* SDK, TracePlayer, 8 ACM runners
├── ui/     # @algoflow/ui   — Monograph & Cyanotype SVG renderers, TweenDriver, <AlgoEmbed>
└── cli/    # @algoflow/cli  — worker_threads JS / Python tracer, validator, HTML/SVG exporter
src/        # AlgoFlow v2 Interactive Web Studio (deployed to GitHub Pages)
examples/   # Starter JS & Python trace scripts
docs/       # Architecture RFC (v2-architecture.md) & verified visual assets
```

## Development & Verification

```bash
pnpm lint       # ESLint across core, ui, cli, and studio
pnpm typecheck  # Strict tsc & vue-tsc checks
pnpm test       # Vitest suite (Schema, oracles, player, UI mount, sandbox timeout)
pnpm build      # Build all 3 packages + Studio static bundle
```

## License

[MIT](./LICENSE) © Jianqiu Zheng
