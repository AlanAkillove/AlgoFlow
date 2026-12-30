import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface BinaryHeapInput {
  values: number[]
  pushValue: number
}

const META: TraceMeta = {
  id: 'binary-heap',
  title: { en: 'Max-Heap Push & Sift-Up', zh: '大根堆插入与上浮' },
  subtitle: { en: 'Dual-view sync: Binary Tree ↔ Array index ⌊(i-1)/2⌋', zh: '双视图同步：完全二叉树 ↔ 数组下标 ⌊(i-1)/2⌋' },
  category: 'tree',
  difficulty: 'classic',
  complexity: { time: 'O(log n)', space: 'O(1)' },
  tags: ['heap', 'priority-queue', 'tree', 'multi-view'],
  summary: {
    en: 'Appends a new element to the end of the array and sifts it upward along parent = ⌊(i-1)/2⌋ until the max-heap property holds.',
    zh: '将新元素追加至数组末尾，并沿父节点下标 ⌊(i-1)/2⌋ 持续比较上浮，直至恢复大根堆性质。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `void heapPush(vector<int>& h, int val) {
  h.push_back(val);
  int i = (int)h.size() - 1;
  while (i > 0) {
    int p = (i - 1) / 2;
    if (h[p] >= h[i]) break;
    swap(h[p], h[i]);
    i = p;
  }
}`,
    lineMap: {
      1: [2, 3],
      2: [5, 6],
      3: [7, 8],
      4: [6],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def heap_push(h: list[int], val: int) -> None:
    h.append(val)
    i = len(h) - 1
    while i > 0:
        p = (i - 1) // 2
        if h[p] >= h[i]:
            break
        h[p], h[i] = h[i], h[p]
        i = p`,
    lineMap: {
      1: [2, 3],
      2: [5, 6],
      3: [8, 9],
      4: [6, 7],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function heapPush(h: number[], val: number): void {
  h.push(val)
  let i = h.length - 1
  while (i > 0) {
    const p = (i - 1) >> 1
    if (h[p] >= h[i]) break
    ;[h[p], h[i]] = [h[i], h[p]]
    i = p
  }
}`,
    lineMap: {
      1: [2, 3],
      2: [5, 6],
      3: [7, 8],
      4: [6],
    },
  },
]

export function runBinaryHeap(input: BinaryHeapInput): TraceDocument {
  // Build valid max-heap from input.values first, then trace pushing pushValue
  const heap = [...input.values]
  for (let start = Math.floor(heap.length / 2) - 1; start >= 0; start--) {
    let idx = start
    let sifting = true
    while (sifting) {
      let largest = idx
      const l = 2 * idx + 1
      const r = 2 * idx + 2
      if (l < heap.length && heap[l] > heap[largest]) largest = l
      if (r < heap.length && heap[r] > heap[largest]) largest = r
      if (largest === idx) {
        sifting = false
      } else {
        ;[heap[idx], heap[largest]] = [heap[largest], heap[idx]]
        idx = largest
      }
    }
  }
  heap.push(input.pushValue)

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `heap=[${heap.slice(0, -1).join(', ')}] · push(${input.pushValue})`,
  })

  const tree = tracer.tree('heap-tree', 'heap', {
    title: { en: 'Complete Binary Tree View', zh: '完全二叉树视图' },
  })

  const arr = tracer.array('heap-array', heap, {
    title: { en: 'Underlying Array h[] (parent = ⌊(i-1)/2⌋)', zh: '底层数组 h[]（父节点 = ⌊(i-1)/2⌋）' },
    mode: 'cells',
  })

  const syncTree = (highlightA?: number, highlightB?: number, toneA: 'active' | 'compare' | 'mutate' | 'done' = 'active', toneB: 'compare' | 'mutate' = 'compare') => {
    for (let idx = 0; idx < arr.length; idx++) {
      const parentIdx = idx === 0 ? null : Math.floor((idx - 1) / 2)
      tree.setNode({
        uid: `h-${idx}`,
        parentUid: parentIdx === null ? null : `h-${parentIdx}`,
        slot: idx === 0 ? undefined : idx % 2 === 1 ? 'left' : 'right',
        value: arr.get(idx),
        badge: `[${idx}]`,
        tone: idx === highlightA ? toneA : idx === highlightB ? toneB : undefined,
      })
    }
    if (highlightA !== undefined && highlightB !== undefined) {
      tree.setActiveEdges([
        { from: `h-${Math.min(highlightA, highlightB)}`, to: `h-${Math.max(highlightA, highlightB)}`, tone: toneA },
      ])
    } else {
      tree.setActiveEdges([])
    }
  }

  let i = arr.length - 1
  syncTree(i, undefined, 'mutate')
  arr.setTransientTone(i, 'mutate')
  arr.setPointer('i', i, 'i', 'mutate', 'top')
  tracer.setMetric('comparisons', 0)
  tracer.setMetric('swaps', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'APPEND',
      message: {
        en: `Append ${input.pushValue} at leaf index i = ${i}. Begin sift-up.`,
        zh: `将新元素 ${input.pushValue} 追加到叶子下标 i = ${i}，开始上浮调整。`,
      },
      tone: 'mutate',
    },
    variables: { val: input.pushValue, i, size: arr.length },
    motion: { kind: 'instant', durationMs: 0 },
  })

  while (i > 0) {
    const p = Math.floor((i - 1) / 2)
    const valI = arr.get(i)
    const valP = arr.get(p)

    arr.clearTransient()
    arr.setPointer('i', i, 'i', 'active', 'top')
    arr.setPointer('p', p, 'parent', 'compare', 'top')
    syncTree(i, p, 'compare', 'compare')

    const cmp = arr.compare(p, i, {
      stepLine: 2,
      badge: 'COMPARE',
      message: {
        en: `Compare parent h[${p}] = ${valP} with child h[${i}] = ${valI} (${valP < valI ? 'violates max-heap → swap' : 'heap property satisfied'}).`,
        zh: `比较父节点 h[${p}] = ${valP} 与子节点 h[${i}] = ${valI}（${valP < valI ? '违反大根堆性质，需要交换' : '满足大根堆性质，停止'}）。`,
      },
      variables: { i, p, 'h[i]': valI, 'h[p]': valP },
      durationMs: 400,
    })

    if (cmp >= 0) {
      break
    }

    arr.swap(p, i, {
      stepLine: 3,
      badge: 'SIFT UP',
      message: {
        en: `Swap h[${p}] (${valP}) and h[${i}] (${valI}); advance i ← ${p}.`,
        zh: `交换 h[${p}] (${valP}) 与 h[${i}] (${valI})，指针上移至 i ← ${p}。`,
      },
      variables: { i: p, swapped: `${valP} ↔ ${valI}` },
      durationMs: 480,
    })

    i = p
    syncTree(i, undefined, 'mutate')
    arr.setPointer('i', i, 'i', 'mutate', 'top')
    arr.removePointer('p')
  }

  arr.clearTransient()
  arr.clearPointers()
  arr.setPersistentTone(i, 'done')
  syncTree(i, undefined, 'done')

  tracer.snapshot({
    stepLine: 4,
    callout: {
      badge: 'HEAP RESTORED',
      message: {
        en: `Max-heap invariant restored! ${input.pushValue} settled at index ${i}.`,
        zh: `大根堆性质已恢复！元素 ${input.pushValue} 最终落位于下标 ${i}。`,
      },
      tone: 'done',
    },
    variables: { settledIdx: i, maxRoot: arr.get(0) },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const binaryHeapAlgorithm: AlgorithmDefinition<BinaryHeapInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'promote-root',
      label: { en: 'Push 95 (Promote to Root)', zh: '插入 95（一路上浮至堆顶）' },
      input: { values: [82, 64, 71, 30, 45, 50], pushValue: 95 },
    },
    {
      id: 'mid-stop',
      label: { en: 'Push 68 (Mid-Level Settle)', zh: '插入 68（中层落位）' },
      input: { values: [82, 64, 71, 30, 45, 50], pushValue: 68 },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 14) {
      return 'Provide between 2 and 14 heap elements.'
    }
    if (typeof input.pushValue !== 'number' || !Number.isFinite(input.pushValue)) {
      return 'Push value must be a finite number.'
    }
    return null
  },
  run: runBinaryHeap,
}
