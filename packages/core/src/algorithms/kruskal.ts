import type { AlgorithmDefinition, GraphEdgeState, GraphNodeState, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface KruskalInput {
  nodes: Array<{ id: string; label: string; x: number; y: number }>
  edges: Array<{ from: string; to: string; weight: number }>
}

const META: TraceMeta = {
  id: 'kruskal-mst',
  title: { en: "Kruskal's MST (Union-Find)", zh: 'Kruskal 最小生成树（并查集）' },
  subtitle: { en: '2-view sync: Weighted Graph & DSU parent[]', zh: '双视图联动：带权无向图与并查集 parent[]' },
  category: 'graph',
  difficulty: 'acm',
  complexity: { time: 'O(E log E)', space: 'O(V)' },
  tags: ['mst', 'greedy', 'union-find', 'dsu', 'acm'],
  summary: {
    en: 'Sorts edges by ascending weight and greedily adds each edge whose endpoints lie in different Disjoint Set Union components.',
    zh: '将边按权值从小到大排序，利用并查集判断两端点是否已连通：未连通则纳入最小生成树，否则跳过防成环。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `sort(edges.begin(), edges.end()); // by weight
iota(parent.begin(), parent.end(), 0);
int mstWeight = 0;
for (auto [w, u, v] : edges) {
  int ru = find(u), rv = find(v);
  if (ru == rv) continue; // cycle!
  parent[ru] = rv;
  mstWeight += w;
}`,
    lineMap: {
      1: [1, 2],
      2: [5],
      3: [6],
      4: [7, 8],
      5: [4],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `edges.sort(key=lambda e: e.w)
parent = {u: u for u in nodes}
mst_weight = 0
for u, v, w in edges:
    ru, rv = find(u), find(v)
    if ru == rv:
        continue  # cycle!
    parent[ru] = rv
    mst_weight += w`,
    lineMap: {
      1: [1, 2],
      2: [5],
      3: [6, 7],
      4: [8, 9],
      5: [4],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `edges.sort((a, b) => a.w - b.w)
const parent = new Map(nodes.map(u => [u, u]))
let mstWeight = 0
for (const { u, v, w } of edges) {
  const ru = find(u), rv = find(v)
  if (ru === rv) continue // cycle!
  parent.set(ru, rv)
  mstWeight += w
}`,
    lineMap: {
      1: [1, 2],
      2: [5],
      3: [6],
      4: [7, 8],
      5: [4],
    },
  },
]

export function runKruskal(input: KruskalInput): TraceDocument {
  const { nodes, edges } = input
  const nodeIndex = new Map(nodes.map((n, i) => [n.id, i]))
  const sortedEdges = edges
    .map((e, idx) => ({ ...e, uid: `ke-${e.from}-${e.to}-${idx}` }))
    .sort((a, b) => a.weight - b.weight)

  const graphNodes: GraphNodeState[] = nodes.map((n) => ({
    uid: n.id,
    label: n.label,
    x: n.x,
    y: n.y,
    badge: `set ${n.label}`,
  }))

  const graphEdges: GraphEdgeState[] = sortedEdges.map((e) => ({
    uid: e.uid,
    from: e.from,
    to: e.to,
    weight: e.weight,
  }))

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `|V|=${nodes.length}, |E|=${edges.length} · sorted w=[${sortedEdges.map((e) => e.weight).join(',')}]`,
  })

  const graph = tracer.graph('mst', {
    title: { en: 'Weighted Undirected Graph', zh: '带权无向图' },
    directed: false,
    weighted: true,
    layoutHint: 'preset',
    nodes: graphNodes,
    edges: graphEdges,
  })

  const dsuArr = tracer.array<string>(
    'dsu',
    nodes.map((n) => n.label),
    {
      title: { en: 'Union-Find parent[]', zh: '并查集父节点 parent[]' },
      mode: 'cells',
      subLabels: nodes.map((n) => n.label),
    }
  )

  const parent = new Map<string, string>(nodes.map((n) => [n.id, n.id]))
  const find = (x: string): string => {
    let cur = x
    while (parent.get(cur) !== cur) {
      cur = parent.get(cur)!
    }
    return cur
  }

  let mstWeight = 0
  let picked = 0
  tracer.setMetric('mstWeight', 0)
  tracer.setMetric('edgesPicked', 0)
  tracer.setMetric('cyclesSkipped', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'SORT EDGES',
      message: {
        en: `Sorted ${sortedEdges.length} edges by ascending weight; each vertex starts in its own DSU set.`,
        zh: `已将 ${sortedEdges.length} 条边按权值升序排列，每个节点初始化为独立并查集。`,
      },
      tone: 'active',
    },
    variables: { edges: sortedEdges.length, mstWeight: 0, components: nodes.length },
    motion: { kind: 'instant', durationMs: 0 },
  })

  for (const edge of sortedEdges) {
    if (picked >= nodes.length - 1) break
    const ru = find(edge.from)
    const rv = find(edge.to)
    const uIdx = nodeIndex.get(edge.from)!
    const vIdx = nodeIndex.get(edge.to)!

    graph.clearTransient()
    dsuArr.clearTransient()
    graph.setEdgeTone(edge.uid, 'compare', false)
    graph.setNodeTone(edge.from, 'compare', false)
    graph.setNodeTone(edge.to, 'compare', false)
    dsuArr.setPointer('u', uIdx, 'u', 'compare', 'top')
    dsuArr.setPointer('v', vIdx, 'v', 'compare', 'bottom')

    if (ru === rv) {
      tracer.incrementMetric('cyclesSkipped', 1)
      graph.setEdgeTone(edge.uid, 'muted', true)
      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'SKIP CYCLE',
          message: {
            en: `Edge ${edge.from}—${edge.to} (w=${edge.weight}): find(${edge.from}) = find(${edge.to}) = ${ru}. Skip to avoid cycle!`,
            zh: `边 ${edge.from}—${edge.to} (权=${edge.weight})：两端同属集合 ${ru}，选入将成环，跳过！`,
          },
          tone: 'compare',
        },
        variables: { edge: `${edge.from}-${edge.to}`, w: edge.weight, root: ru, mstWeight },
        motion: { kind: 'glide', durationMs: 380 },
      })
    } else {
      parent.set(ru, rv)
      mstWeight += edge.weight
      picked++
      tracer.setMetric('mstWeight', mstWeight)
      tracer.setMetric('edgesPicked', picked)

      const ruIdx = nodeIndex.get(ru)!
      dsuArr.set(ruIdx, rv, 'mutate')
      graph.setEdgeTone(edge.uid, 'done', true)
      graph.setNodeTone(edge.from, 'done', true)
      graph.setNodeTone(edge.to, 'done', true)
      for (const n of nodes) {
        graph.setNodeBadge(n.id, `set ${find(n.id)}`)
      }

      tracer.snapshot({
        stepLine: 4,
        callout: {
          badge: 'UNION + ADD',
          message: {
            en: `Add ${edge.from}—${edge.to} (w=${edge.weight}) to MST! Union(${ru} → ${rv}), total weight = ${mstWeight}.`,
            zh: `将边 ${edge.from}—${edge.to} (权=${edge.weight}) 纳入 MST！合并集合 ${ru} → ${rv}，总权 = ${mstWeight}。`,
          },
          tone: 'mutate',
        },
        variables: { edge: `${edge.from}-${edge.to}`, w: edge.weight, union: `${ru}→${rv}`, mstWeight },
        motion: { kind: 'relax-edge', durationMs: 500 },
      })
    }
  }

  graph.clearTransient()
  dsuArr.clearTransient()
  dsuArr.clearPointers()

  tracer.snapshot({
    stepLine: 5,
    callout: {
      badge: 'MST DONE',
      message: {
        en: `Minimum Spanning Tree complete! Selected ${picked} edges with total weight = ${mstWeight}.`,
        zh: `最小生成树构建完成！共选 ${picked} 条边，最小总权值 = ${mstWeight}。`,
      },
      tone: 'done',
    },
    variables: { mstWeight, edgesPicked: picked },
    motion: { kind: 'pulse', durationMs: 440 },
  })

  return tracer.build()
}

export const kruskalAlgorithm: AlgorithmDefinition<KruskalInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic-6',
      label: { en: '6-Node Network (With Cycles)', zh: '6 节点带环加权网' },
      input: {
        nodes: [
          { id: 'A', label: 'A', x: 0.12, y: 0.50 },
          { id: 'B', label: 'B', x: 0.38, y: 0.20 },
          { id: 'C', label: 'C', x: 0.38, y: 0.80 },
          { id: 'D', label: 'D', x: 0.68, y: 0.20 },
          { id: 'E', label: 'E', x: 0.68, y: 0.80 },
          { id: 'F', label: 'F', x: 0.90, y: 0.50 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 4 },
          { from: 'A', to: 'C', weight: 2 },
          { from: 'B', to: 'C', weight: 3 },
          { from: 'B', to: 'D', weight: 5 },
          { from: 'C', to: 'E', weight: 6 },
          { from: 'B', to: 'E', weight: 7 },
          { from: 'D', to: 'E', weight: 1 },
          { from: 'D', to: 'F', weight: 3 },
          { from: 'E', to: 'F', weight: 8 },
        ],
      },
    },
  ],
  validateInput(input) {
    if (!input.nodes || input.nodes.length < 2 || input.nodes.length > 10) {
      return 'Graph must have between 2 and 10 nodes.'
    }
    return null
  },
  run: runKruskal,
}
