import type { AlgorithmDefinition, GraphEdgeState, GraphNodeState, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface DijkstraInput {
  source: string
  nodes: Array<{ id: string; label: string; x: number; y: number }>
  edges: Array<{ from: string; to: string; weight: number }>
}

const META: TraceMeta = {
  id: 'dijkstra',
  title: { en: "Dijkstra's Shortest Path", zh: 'Dijkstra 单源最短路径' },
  subtitle: { en: '3-view sync: Weighted Graph, dist[] & Min-Heap PQ', zh: '三视图联动：带权有向图、dist[] 数组与小根堆优先队列' },
  category: 'graph',
  difficulty: 'acm',
  complexity: { time: 'O((V + E) log V)', space: 'O(V + E)' },
  tags: ['shortest-path', 'greedy', 'priority-queue', 'multi-view', 'acm'],
  summary: {
    en: 'Greedily settles the closest unvisited vertex using a min-heap priority queue and relaxes outgoing edges for non-negative edge weights.',
    zh: '面向非负边权图，借助小根堆优先队列每次取出距离最近的未定节点，松弛其出边并跳过堆中的过期条目。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `using P = pair<int, int>;
vector<int> dist(n, INF);
priority_queue<P, vector<P>, greater<P>> pq;
dist[src] = 0; pq.emplace(0, src);
while (!pq.empty()) {
  auto [d, u] = pq.top(); pq.pop();
  if (d > dist[u]) continue; // stale entry
  for (auto [v, w] : adj[u]) {
    if (d + w < dist[v]) {
      dist[v] = d + w;
      pq.emplace(dist[v], v);
    }
  }
}`,
    lineMap: {
      1: [2, 3, 4],
      2: [6],
      3: [7],
      4: [8, 9],
      5: [10, 11],
      6: [5],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `dist = {u: float('inf') for u in nodes}
dist[src] = 0
pq = [(0, src)]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue  # stale entry
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))`,
    lineMap: {
      1: [1, 2, 3],
      2: [5],
      3: [6, 7],
      4: [8, 9],
      5: [10, 11],
      6: [4],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `const dist = new Map(nodes.map(u => [u, Infinity]))
dist.set(src, 0)
const pq: Array<[number, string]> = [[0, src]]
while (pq.length > 0) {
  pq.sort((a, b) => a[0] - b[0])
  const [d, u] = pq.shift()!
  if (d > dist.get(u)!) continue // stale entry
  for (const [v, w] of adj.get(u)!) {
    if (d + w < dist.get(v)!) {
      dist.set(v, d + w)
      pq.push([d + w, v])
    }
  }
}`,
    lineMap: {
      1: [1, 2, 3],
      2: [5, 6],
      3: [7],
      4: [8, 9],
      5: [10, 11],
      6: [4],
    },
  },
]

interface HeapEntry {
  uid: string
  dist: number
  node: string
}

export function runDijkstra(input: DijkstraInput): TraceDocument {
  const { source, nodes, edges } = input
  const nodeIndex = new Map<string, number>(nodes.map((n, i) => [n.id, i]))
  const adj = new Map<string, Array<{ to: string; weight: number; edgeUid: string }>>()
  nodes.forEach((n) => adj.set(n.id, []))

  const graphNodes: GraphNodeState[] = nodes.map((n) => ({
    uid: n.id,
    label: n.label,
    x: n.x,
    y: n.y,
    badge: n.id === source ? 'd = 0' : 'd = ∞',
    tone: n.id === source ? 'active' : 'default',
  }))

  const graphEdges: GraphEdgeState[] = edges.map((e, idx) => {
    const uid = `e-${e.from}-${e.to}-${idx}`
    adj.get(e.from)?.push({ to: e.to, weight: e.weight, edgeUid: uid })
    return {
      uid,
      from: e.from,
      to: e.to,
      weight: e.weight,
    }
  })

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `|V|=${nodes.length}, |E|=${edges.length} · src=${source}`,
  })

  const graph = tracer.graph('graph', {
    title: { en: 'Weighted Directed Graph', zh: '带权有向图' },
    directed: true,
    weighted: true,
    layoutHint: 'preset',
    nodes: graphNodes,
    edges: graphEdges,
  })

  const distArr = tracer.array<number | string>(
    'dist',
    nodes.map((n) => (n.id === source ? 0 : '∞')),
    {
      title: { en: 'dist[] Table', zh: '最短距离表 dist[]' },
      mode: 'cells',
      subLabels: nodes.map((n) => n.label),
    }
  )

  const pqView = tracer.linear<string>('pq', 'priority-queue', {
    title: { en: 'Min-Heap Priority Queue', zh: '小根堆优先队列' },
  })

  const dist = new Map<string, number>()
  const settled = new Set<string>()
  const parentEdge = new Map<string, string>()
  nodes.forEach((n) => dist.set(n.id, n.id === source ? 0 : Infinity))

  const pqEntries: HeapEntry[] = []
  const pushPq = (d: number, nodeId: string, subtitle: string, tone: 'aux' | 'mutate' | 'active') => {
    const uid = pqView.push(`(${d}, ${nodeId})`, { priority: d, subtitle, tone })
    pqEntries.push({ uid, dist: d, node: nodeId })
    pqEntries.sort((a, b) => a.dist - b.dist)
  }

  pushPq(0, source, 'SOURCE', 'active')
  distArr.setTransientTone(nodeIndex.get(source)!, 'active')

  tracer.setMetric('pops', 0)
  tracer.setMetric('checks', 0)
  tracer.setMetric('relaxations', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Set dist[${source}] = 0 and push (0, ${source}) into the min-heap priority queue.`,
        zh: `初始化 dist[${source}] = 0，并将 (0, ${source}) 压入小根堆优先队列。`,
      },
      tone: 'active',
    },
    variables: { src: source, 'pq.size': pqEntries.length, settled: `0/${nodes.length}` },
    motion: { kind: 'instant', durationMs: 0 },
  })

  while (pqEntries.length > 0) {
    pqEntries.sort((a, b) => a.dist - b.dist)
    const entry = pqEntries.shift()!
    pqView.shift()
    tracer.incrementMetric('pops', 1)

    const { dist: d, node: u } = entry
    const uIdx = nodeIndex.get(u)!

    graph.clearTransient()
    distArr.clearTransient()
    pqView.clearTones()

    const currentDistU = dist.get(u)!
    if (d > currentDistU) {
      distArr.setPointer('u', uIdx, 'u', 'muted', 'top')
      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'SKIP STALE',
          message: {
            en: `Popped (${d}, ${u}), but dist[${u}] is already ${currentDistU} < ${d}. Skip stale heap entry.`,
            zh: `弹出过期条目 (${d}, ${u})，当前 dist[${u}] = ${currentDistU} < ${d}，直接跳过。`,
          },
          tone: 'muted',
        },
        variables: { u, poppedD: d, 'dist[u]': currentDistU, 'pq.size': pqEntries.length },
        motion: { kind: 'glide', durationMs: 360 },
      })
      continue
    }

    settled.add(u)
    graph.setNodeTone(u, 'active', false)
    const incomingEdge = parentEdge.get(u)
    if (incomingEdge) {
      graph.setEdgeTone(incomingEdge, 'done', true)
    }
    distArr.setPointer('u', uIdx, 'u', 'active', 'top')
    distArr.removePointer('v')
    distArr.setTransientTone(uIdx, 'active')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: 'POP MIN',
        message: {
          en: `Pop closest vertex (${d}, ${u}) from min-heap. dist[${u}] = ${d} is now finalized.`,
          zh: `从小根堆弹出最近节点 (${d}, ${u})，此时 dist[${u}] = ${d} 已最终确定。`,
        },
        tone: 'active',
      },
      variables: { u, d, 'pq.size': pqEntries.length, settled: `${settled.size}/${nodes.length}` },
      motion: { kind: 'pulse', durationMs: 440 },
    })

    for (const edge of adj.get(u) ?? []) {
      const v = edge.to
      const w = edge.weight
      const vIdx = nodeIndex.get(v)!
      const oldDist = dist.get(v)!
      const candidate = d + w
      tracer.incrementMetric('checks', 1)

      graph.clearTransient()
      graph.setNodeTone(u, 'active', false)
      graph.setEdgeTone(edge.edgeUid, 'compare', false)
      graph.setNodeTone(v, 'compare', false)
      distArr.clearTransient()
      distArr.setTransientTone(uIdx, 'active')
      distArr.setTransientTone(vIdx, 'compare')
      distArr.setPointer('v', vIdx, 'v', 'compare', 'bottom')

      const oldLabel = Number.isFinite(oldDist) ? String(oldDist) : '∞'
      if (candidate < oldDist) {
        dist.set(v, candidate)
        parentEdge.set(v, edge.edgeUid)
        tracer.incrementMetric('relaxations', 1)

        // Mark any older PQ entries for v as stale
        for (const existing of pqEntries) {
          if (existing.node === v) {
            pqView.setSubtitleByUid(existing.uid, 'STALE')
            pqView.setToneByUid(existing.uid, 'muted')
          }
        }

        pushPq(candidate, v, 'PUSHED', 'mutate')
        graph.setEdgeTone(edge.edgeUid, 'mutate', false)
        graph.setNodeTone(v, 'mutate', false)
        graph.setNodeBadge(v, `${oldLabel} → ${candidate}`)
        distArr.set(vIdx, candidate, 'mutate')
        distArr.setPointer('v', vIdx, 'v', 'mutate', 'bottom')

        tracer.snapshot({
          stepLine: 5,
          callout: {
            badge: 'RELAX',
            message: {
              en: `Edge ${u} → ${v} (w=${w}): ${d} + ${w} = ${candidate} < ${oldLabel}. Update dist[${v}] ← ${candidate} and push to PQ.`,
              zh: `边 ${u} → ${v} (权=${w})：${d} + ${w} = ${candidate} < ${oldLabel}，松弛更新 dist[${v}] ← ${candidate} 并入堆。`,
            },
            tone: 'mutate',
          },
          variables: { u, d, 'v, w': `${v}, ${w}`, [`dist[${v}]`]: candidate, 'pq.size': pqEntries.length },
          motion: { kind: 'relax-edge', durationMs: 540 },
        })

        graph.setNodeBadge(v, `d = ${candidate}`)
        graph.setNodeTone(v, 'aux', true)
      } else {
        tracer.snapshot({
          stepLine: 4,
          callout: {
            badge: 'NO RELAX',
            message: {
              en: `Check edge ${u} → ${v} (w=${w}): ${d} + ${w} = ${candidate} ≥ ${oldLabel}, keep current dist[${v}].`,
              zh: `检查边 ${u} → ${v} (权=${w})：${d} + ${w} = ${candidate} ≥ ${oldLabel}，无需更新 dist[${v}]。`,
            },
            tone: 'compare',
          },
          variables: { u, d, 'v, w': `${v}, ${w}`, candidate, [`dist[${v}]`]: oldLabel },
          motion: { kind: 'glide', durationMs: 360 },
        })
      }
    }

    graph.setNodeTone(u, 'done', true)
    graph.setNodeBadge(u, `d = ${d}`)
    distArr.setPersistentTone(uIdx, 'done')
  }

  graph.clearTransient()
  distArr.clearTransient()
  distArr.clearPointers()
  pqView.clearTones()

  const summaryPairs = nodes
    .map((n) => `${n.label}:${Number.isFinite(dist.get(n.id)!) ? dist.get(n.id) : '∞'}`)
    .join('  ')

  tracer.snapshot({
    stepLine: 6,
    callout: {
      badge: 'DONE',
      message: {
        en: `Shortest distances from ${source} settled: ${summaryPairs}`,
        zh: `从源点 ${source} 出发的最短路全部确定：${summaryPairs}`,
      },
      tone: 'done',
    },
    variables: { settled: `${settled.size}/${nodes.length}`, relaxations: tracer.getMetric('relaxations') },
    motion: { kind: 'pulse', durationMs: 440 },
  })

  return tracer.build()
}

