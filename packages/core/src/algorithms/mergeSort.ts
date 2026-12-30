import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface MergeSortInput {
  values: number[]
}

const META: TraceMeta = {
  id: 'merge-sort',
  title: { en: 'Merge Sort', zh: '归并排序' },
  subtitle: { en: 'Stable O(n log n) divide & merge with auxiliary buffer', zh: '稳定 O(n log n) 分治归并与辅助缓冲区联动' },
  category: 'sorting',
  difficulty: 'classic',
  complexity: { time: 'O(n log n)', space: 'O(n)' },
  tags: ['divide-and-conquer', 'stable', 'sorting', 'multi-view'],
  summary: {
    en: 'Splits the array recursively until singletons and merges sorted halves via an auxiliary buffer while preserving equal-element order.',
    zh: '将数组递归二分为单元素区间，再借助辅助缓冲区将两个有序半区稳定合并写回。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `void mergeSort(vector<int>& a, int l, int r) {
  if (l >= r) return;
  int mid = l + (r - l) / 2;
  mergeSort(a, l, mid);
  mergeSort(a, mid + 1, r);
  vector<int> buf;
  int i = l, j = mid + 1;
  while (i <= mid && j <= r)
    buf.push_back(a[i] <= a[j] ? a[i++] : a[j++]);
  while (i <= mid) buf.push_back(a[i++]);
  while (j <= r) buf.push_back(a[j++]);
  for (int k = 0; k < (int)buf.size(); ++k) a[l + k] = buf[k];
}`,
    lineMap: {
      1: [1, 3],
      2: [8, 9],
      3: [10, 11],
      4: [12],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def merge_sort(a: list[int], l: int, r: int) -> None:
    if l >= r:
        return
    mid = (l + r) // 2
    merge_sort(a, l, mid)
    merge_sort(a, mid + 1, r)
    buf, i, j = [], l, mid + 1
    while i <= mid and j <= r:
        if a[i] <= a[j]:
            buf.append(a[i]); i += 1
        else:
            buf.append(a[j]); j += 1
    buf.extend(a[i:mid + 1]); buf.extend(a[j:r + 1])
    a[l:r + 1] = buf`,
    lineMap: {
      1: [1, 4],
      2: [8, 9, 10, 11, 12],
      3: [13],
      4: [14],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function mergeSort(a: number[], l: number, r: number): void {
  if (l >= r) return
  const mid = (l + r) >> 1
  mergeSort(a, l, mid)
  mergeSort(a, mid + 1, r)
  const buf: number[] = []
  let i = l, j = mid + 1
  while (i <= mid && j <= r) buf.push(a[i] <= a[j] ? a[i++] : a[j++])
  while (i <= mid) buf.push(a[i++])
  while (j <= r) buf.push(a[j++])
  for (let k = 0; k < buf.length; k++) a[l + k] = buf[k]
}`,
    lineMap: {
      1: [1, 3],
      2: [8],
      3: [9, 10],
      4: [11],
    },
  },
]

export function runMergeSort(input: MergeSortInput): TraceDocument {
  const values = [...input.values]
  const n = values.length
  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `n=${n} · [${values.join(', ')}]`,
  })

  const a = tracer.array('main', values, {
    title: { en: 'Main Array a[]', zh: '主数组 a[]' },
    mode: 'bars',
  })

  const bufView = tracer.array<number | string>(
    'buffer',
    new Array(n).fill('·'),
    {
      title: { en: 'Auxiliary Merge Buffer', zh: '归并辅助缓冲区 buf[]' },
      mode: 'cells',
    }
  )

  tracer.setMetric('comparisons', 0)
  tracer.setMetric('writes', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Prepare top-down Merge Sort on ${n} elements.`,
        zh: `准备对 ${n} 个元素执行自顶向下归并排序。`,
      },
      tone: 'active',
    },
    variables: { n },
    motion: { kind: 'instant', durationMs: 0 },
  })

  function sort(l: number, r: number): void {
    if (l >= r) return
    const mid = Math.floor((l + r) / 2)
    tracer.pushCall('mergeSort', `l=${l}, r=${r}`)
    sort(l, mid)
    sort(mid + 1, r)

    // Reset buffer display for [l..r]
    bufView.clearTransient()
    for (let k = 0; k < n; k++) {
      bufView.set(k, '·', 'muted')
      bufView.setPersistentTone(k, 'muted')
    }

    a.clearTransient()
    a.setRange('merge', l, r, `merge [${l}..${mid}] + [${mid + 1}..${r}]`, 'aux')

    let i = l
    let j = mid + 1
    let writeIdx = l
    const merged: number[] = []

    while (i <= mid && j <= r) {
      a.setPointer('i', i, 'i', 'compare', 'top')
      a.setPointer('j', j, 'j', 'compare', 'top')
      const cmp = a.compare(i, j, {
        stepLine: 2,
        badge: 'COMPARE',
        message: {
          en: `Compare left a[${i}]=${a.get(i)} vs right a[${j}]=${a.get(j)}.`,
          zh: `比较左半 a[${i}]=${a.get(i)} 与右半 a[${j}]=${a.get(j)}。`,
        },
        variables: { l, mid, r, i, j },
        durationMs: 360,
      })
      const chosen = cmp <= 0 ? a.get(i++) : a.get(j++)
      merged.push(chosen)
      bufView.set(writeIdx, chosen, 'mutate')
      bufView.setPersistentTone(writeIdx, 'aux')
      writeIdx++
    }

    while (i <= mid) {
      const val = a.get(i++)
      merged.push(val)
      bufView.set(writeIdx, val, 'aux')
      bufView.setPersistentTone(writeIdx, 'aux')
      writeIdx++
    }

    while (j <= r) {
      const val = a.get(j++)
      merged.push(val)
      bufView.set(writeIdx, val, 'aux')
      bufView.setPersistentTone(writeIdx, 'aux')
      writeIdx++
    }

    a.clearPointers()
    tracer.snapshot({
      stepLine: 3,
      callout: {
        badge: 'BUFFERED',
        message: {
          en: `Merged [${l}..${r}] into buffer: [${merged.join(', ')}].`,
          zh: `区间 [${l}..${r}] 已归并至缓冲区：[${merged.join(', ')}]。`,
        },
        tone: 'aux',
      },
      variables: { l, r, merged: `[${merged.join(', ')}]` },
      motion: { kind: 'glide', durationMs: 380 },
    })

    const isFull = l === 0 && r === n - 1
    for (let k = 0; k < merged.length; k++) {
      a.set(l + k, merged[k], isFull ? 'done' : 'mutate')
      if (isFull) a.setPersistentTone(l + k, 'done')
      tracer.incrementMetric('writes', 1)
    }

    tracer.snapshot({
      stepLine: 4,
      callout: {
        badge: isFull ? 'DONE' : 'WRITE BACK',
        message: {
          en: `Copy sorted buffer back into a[${l}..${r}].`,
          zh: `将有序缓冲区写回主数组 a[${l}..${r}]。`,
        },
        tone: isFull ? 'done' : 'mutate',
      },
      variables: { l, r, writes: tracer.getMetric('writes') },
      motion: { kind: 'pulse', durationMs: 440 },
    })

    tracer.popCall()
  }

  sort(0, n - 1)
  a.clearTransient()
  a.clearRanges()
  a.clearPointers()
  for (let k = 0; k < n; k++) a.setPersistentTone(k, 'done')

  return tracer.build()
}

export const mergeSortAlgorithm: AlgorithmDefinition<MergeSortInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic',
      label: { en: 'Classic Unsorted (6)', zh: '经典无序（6 项）' },
      input: { values: [38, 27, 43, 10, 52, 19] },
    },
    {
      id: 'reversed',
      label: { en: 'Reversed (6)', zh: '完全逆序（6 项）' },
      input: { values: [60, 50, 40, 30, 20, 10] },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 12) {
      return 'Provide between 2 and 12 numbers.'
    }
    return null
  },
  run: runMergeSort,
}
