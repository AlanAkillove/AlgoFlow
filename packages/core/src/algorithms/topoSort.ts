import type { AlgorithmDefinition, GraphEdgeState, GraphNodeState, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface TopoSortInput {
  nodes: Array<{ id: string; label: string; x: number; y: number }>
  edges: Array<{ from: string; to: string }>
}

const META: TraceMeta = {
  id: 'topo-sort',
  title: { en: "Topological Sort (Kahn's)", zh: '拓扑排序（Kahn 入度法）' },
  subtitle: { en: '3-view sync: DAG, indeg[] & Zero-Indegree Queue', zh: '三视图联动：DAG 有向无环图、入度表 indeg[] 与零入度队列' },
  category: 'graph',
  difficulty: 'acm',
  complexity: { time: 'O(V + E)', space: 'O(V)' },
  tags: ['dag', 'topological-sort', 'queue', 'multi-view', 'acm'],
  summary: {
    en: 'Repeatedly peels vertices with in-degree 0 from a DAG, decrementing neighbors and detecting cycles if any vertex remains unprocessed.',
    zh: '不断从队列取出入度为 0 的节点剥离出图，递减后继节点入度；若所有节点均出队则得到合法拓扑序。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `vector<int> indeg(n, 0), order;
for (auto [u, v] : edges) indeg[v]++;
queue<int> q;
for (int i = 0; i < n; ++i)
  if (indeg[i] == 0) q.push(i);
while (!q.empty()) {
  int u = q.front(); q.pop();
  order.push_back(u);
  for (int v : adj[u])
    if (--indeg[v] == 0) q.push(v);
}`,
    lineMap: {
      1: [1, 2, 4, 5],
      2: [7, 8],
      3: [9, 10],
      4: [6],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `indeg = {u: 0 for u in nodes}
for u, v in edges: indeg[v] += 1
q = deque([u for u in nodes if indeg[u] == 0])
order = []
while q:
    u = q.popleft()
    order.append(u)
    for v in adj[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            q.append(v)`,
    lineMap: {
      1: [1, 2, 3],
      2: [6, 7],
      3: [8, 9, 10, 11],
      4: [5],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `const indeg = new Map(nodes.map(u => [u, 0]))
for (const [u, v] of edges) indeg.set(v, indeg.get(v)! + 1)
const q = nodes.filter(u => indeg.get(u) === 0)
const order: string[] = []
while (q.length > 0) {
  const u = q.shift()!
  order.push(u)
  for (const v of adj.get(u)!) {
    indeg.set(v, indeg.get(v)! - 1)
    if (indeg.get(v) === 0) q.push(v)
  }
}`,
    lineMap: {
      1: [1, 2, 3],
      2: [6, 7],
      3: [8, 9, 10],
      4: [5],
    },
  },
]

export function runTopoSort(input: TopoSortInput): TraceDocument {
  const { nodes, edges } = input
  const nodeIndex = new Map(nodes.map((n, i) => [n.id, i]))
  const adj = new Map<string, Array<{ to: string; edgeUid: string }>>()
  const indeg = new Map<string, number>()
  nodes.forEach((n) => {
    adj.set(n.id, [])
    indeg.set(n.id, 0)
  })

  const graphEdges: GraphEdgeState[] = edges.map((e, idx) => {
    const uid = `te-${e.from}-${e.to}-${idx}`
    adj.get(e.from)?.push({ to: e.to, edgeUid: uid })
    indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1)
    return { uid, from: e.from, to: e.to }
  })

  const graphNodes: GraphNodeState[] = nodes.map((n) => ({
    uid: n.id,
    label: n.label,
    x: n.x,
    y: n.y,
    badge: `in=${indeg.get(n.id)}`,
    tone: indeg.get(n.id) === 0 ? 'aux' : 'default',
  }))

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `DAG |V|=${nodes.length}, |E|=${edges.length}`,
  })

  const graph = tracer.graph('dag', {
    title: { en: 'Directed Acyclic Graph (DAG)', zh: '有向无环图 (DAG)' },
    directed: true,
    weighted: false,
    layoutHint: 'preset',
    nodes: graphNodes,
    edges: graphEdges,
  })

  const indegArr = tracer.array<number>(
    'indeg',
    nodes.map((n) => indeg.get(n.id)!),
    {
      title: { en: 'In-Degree Table indeg[]', zh: '入度表 indeg[]' },
      mode: 'cells',
      subLabels: nodes.map((n) => n.label),
    }
  )

  const qView = tracer.linear<string>('queue', 'queue', {
    title: { en: 'Zero-Indegree Queue', zh: '零入度队列' },
  })

  const queue: string[] = []
  const order: string[] = []
  for (const n of nodes) {
    if (indeg.get(n.id) === 0) {
      queue.push(n.id)
      qView.push(n.label, { subtitle: 'in=0', tone: 'aux' })
      indegArr.setTransientTone(nodeIndex.get(n.id)!, 'aux')
    }
  }

  tracer.setMetric('emitted', 0)
  tracer.setMetric('edgesRemoved', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Computed all in-degrees. Enqueued zero-indegree sources: [${queue.join(', ')}].`,
        zh: `计算完各节点入度，将初始入度为 0 的节点入队：[${queue.join(', ')}]。`,
      },
      tone: 'aux',
    },
    variables: { ready: `[${queue.join(', ')}]`, order: '[]' },
    motion: { kind: 'instant', durationMs: 0 },
  })

  while (queue.length > 0) {
    const u = queue.shift()!
    qView.shift()
    order.push(u)
    const uIdx = nodeIndex.get(u)!
    tracer.incrementMetric('emitted', 1)

    graph.clearTransient()
    indegArr.clearTransient()
    qView.clearTones()
    graph.setNodeTone(u, 'active', false)
    indegArr.setPointer('u', uIdx, 'u', 'active', 'top')
    indegArr.removePointer('v')
    indegArr.setTransientTone(uIdx, 'active')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: 'EMIT',
        message: {
          en: `Pop ${u} (indeg = 0) and append to topological order: [${order.join(' → ')}].`,
          zh: `弹出零入度节点 ${u}，加入拓扑序列：[${order.join(' → ')}]。`,
        },
        tone: 'active',
      },
      variables: { u, order: order.join('→'), 'q.size': queue.length },
      motion: { kind: 'pulse', durationMs: 420 },
    })

    for (const { to: v, edgeUid } of adj.get(u) ?? []) {
      const nextIn = indeg.get(v)! - 1
      indeg.set(v, nextIn)
      const vIdx = nodeIndex.get(v)!
      tracer.incrementMetric('edgesRemoved', 1)

      graph.setEdgeTone(edgeUid, 'muted', true)
      graph.setNodeBadge(v, `in=${nextIn}`)
      indegArr.set(vIdx, nextIn, nextIn === 0 ? 'mutate' : 'compare')
      indegArr.setPointer('v', vIdx, 'v', nextIn === 0 ? 'mutate' : 'compare', 'bottom')

      if (nextIn === 0) {
        queue.push(v)
        qView.push(v, { subtitle: 'in=0', tone: 'mutate' })
        graph.setNodeTone(v, 'mutate', false)
      } else {
        graph.setNodeTone(v, 'compare', false)
      }

      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: nextIn === 0 ? 'UNLOCKED' : 'DECREMENT',
          message: {
            en: nextIn === 0
              ? `Remove edge ${u} → ${v}: indeg[${v}] drops to 0 → enqueue ${v}!`
              : `Remove edge ${u} → ${v}: decrement indeg[${v}] to ${nextIn}.`,
            zh: nextIn === 0
              ? `移除边 ${u} → ${v}：indeg[${v}] 降为 0，立即入队 ${v}！`
              : `移除边 ${u} → ${v}：indeg[${v}] 减为 ${nextIn}。`,
          },
          tone: nextIn === 0 ? 'mutate' : 'compare',
        },
        variables: { u, v, [`indeg[${v}]`]: nextIn, 'q.size': queue.length },
        motion: { kind: 'glide', durationMs: 400 },
      })

      if (nextIn === 0) graph.setNodeTone(v, 'aux', true)
    }

    graph.setNodeTone(u, 'done', true)
    graph.setNodeBadge(u, `#${order.length}`)
    indegArr.setPersistentTone(uIdx, 'done')
  }

  graph.clearTransient()
  indegArr.clearTransient()
  indegArr.clearPointers()
  qView.clearTones()

  const isDag = order.length === nodes.length
  tracer.snapshot({
    stepLine: 4,
    callout: {
      badge: isDag ? 'VALID ORDER' : 'CYCLE DETECTED',
      message: {
        en: isDag
          ? `Valid topological order: ${order.join(' → ')} (${order.length}/${nodes.length} vertices).`
          : `Cycle detected! Only ${order.length}/${nodes.length} vertices could be ordered.`,
        zh: isDag
          ? `合法拓扑序：${order.join(' → ')}（全部 ${order.length} 个节点无环完成）。`
          : `检测到有向环！仅能输出 ${order.length}/${nodes.length} 个节点。`,
      },
      tone: isDag ? 'done' : 'mutate',
    },
    variables: { order: order.join('→'), isDAG: String(isDag) },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const topoSortAlgorithm: AlgorithmDefinition<TopoSortInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'course-dag',
      label: { en: 'Course Prerequisites (6)', zh: '课程先修依赖 DAG（6 节点）' },
      input: {
        nodes: [
          { id: 'A', label: 'A', x: 0.12, y: 0.28 },
          { id: 'B', label: 'B', x: 0.12, y: 0.74 },
          { id: 'C', label: 'C', x: 0.44, y: 0.24 },
          { id: 'D', label: 'D', x: 0.44, y: 0.74 },
          { id: 'E', label: 'E', x: 0.72, y: 0.48 },
          { id: 'F', label: 'F', x: 0.92, y: 0.48 },
        ],
        edges: [
          { from: 'A', to: 'C' },
          { from: 'A', to: 'D' },
          { from: 'B', to: 'D' },
          { from: 'C', to: 'E' },
          { from: 'D', to: 'E' },
          { from: 'E', to: 'F' },
        ],
      },
    },
  ],
  validateInput(input) {
    if (!input.nodes || input.nodes.length < 2 || input.nodes.length > 10) {
      return 'DAG must have between 2 and 10 nodes.'
    }
    return null
  },
  run: runTopoSort,
}