export const dijkstraAlgorithm: AlgorithmDefinition<DijkstraInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic-6',
      label: { en: '6-Node Relaxation & Stale PQ', zh: '6 节点松弛与过期堆演示' },
      input: {
        source: 'A',
        nodes: [
          { id: 'A', label: 'A', x: 0.12, y: 0.50 },
          { id: 'B', label: 'B', x: 0.39, y: 0.24 },
          { id: 'C', label: 'C', x: 0.39, y: 0.78 },
          { id: 'D', label: 'D', x: 0.70, y: 0.26 },
          { id: 'E', label: 'E', x: 0.70, y: 0.78 },
          { id: 'F', label: 'F', x: 0.90, y: 0.52 },
        ],
        edges: [
          { from: 'A', to: 'C', weight: 2 },
          { from: 'A', to: 'B', weight: 3 },
          { from: 'C', to: 'D', weight: 5 },
          { from: 'C', to: 'E', weight: 8 },
          { from: 'B', to: 'D', weight: 2 },
          { from: 'D', to: 'E', weight: 3 },
          { from: 'D', to: 'F', weight: 4 },
          { from: 'E', to: 'F', weight: 2 },
        ],
      },
    },
    {
      id: 'diamond-5',
      label: { en: 'Compact Diamond (5 Nodes)', zh: '紧凑菱形图（5 节点）' },
      input: {
        source: 'S',
        nodes: [
          { id: 'S', label: 'S', x: 0.14, y: 0.50 },
          { id: 'U', label: 'U', x: 0.45, y: 0.22 },
          { id: 'V', label: 'V', x: 0.45, y: 0.78 },
          { id: 'W', label: 'W', x: 0.72, y: 0.50 },
          { id: 'T', label: 'T', x: 0.90, y: 0.50 },
        ],
        edges: [
          { from: 'S', to: 'U', weight: 2 },
          { from: 'S', to: 'V', weight: 5 },
          { from: 'U', to: 'V', weight: 1 },
          { from: 'U', to: 'W', weight: 6 },
          { from: 'V', to: 'W', weight: 2 },
          { from: 'W', to: 'T', weight: 3 },
        ],
      },
    },
  ],
  validateInput(input) {
    if (!input.nodes || input.nodes.length < 2 || input.nodes.length > 10) {
      return 'Graph must have between 2 and 10 nodes.'
    }
    const ids = new Set(input.nodes.map((n) => n.id))
    if (!ids.has(input.source)) {
      return `Source node "${input.source}" does not exist in graph.`
    }
    for (const e of input.edges) {
      if (!ids.has(e.from) || !ids.has(e.to)) {
        return `Edge (${e.from} -> ${e.to}) references an unknown node.`
      }
      if (e.weight < 0) {
        return 'Dijkstra requires non-negative edge weights.'
      }
    }
    return null
  },
  run: runDijkstra,
}
