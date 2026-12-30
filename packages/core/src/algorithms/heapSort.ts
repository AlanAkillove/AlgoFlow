import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface HeapSortInput {
  values: number[]
}

const META: TraceMeta = {
  id: 'heap-sort',
  title: { en: 'Heap Sort (In-Place)', zh: '堆排序（原地大根堆）' },
  subtitle: { en: 'Dual-view sync: Bar Elevation ↔ Active Heap Tree', zh: '双视图联动：柱状数组 ↔ 实时收缩大根堆树' },
  category: 'sorting',
  difficulty: 'classic',
  complexity: { time: 'O(n log n) worst', space: 'O(1)' },
  tags: ['sorting', 'heap', 'in-place', 'multi-view'],
  summary: {
    en: 'Builds a max-heap in O(n), then repeatedly swaps the maximum root to the sorted suffix and sifts down the shrinking heap.',
    zh: '先 O(n) 自底向上建大根堆，随后反复将堆顶最大值换到末尾已排序区，并对剩余堆执行下沉维护。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `void siftDown(vector<int>& a, int n, int i) {
  while (2 * i + 1 < n) {
    int best = 2 * i + 1;
    if (best + 1 < n && a[best + 1] > a[best]) best++;
    if (a[i] >= a[best]) break;
    swap(a[i], a[best]);
    i = best;
  }
}
void heapSort(vector<int>& a) {
  int n = a.size();
  for (int i = n / 2 - 1; i >= 0; --i) siftDown(a, n, i);
  for (int end = n - 1; end > 0; --end) {
    swap(a[0], a[end]);
    siftDown(a, end, 0);
  }
}`,
    lineMap: {
      1: [12],
      2: [3, 4, 5],
      3: [6, 7],
      4: [14],
      5: [16],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def sift_down(a: list[int], n: int, i: int) -> None:
    while 2 * i + 1 < n:
        best = 2 * i + 1
        if best + 1 < n and a[best + 1] > a[best]:
            best += 1
        if a[i] >= a[best]: break
        a[i], a[best] = a[best], a[i]
        i = best

def heap_sort(a: list[int]) -> None:
    n = len(a)
    for i in range(n // 2 - 1, -1, -1): sift_down(a, n, i)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(a, end, 0)`,
    lineMap: {
      1: [12],
      2: [3, 4, 5, 6],
      3: [7, 8],
      4: [14],
      5: [15],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function siftDown(a: number[], n: number, i: number): void {
  while (2 * i + 1 < n) {
    let best = 2 * i + 1
    if (best + 1 < n && a[best + 1] > a[best]) best++
    if (a[i] >= a[best]) break
    ;[a[i], a[best]] = [a[best], a[i]]
    i = best
  }
}
function heapSort(a: number[]): void {
  const n = a.length
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(a, n, i)
  for (let end = n - 1; end > 0; end--) {
    ;[a[0], a[end]] = [a[end], a[0]]
    siftDown(a, end, 0)
  }
}`,
    lineMap: {
      1: [12],
      2: [3, 4, 5],
      3: [6, 7],
      4: [14],
      5: [16],
    },
  },
]

export function runHeapSort(input: HeapSortInput): TraceDocument {
  const values = [...input.values]
  const n = values.length
  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `n=${n} · [${values.join(', ')}]`,
  })

  const arr = tracer.array('main', values, {
    title: { en: 'Array · Bar Elevation', zh: '数组 · 柱状高程图' },
    mode: 'bars',
  })

  const tree = tracer.tree('heap-tree', 'heap', {
    title: { en: 'Active Max-Heap Tree [0..heapSize-1]', zh: '当前活跃大根堆 [0..heapSize-1]' },
  })

  const syncTree = (heapSize: number, hlA?: number, hlB?: number, tone: 'compare' | 'mutate' | 'active' = 'active') => {
    for (let idx = 0; idx < n; idx++) {
      const parentIdx = idx === 0 ? null : Math.floor((idx - 1) / 2)
      tree.setNode({
        uid: `hs-${idx}`,
        parentUid: parentIdx === null ? null : `hs-${parentIdx}`,
        slot: idx === 0 ? undefined : idx % 2 === 1 ? 'left' : 'right',
        value: arr.get(idx),
        badge: `[${idx}]`,
        tone: idx >= heapSize ? 'done' : idx === hlA || idx === hlB ? tone : undefined,
      })
    }
    if (hlA !== undefined && hlB !== undefined && hlA < heapSize && hlB < heapSize) {
      tree.setActiveEdges([{ from: `hs-${Math.min(hlA, hlB)}`, to: `hs-${Math.max(hlA, hlB)}`, tone }])
    } else {
      tree.setActiveEdges([])
    }
  }

  syncTree(n)
  tracer.setMetric('comparisons', 0)
  tracer.setMetric('swaps', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'BUILD HEAP',
      message: {
        en: `Phase 1: Bottom-up Floyd heapify starting from last internal node ⌊n/2⌋-1 = ${Math.floor(n / 2) - 1}.`,
        zh: `阶段一：自底向上 Floyd 建堆，从最后一个非叶节点 ⌊n/2⌋-1 = ${Math.floor(n / 2) - 1} 开始下沉。`,
      },
      tone: 'active',
    },
    variables: { n, heapSize: n },
    motion: { kind: 'instant', durationMs: 0 },
  })

  function siftDown(heapSize: number, startIdx: number): void {
    let i = startIdx
    while (2 * i + 1 < heapSize) {
      let best = 2 * i + 1
      if (best + 1 < heapSize) {
        tracer.incrementMetric('comparisons', 1)
        if (arr.get(best + 1) > arr.get(best)) best = best + 1
      }
      arr.setRange('heap', 0, heapSize - 1, `heap [0..${heapSize - 1}]`, 'aux')
      syncTree(heapSize, i, best, 'compare')
      const cmp = arr.compare(i, best, {
        stepLine: 2,
        badge: 'SIFT CHECK',
        message: {
          en: `Check parent a[${i}]=${arr.get(i)} vs larger child a[${best}]=${arr.get(best)}.`,
          zh: `比较父节点 a[${i}]=${arr.get(i)} 与较大子节点 a[${best}]=${arr.get(best)}。`,
        },
        variables: { heapSize, i, best },
        durationMs: 360,
      })
      if (cmp >= 0) break

      syncTree(heapSize, i, best, 'mutate')
      arr.swap(i, best, {
        stepLine: 3,
        badge: 'SIFT SWAP',
        message: {
          en: `Swap a[${i}] and a[${best}] to restore max-heap property.`,
          zh: `交换 a[${i}] 与 a[${best}]，继续向下调整大根堆。`,
        },
        variables: { heapSize, i: best },
        durationMs: 460,
      })
      i = best
      syncTree(heapSize)
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    siftDown(n, i)
  }

  for (let end = n - 1; end > 0; end--) {
    const maxVal = arr.get(0)
    syncTree(end + 1, 0, end, 'mutate')
    arr.swap(0, end, {
      stepLine: 4,
      badge: 'EXTRACT MAX',
      message: {
        en: `Swap heap root max = ${maxVal} to its final sorted index ${end}.`,
        zh: `将堆顶最大值 ${maxVal} 交换至末尾最终有序位置 ${end}。`,
      },
      variables: { maxVal, settledIdx: end, heapSize: end },
      durationMs: 500,
    })
    arr.clearTransient()
    arr.setPersistentTone(end, 'done')
    syncTree(end)
    siftDown(end, 0)
  }

  arr.clearTransient()
  arr.clearRanges()
  arr.setPersistentTone(0, 'done')
  syncTree(0)

  tracer.snapshot({
    stepLine: 5,
    callout: {
      badge: 'DONE',
      message: {
        en: `Heap Sort finished in-place: [${arr.values().join(', ')}].`,
        zh: `原地堆排序完成：[${arr.values().join(', ')}]。`,
      },
      tone: 'done',
    },
    variables: { sorted: `[${arr.values().join(', ')}]` },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const heapSortAlgorithm: AlgorithmDefinition<HeapSortInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic',
      label: { en: 'Classic Unsorted (7)', zh: '经典无序（7 项）' },
      input: { values: [19, 48, 12, 65, 31, 54, 27] },
    },
    {
      id: 'ascending',
      label: { en: 'Ascending Build Test (6)', zh: '升序建堆测试（6 项）' },
      input: { values: [10, 20, 30, 40, 50, 60] },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 12) {
      return 'Provide between 2 and 12 numbers for synchronized tree + array view.'
    }
    return null
  },
  run: runHeapSort,
}
