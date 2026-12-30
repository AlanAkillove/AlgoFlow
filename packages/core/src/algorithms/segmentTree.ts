import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface SegmentTreeInput {
  values: number[]
  queryL: number
  queryR: number
}

const META: TraceMeta = {
  id: 'segment-tree',
  title: { en: 'Segment Tree (Range Sum Query)', zh: '线段树（区间和查询）' },
  subtitle: { en: 'Dual-view sync: Interval Tree [l..r] ↔ Base Array', zh: '双视图联动：区间和线段树 [l..r] ↔ 原数组与调用栈' },
  category: 'tree',
  difficulty: 'acm',
  complexity: { time: 'O(log n) query', space: 'O(n)' },
  tags: ['segment-tree', 'range-query', 'divide-and-conquer', 'acm'],
  summary: {
    en: 'Decomposes any range query [ql..qr] into O(log n) completely covered tree nodes while pruning disjoint subtrees immediately.',
    zh: '将任意区间查询 [ql..qr] 拆解为 O(log n) 个完全覆盖的线段树节点，并对完全不交的子树立即剪枝返回。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `int query(int u, int l, int r, int ql, int qr) {
  if (qr < l || r < ql) return 0;      // disjoint
  if (ql <= l && r <= qr) return tr[u]; // full cover
  int mid = (l + r) >> 1;
  int leftSum  = query(u << 1,     l,       mid, ql, qr);
  int rightSum = query(u << 1 | 1, mid + 1, r,   ql, qr);
  return leftSum + rightSum;
}`,
    lineMap: {
      1: [1],
      2: [2],
      3: [3],
      4: [4, 5, 6],
      5: [7],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def query(u: int, l: int, r: int, ql: int, qr: int) -> int:
    if qr < l or r < ql:
        return 0           # disjoint
    if ql <= l and r <= qr:
        return tr[u]       # full cover
    mid = (l + r) // 2
    left_sum = query(u * 2, l, mid, ql, qr)
    right_sum = query(u * 2 + 1, mid + 1, r, ql, qr)
    return left_sum + right_sum`,
    lineMap: {
      1: [1],
      2: [2, 3],
      3: [4, 5],
      4: [6, 7, 8],
      5: [9],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function query(u: number, l: number, r: number, ql: number, qr: number): number {
  if (qr < l || r < ql) return 0       // disjoint
  if (ql <= l && r <= qr) return tr[u] // full cover
  const mid = (l + r) >> 1
  return query(u * 2, l, mid, ql, qr) +
         query(u * 2 + 1, mid + 1, r, ql, qr)
}`,
    lineMap: {
      1: [1],
      2: [2],
      3: [3],
      4: [4, 5, 6],
      5: [5, 6],
    },
  },
]

export function runSegmentTree(input: SegmentTreeInput): TraceDocument {
  const values = [...input.values]
  const n = values.length
  const ql = Math.max(0, Math.min(n - 1, input.queryL))
  const qr = Math.max(ql, Math.min(n - 1, input.queryR))

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `a=[${values.join(', ')}] · query([${ql}..${qr}])`,
  })

  const segTree = tracer.tree('segtree', 'bst', {
    title: { en: 'Segment Tree (Sum & [l..r] Range)', zh: '线段树（节点和与管辖区间 [l..r]）' },
  })

  const baseArr = tracer.array('base', values, {
    title: { en: `Base Array a[] · Query [${ql}..${qr}]`, zh: `底层数组 a[] · 查询区间 [${ql}..${qr}]` },
    mode: 'cells',
  })

  // Build segment tree nodes
  const sums = new Map<number, number>()
  const ranges = new Map<number, [number, number]>()

  function build(u: number, l: number, r: number, parentUid: string | null, slot?: 'left' | 'right'): number {
    ranges.set(u, [l, r])
    let total: number
    if (l === r) {
      total = values[l]
    } else {
      const mid = (l + r) >> 1
      total = build(u * 2, l, mid, `st-${u}`, 'left') + build(u * 2 + 1, mid + 1, r, `st-${u}`, 'right')
    }
    sums.set(u, total)
    segTree.setNode({
      uid: `st-${u}`,
      parentUid,
      slot,
      value: total,
      badge: `[${l}..${r}]`,
    })
    return total
  }

  build(1, 0, n - 1, null)
  baseArr.setRange('q', ql, qr, `query [${ql}..${qr}]`, 'active')
  for (let i = ql; i <= qr; i++) baseArr.setPersistentTone(i, 'aux')

  tracer.setMetric('visited', 0)
  tracer.setMetric('covered', 0)
  tracer.setMetric('pruned', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'BUILT',
      message: {
        en: `Segment tree built over [0..${n - 1}]. Ready to query sum on [${ql}..${qr}].`,
        zh: `已在 [0..${n - 1}] 建好线段树，准备查询区间 [${ql}..${qr}] 的元素和。`,
      },
      tone: 'active',
    },
    variables: { ql, qr, rootSum: sums.get(1) },
    motion: { kind: 'instant', durationMs: 0 },
  })

  const activeEdges: Array<{ from: string; to: string; tone: 'active' | 'done' | 'muted' }> = []
  let runningTotal = 0

  function query(u: number, l: number, r: number, parentUid: string | null): number {
    tracer.incrementMetric('visited', 1)
    tracer.pushCall('query', `[${l}..${r}]`)
    const uid = `st-${u}`

    if (qr < l || r < ql) {
      tracer.incrementMetric('pruned', 1)
      segTree.setTone(uid, 'muted')
      if (parentUid) activeEdges.push({ from: parentUid, to: uid, tone: 'muted' })
      segTree.setActiveEdges(activeEdges)
      tracer.snapshot({
        stepLine: 2,
        callout: {
          badge: 'DISJOINT',
          message: {
            en: `Node [${l}..${r}] is disjoint from [${ql}..${qr}]: prune immediately and return 0.`,
            zh: `节点 [${l}..${r}] 与查询 [${ql}..${qr}] 完全不交：立即剪枝返回 0。`,
          },
          tone: 'muted',
        },
        variables: { node: `[${l}..${r}]`, return: 0, runningTotal },
        motion: { kind: 'glide', durationMs: 340 },
      })
      tracer.popCall()
      return 0
    }

    if (ql <= l && r <= qr) {
      const val = sums.get(u)!
      runningTotal += val
      tracer.incrementMetric('covered', 1)
      segTree.setTone(uid, 'done')
      for (let i = l; i <= r; i++) baseArr.setPersistentTone(i, 'done')
      if (parentUid) activeEdges.push({ from: parentUid, to: uid, tone: 'done' })
      segTree.setActiveEdges(activeEdges)
      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'FULL COVER',
          message: {
            en: `Node [${l}..${r}] lies completely inside [${ql}..${qr}]! Take cached sum = ${val} in O(1).`,
            zh: `节点 [${l}..${r}] 被 [${ql}..${qr}] 完全覆盖！O(1) 直接取节点和 ${val}。`,
          },
          tone: 'done',
        },
        variables: { node: `[${l}..${r}]`, add: val, runningTotal },
        motion: { kind: 'pulse', durationMs: 460 },
      })
      tracer.popCall()
      return val
    }

    segTree.setTone(uid, 'active')
    if (parentUid) activeEdges.push({ from: parentUid, to: uid, tone: 'active' })
    segTree.setActiveEdges(activeEdges)
    const mid = (l + r) >> 1
    tracer.snapshot({
      stepLine: 4,
      callout: {
        badge: 'SPLIT',
        message: {
          en: `Node [${l}..${r}] partially overlaps [${ql}..${qr}]: split at mid = ${mid} into [${l}..${mid}] & [${mid + 1}..${r}].`,
          zh: `节点 [${l}..${r}] 部分重叠：在中点 mid = ${mid} 拆分为 [${l}..${mid}] 与 [${mid + 1}..${r}] 递归。`,
        },
        tone: 'active',
      },
      variables: { node: `[${l}..${r}]`, mid, runningTotal },
      motion: { kind: 'glide', durationMs: 380 },
    })

    const leftRes = query(u * 2, l, mid, uid)
    const rightRes = query(u * 2 + 1, mid + 1, r, uid)
    tracer.popCall()
    return leftRes + rightRes
  }

  const answer = query(1, 0, n - 1, null)

  tracer.snapshot({
    stepLine: 5,
    callout: {
      badge: 'ANSWER',
      message: {
        en: `Range sum query([${ql}..${qr}]) = ${answer} using only ${tracer.getMetric('covered')} covered node(s)!`,
        zh: `区间和 query([${ql}..${qr}]) = ${answer}，仅合并了 ${tracer.getMetric('covered')} 个完全覆盖节点！`,
      },
      tone: 'done',
    },
    variables: { range: `[${ql}..${qr}]`, sum: answer },
    motion: { kind: 'pulse', durationMs: 440 },
  })

  return tracer.build()
}

export const segmentTreeAlgorithm: AlgorithmDefinition<SegmentTreeInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'query-1-4',
      label: { en: 'Query [1..4] on 6 Elements', zh: '6 元素数组查询 [1..4]' },
      input: { values: [5, 8, 6, 3, 2, 7], queryL: 1, queryR: 4 },
    },
    {
      id: 'query-2-5',
      label: { en: 'Query [2..5] on 6 Elements', zh: '6 元素数组查询 [2..5]' },
      input: { values: [4, 2, 9, 5, 1, 6], queryL: 2, queryR: 5 },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 8) {
      return 'Provide between 2 and 8 elements for a clear binary segment tree.'
    }
    if (input.queryL < 0 || input.queryR >= input.values.length || input.queryL > input.queryR) {
      return `Query range [${input.queryL}..${input.queryR}] is out of bounds.`
    }
    return null
  },
  run: runSegmentTree,
}
