import type { AlgorithmDefinition, GraphEdgeState, GraphNodeState, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface BFSInput {
  source: string
  nodes: Array<{ id: string; label: string; x: number; y: number }>
  edges: Array<{ from: string; to: string }>
}

const META: TraceMeta = {
  id: 'bfs-shortest-path',
  title: { en: 'BFS Level-Order Shortest Path', zh: 'BFS 广度优先最短路' },
  subtitle: { en: '3-view sync: Unweighted Graph, FIFO Queue & dist[]', zh: '三视图联动：无权图、FIFO 队列与层数数组 dist[]' },
  category: 'graph',
  difficulty: 'intro',
  complexity: { time: 'O(V + E)', space: 'O(V)' },
  tags: ['bfs', 'queue', 'shortest-path', 'multi-view'],
  summary: {
    en: 'Explores an unweighted graph layer by layer with a FIFO queue so the first visit to each vertex guarantees its minimum edge count.',
    zh: '借助 FIFO 队列逐层向外扩展无权图，每个节点首次入队时的层数即为最少边数最短路。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `vector<int> dist(n, -1);
queue<int> q;
dist[src] = 0; q.push(src);
while (!q.empty()) {
  int u = q.front(); q.pop();
  for (int v : adj[u]) {
    if (dist[v] == -1) {
      dist[v] = dist[u] + 1;
      q.push(v);
    }
  }
}`,
    lineMap: {
      1: [1, 2, 3],
      2: [5],
      3: [6, 7],
      4: [8, 9],
      5: [4],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `dist = {u: -1 for u in nodes}
dist[src] = 0
q = deque([src])
while q:
    u = q.popleft()
    for v in adj[u]:
        if dist[v] == -1:
            dist[v] = dist[u] + 1
            q.append(v)`,
    lineMap: {
      1: [1, 2, 3],
      2: [5],
      3: [6, 7],
      4: [8, 9],
      5: [4],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `const dist = new Map(nodes.map(u => [u, -1]))
dist.set(src, 0)
const q: string[] = [src]
while (q.length > 0) {
  const u = q.shift()!
  for (const v of adj.get(u)!) {
    if (dist.get(v) === -1) {
      dist.set(v, dist.get(u)! + 1)
      q.push(v)
    }
  }
}`,
    lineMap: {
      1: [1, 2, 3],
      2: [5],
      3: [6, 7],
      4: [8, 9],
      5: [4],
    },
  },
]

export function runBFS(input: BFSInput): TraceDocument {
  const { source, nodes, edges } = input
  const nodeIndex = new Map(nodes.map((n, i) => [n.id, i]))
  const adj = new Map<string, Array<{ to: string; edgeUid: string }>>()
  nodes.forEach((n) => adj.set(n.id, []))

  const graphNodes: GraphNodeState[] = nodes.map((n) => ({
    uid: n.id,
    label: n.label,
    x: n.x,
    y: n.y,
    badge: n.id === source ? 'L = 0' : 'unvisited',
    tone: n.id === source ? 'active' : 'default',
  }))

  const graphEdges: GraphEdgeState[] = edges.map((e, idx) => {
    const uid = `be-${e.from}-${e.to}-${idx}`
    adj.get(e.from)?.push({ to: e.to, edgeUid: uid })
    adj.get(e.to)?.push({ to: e.from, edgeUid: uid })
    return { uid, from: e.from, to: e.to }
  })

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `|V|=${nodes.length}, |E|=${edges.length} · src=${source}`,
  })

  const graph = tracer.graph('graph', {
    title: { en: 'Unweighted Graph', zh: '无权无向图' },
    directed: false,
    weighted: false,
    layoutHint: 'preset',
    nodes: graphNodes,
    edges: graphEdges,
  })

  const distArr = tracer.array<number | string>(
    'dist',
    nodes.map((n) => (n.id === source ? 0 : '—')),
    {
      title: { en: 'Layer Distance dist[]', zh: '最短层数 dist[]' },
      mode: 'cells',
      subLabels: nodes.map((n) => n.label),
    }
  )

  const queueView = tracer.linear<string>('queue', 'queue', {
    title: { en: 'FIFO Frontier Queue', zh: 'FIFO 扩展队列' },
  })

  const dist = new Map<string, number>()
  nodes.forEach((n) => dist.set(n.id, n.id === source ? 0 : -1))
  const queue: string[] = [source]
  queueView.push(source, { subtitle: 'L=0', tone: 'active' })
  distArr.setTransientTone(nodeIndex.get(source)!, 'active')

  tracer.setMetric('visited', 1)
  tracer.setMetric('edgesChecked', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Start BFS at source ${source} (dist[${source}] = 0) and enqueue ${source}.`,
        zh: `从源点 ${source} 启动 BFS，设 dist[${source}] = 0 并入队。`,
      },
      tone: 'active',
    },
    variables: { src: source, 'q.size': 1, visited: 1 },
    motion: { kind: 'instant', durationMs: 0 },
  })

  while (queue.length > 0) {
    const u = queue.shift()!
    queueView.shift()
    const d = dist.get(u)!
    const uIdx = nodeIndex.get(u)!

    graph.clearTransient()
    distArr.clearTransient()
    queueView.clearTones()
    graph.setNodeTone(u, 'active', false)
    distArr.setPointer('u', uIdx, 'u', 'active', 'top')
    distArr.removePointer('v')
    distArr.setTransientTone(uIdx, 'active')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: 'DEQUEUE',
        message: {
          en: `Pop front vertex ${u} at layer ${d}. Expand its neighbors.`,
          zh: `队首出队节点 ${u}（第 ${d} 层），开始扫描邻接点。`,
        },
        tone: 'active',
      },
      variables: { u, layer: d, 'q.size': queue.length },
      motion: { kind: 'pulse', durationMs: 400 },
    })

    for (const { to: v, edgeUid } of adj.get(u) ?? []) {
      const vIdx = nodeIndex.get(v)!
      tracer.incrementMetric('edgesChecked', 1)
      if (dist.get(v) === -1) {
        dist.set(v, d + 1)
        queue.push(v)
        queueView.push(v, { subtitle: `L=${d + 1}`, tone: 'mutate' })
        tracer.incrementMetric('visited', 1)

        graph.setEdgeTone(edgeUid, 'done', true)
        graph.setNodeTone(v, 'mutate', false)
        graph.setNodeBadge(v, `L = ${d + 1}`)
        distArr.set(vIdx, d + 1, 'mutate')
        distArr.setPointer('v', vIdx, 'v', 'mutate', 'bottom')

        tracer.snapshot({
          stepLine: 4,
          callout: {
            badge: 'DISCOVER',
            message: {
              en: `Discover unvisited neighbor ${v} via ${u} — set dist[${v}] = ${d + 1} and enqueue.`,
              zh: `首次发现未访问邻居 ${v}，记 dist[${v}] = ${d + 1} 并加入队尾。`,
            },
            tone: 'mutate',
          },
          variables: { u, v, [`dist[${v}]`]: d + 1, 'q.size': queue.length },
          motion: { kind: 'relax-edge', durationMs: 460 },
        })
        graph.setNodeTone(v, 'aux', true)
      } else {
        graph.setEdgeTone(edgeUid, 'compare', false)
        distArr.setPointer('v', vIdx, 'v', 'muted', 'bottom')
        tracer.snapshot({
          stepLine: 3,
          callout: {
            badge: 'VISITED',
            message: {
              en: `Neighbor ${v} already has dist[${v}] = ${dist.get(v)}, skip.`,
              zh: `邻居 ${v} 已在更早层访问（dist[${v}] = ${dist.get(v)}），跳过。`,
            },
            tone: 'compare',
          },
          variables: { u, v, [`dist[${v}]`]: dist.get(v) },
          motion: { kind: 'glide', durationMs: 300 },
        })
        graph.setEdgeTone(edgeUid, undefined, false)
      }
    }

    graph.setNodeTone(u, 'done', true)
    distArr.setPersistentTone(uIdx, 'done')
  }

  graph.clearTransient()
  distArr.clearTransient()
  distArr.clearPointers()
  queueView.clearTones()

  tracer.snapshot({
    stepLine: 5,
    callout: {
      badge: 'DONE',
      message: {
        en: `BFS complete! Minimum hop distances from ${source}: ${nodes.map((n) => `${n.label}:${dist.get(n.id)}`).join('  ')}`,
        zh: `BFS 扩展完成！从 ${source} 出发的最少边数：${nodes.map((n) => `${n.label}:${dist.get(n.id)}`).join('  ')}`,
      },
      tone: 'done',
    },
    variables: { visited: `${tracer.getMetric('visited')}/${nodes.length}` },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const bfsAlgorithm: AlgorithmDefinition<BFSInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'layered-7',
      label: { en: '7-Node Layered Mesh', zh: '7 节点分层网' },
      input: {
        source: 'S',
        nodes: [
          { id: 'S', label: 'S', x: 0.10, y: 0.50 },
          { id: 'A', label: 'A', x: 0.34, y: 0.22 },
          { id: 'B', label: 'B', x: 0.34, y: 0.78 },
          { id: 'C', label: 'C', x: 0.62, y: 0.18 },
          { id: 'D', label: 'D', x: 0.62, y: 0.52 },
          { id: 'E', label: 'E', x: 0.62, y: 0.84 },
          { id: 'T', label: 'T', x: 0.90, y: 0.50 },
        ],
        edges: [
          { from: 'S', to: 'A' },
          { from: 'S', to: 'B' },
          { from: 'A', to: 'C' },
          { from: 'A', to: 'D' },
          { from: 'B', to: 'D' },
          { from: 'B', to: 'E' },
          { from: 'C', to: 'T' },
          { from: 'D', to: 'T' },
          { from: 'E', to: 'T' },
        ],
      },
    },
  ],
  validateInput(input) {
    if (!input.nodes || input.nodes.length < 2 || input.nodes.length > 10) {
      return 'Graph must have between 2 and 10 nodes.'
    }
    const ids = new Set(input.nodes.map((n) => n.id))
    if (!ids.has(input.source)) return `Unknown source node "${input.source}".`
    return null
  },
  run: runBFS,
}
