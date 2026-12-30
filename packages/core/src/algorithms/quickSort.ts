import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface QuickSortInput {
  values: number[]
}

const META: TraceMeta = {
  id: 'quick-sort',
  title: { en: 'Quick Sort (Lomuto)', zh: '快速排序（Lomuto 分区）' },
  subtitle: { en: 'Divide & conquer in-place partitioning', zh: '原地分治与基准就位' },
  category: 'sorting',
  difficulty: 'classic',
  complexity: { time: 'O(n log n) avg / O(n²) worst', space: 'O(log n)' },
  tags: ['divide-and-conquer', 'in-place', 'sorting'],
  summary: {
    en: 'Partitions subarrays around a rightmost pivot so smaller elements move left and the pivot lands in its final sorted index.',
    zh: '以区间右端为基准划分数组，使较小元素归左、基准元素一步到位并递归处理左右子区间。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `int partition(vector<int>& a, int low, int high) {
  int pivot = a[high];
  int i = low - 1;
  for (int j = low; j < high; ++j) {
    if (a[j] <= pivot) {
      swap(a[++i], a[j]);
    }
  }
  swap(a[i + 1], a[high]);
  return i + 1;
}

void quickSort(vector<int>& a, int low, int high) {
  if (low >= high) return;
  int p = partition(a, low, high);
  quickSort(a, low, p - 1);
  quickSort(a, p + 1, high);
}`,
    lineMap: {
      1: [13],
      2: [2, 3],
      3: [4, 5],
      4: [6],
      5: [9, 10],
      6: [15, 16, 17],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def partition(a: list[int], low: int, high: int) -> int:
    pivot = a[high]
    i = low - 1
    for j in range(low, high):
        if a[j] <= pivot:
            i += 1
            a[i], a[j] = a[j], a[i]
    a[i + 1], a[high] = a[high], a[i + 1]
    return i + 1

def quick_sort(a: list[int], low: int, high: int) -> None:
    if low >= high:
        return
    p = partition(a, low, high)
    quick_sort(a, low, p - 1)
    quick_sort(a, p + 1, high)`,
    lineMap: {
      1: [11],
      2: [2, 3],
      3: [4, 5],
      4: [6, 7],
      5: [8, 9],
      6: [14, 15, 16],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function partition(a: number[], low: number, high: number): number {
  const pivot = a[high]
  let i = low - 1
  for (let j = low; j < high; j++) {
    if (a[j] <= pivot) {
      i++
      ;[a[i], a[j]] = [a[j], a[i]]
    }
  }
  ;[a[i + 1], a[high]] = [a[high], a[i + 1]]
  return i + 1
}

function quickSort(a: number[], low: number, high: number): void {
  if (low >= high) return
  const p = partition(a, low, high)
  quickSort(a, low, p - 1)
  quickSort(a, p + 1, high)
}`,
    lineMap: {
      1: [14],
      2: [2, 3],
      3: [4, 5],
      4: [6, 7],
      5: [10, 11],
      6: [16, 17, 18],
    },
  },
]

export function runQuickSort(input: QuickSortInput): TraceDocument {
  const values = [...input.values]
  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `n=${values.length} · [${values.join(', ')}]`,
  })

  const a = tracer.array('main', values, {
    title: { en: 'Array · Bar Elevation', zh: '数组 · 柱状高程图' },
    mode: 'bars',
  })

  tracer.setMetric('comparisons', 0)
  tracer.setMetric('swaps', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Loaded ${values.length} elements. Ready to partition with Lomuto QuickSort.`,
        zh: `已载入 ${values.length} 个元素，准备执行 Lomuto 快速排序。`,
      },
      tone: 'active',
    },
    variables: { n: values.length },
    motion: { kind: 'instant', durationMs: 0 },
  })

  function partition(low: number, high: number): number {
    tracer.pushCall('partition', `low=${low}, high=${high}`)
    const pivot = a.get(high)
    let i = low - 1

    a.clearTransient()
    a.clearPointers()
    a.setRange('part', low, high, `partition [${low}..${high}]`, 'aux')
    a.setTransientTone(high, 'aux')
    a.setPointer('pivot', high, 'pivot', 'aux', 'top')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: 'PIVOT',
        message: {
          en: `Select rightmost a[${high}] = ${pivot} as pivot for [${low}..${high}].`,
          zh: `选取右端 a[${high}] = ${pivot} 作为区间 [${low}..${high}] 的基准。`,
        },
        tone: 'aux',
      },
      variables: { low, high, pivot, i, j: low },
      motion: { kind: 'glide', durationMs: 420 },
    })

    for (let j = low; j < high; j++) {
      a.setPointer('j', j, 'j', 'compare', 'top')
      if (i >= low) {
        a.setPointer('i', i, 'i', 'active', 'bottom')
      } else {
        a.removePointer('i')
      }

      const valJ = a.get(j)
      const cmp = a.compare(j, high, {
        stepLine: 3,
        badge: 'COMPARE',
        message: {
          en: `Compare a[${j}] = ${valJ} with pivot ${pivot} (${valJ <= pivot ? '≤ pivot' : '> pivot'}).`,
          zh: `比较 a[${j}] = ${valJ} 与基准 ${pivot}（${valJ <= pivot ? '≤ 基准' : '> 基准'}）。`,
        },
        variables: { low, high, pivot, i, j },
        durationMs: 380,
      })

      if (cmp <= 0) {
        i++
        a.setPointer('i', i, 'i', 'active', 'bottom')
        if (i !== j) {
          const valI = a.get(i)
          a.swap(i, j, {
            stepLine: 4,
            badge: 'SWAP',
            message: {
              en: `a[${j}] = ${valJ} ≤ ${pivot}: swap a[${i}] (${valI}) and a[${j}] (${valJ}).`,
              zh: `a[${j}] = ${valJ} ≤ ${pivot}：交换 a[${i}] (${valI}) 与 a[${j}] (${valJ})。`,
            },
            variables: { low, high, pivot, i, j },
            durationMs: 520,
          })
        } else {
          a.clearTransient()
          a.setTransientTone(i, 'active')
          a.setTransientTone(high, 'aux')
          tracer.snapshot({
            stepLine: 4,
            callout: {
              badge: 'ADVANCE',
              message: {
                en: `a[${j}] = ${valJ} ≤ ${pivot}: boundary i advances to ${i} (self-swap skipped).`,
                zh: `a[${j}] = ${valJ} ≤ ${pivot}：左区边界 i 前进至 ${i}（同位无需交换）。`,
              },
              tone: 'active',
            },
            variables: { low, high, pivot, i, j },
            motion: { kind: 'glide', durationMs: 320 },
          })
        }
      }
    }

    const pivotFinal = i + 1
    a.removePointer('j')
    if (pivotFinal !== high) {
      const displaced = a.get(pivotFinal)
      a.setPointer('pivot', pivotFinal, 'pivot', 'mutate', 'top')
      a.swap(pivotFinal, high, {
        stepLine: 5,
        badge: 'PLACE PIVOT',
        message: {
          en: `Place pivot ${pivot} into its final sorted slot ${pivotFinal} (swapping with ${displaced}).`,
          zh: `将基准 ${pivot} 交换到最终就位下标 ${pivotFinal}（与 ${displaced} 互换）。`,
        },
        variables: { low, high, pivot, pivotIdx: pivotFinal },
        durationMs: 540,
      })
    }

    a.clearTransient()
    a.setPersistentTone(pivotFinal, 'done')
    a.setPointer('pivot', pivotFinal, 'p', 'done', 'top')
    tracer.snapshot({
      stepLine: 5,
      callout: {
        badge: 'SETTLED',
        message: {
          en: `Pivot ${pivot} is permanently settled at index ${pivotFinal}.`,
          zh: `基准 ${pivot} 已在位置 ${pivotFinal} 永久就位。`,
        },
        tone: 'done',
      },
      variables: { low, high, pivotIdx: pivotFinal },
      motion: { kind: 'pulse', durationMs: 380 },
    })

    tracer.popCall()
    return pivotFinal
  }

  function quickSort(low: number, high: number): void {
    if (low > high) return
    if (low === high) {
      a.clearTransient()
      a.setPersistentTone(low, 'done')
      tracer.snapshot({
        stepLine: 1,
        callout: {
          badge: 'BASE CASE',
          message: {
            en: `Single element a[${low}] = ${a.get(low)} is trivially sorted.`,
            zh: `单元素区间 a[${low}] = ${a.get(low)} 天然有序。`,
          },
          tone: 'done',
        },
        variables: { low, high },
        motion: { kind: 'pulse', durationMs: 300 },
      })
      return
    }

    tracer.pushCall('quickSort', `low=${low}, high=${high}`)
    const p = partition(low, high)
    quickSort(low, p - 1)
    quickSort(p + 1, high)
    tracer.popCall()
  }

  if (values.length > 0) {
    quickSort(0, values.length - 1)
  }

  a.clearTransient()
  a.clearPointers()
  a.clearRanges()
  for (let idx = 0; idx < a.length; idx++) {
    a.setPersistentTone(idx, 'done')
  }

  tracer.snapshot({
    stepLine: 6,
    callout: {
      badge: 'DONE',
      message: {
        en: `Sorted array: [${a.values().join(', ')}] in ${tracer.getMetric('comparisons')} comparisons and ${tracer.getMetric('swaps')} swaps.`,
        zh: `排序完成：[${a.values().join(', ')}]，共执行 ${tracer.getMetric('comparisons')} 次比较、${tracer.getMetric('swaps')} 次交换。`,
      },
      tone: 'done',
    },
    variables: { sorted: `[${a.values().join(', ')}]` },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const quickSortAlgorithm: AlgorithmDefinition<QuickSortInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic',
      label: { en: 'Classic Unsorted (7)', zh: '经典无序（7 项）' },
      input: { values: [42, 18, 27, 64, 11, 51, 34] },
    },
    {
      id: 'worst-case',
      label: { en: 'Reversed · O(n²) Worst', zh: '逆序 · 最坏情况' },
      input: { values: [60, 50, 40, 30, 20, 10] },
    },
    {
      id: 'duplicates',
      label: { en: 'With Duplicates', zh: '含重复元素' },
      input: { values: [30, 15, 30, 10, 25, 15, 20] },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 24) {
      return 'Please provide between 2 and 24 numbers.'
    }
    if (input.values.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
      return 'All elements must be finite numbers.'
    }
    return null
  },
  run: runQuickSort,
}
