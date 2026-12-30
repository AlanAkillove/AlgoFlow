import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface BinarySearchInput {
  values: number[]
  target: number
}

const META: TraceMeta = {
  id: 'binary-search',
  title: { en: 'Binary Search', zh: '二分查找' },
  subtitle: { en: 'Halving search space with l / mid / r invariants', zh: 'l / mid / r 指针夹逼与区间排除不变量' },
  category: 'linear',
  difficulty: 'intro',
  complexity: { time: 'O(log n)', space: 'O(1)' },
  tags: ['binary-search', 'two-pointers', 'invariant'],
  summary: {
    en: 'Maintains the invariant that target can only reside in [l..r], eliminating half of the remaining sorted elements on every comparison.',
    zh: '始终维护「目标值若存在必在闭区间 [l..r] 内」的不变量，每次比较直接排掉一半有序元素。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `int binarySearch(const vector<int>& a, int target) {
  int l = 0, r = (int)a.size() - 1;
  while (l <= r) {
    int mid = l + (r - l) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}`,
    lineMap: {
      1: [2],
      2: [4],
      3: [5],
      4: [6],
      5: [7],
      6: [9],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def binary_search(a: list[int], target: int) -> int:
    l, r = 0, len(a) - 1
    while l <= r:
        mid = l + (r - l) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            l = mid + 1
        else:
            r = mid - 1
    return -1`,
    lineMap: {
      1: [2],
      2: [4],
      3: [5, 6],
      4: [7, 8],
      5: [9, 10],
      6: [11],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function binarySearch(a: number[], target: number): number {
  let l = 0, r = a.length - 1
  while (l <= r) {
    const mid = l + ((r - l) >> 1)
    if (a[mid] === target) return mid
    if (a[mid] < target) l = mid + 1
    else r = mid - 1
  }
  return -1
}`,
    lineMap: {
      1: [2],
      2: [4],
      3: [5],
      4: [6],
      5: [7],
      6: [9],
    },
  },
]

export function runBinarySearch(input: BinarySearchInput): TraceDocument {
  const values = [...input.values].sort((a, b) => a - b)
  const target = input.target
  const n = values.length

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `target=${target} · [${values.join(', ')}]`,
  })

  const a = tracer.array('sorted', values, {
    title: { en: 'Sorted Array a[]', zh: '有序数组 a[]' },
    mode: 'cells',
  })

  tracer.setMetric('comparisons', 0)

  let l = 0
  let r = n - 1
  a.setRange('search', l, r, `search [${l}..${r}]`, 'aux')
  a.setPointer('l', l, 'l', 'aux', 'bottom')
  a.setPointer('r', r, 'r', 'aux', 'bottom')

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Search for target = ${target} in sorted range [0..${n - 1}].`,
        zh: `在有序区间 [0..${n - 1}] 中查找目标值 target = ${target}。`,
      },
      tone: 'active',
    },
    variables: { target, l, r },
    motion: { kind: 'instant', durationMs: 0 },
  })

  while (l <= r) {
    const mid = l + Math.floor((r - l) / 2)
    const val = a.get(mid)
    tracer.incrementMetric('comparisons', 1)

    a.clearTransient()
    a.setRange('search', l, r, `search [${l}..${r}]`, 'aux')
    a.setPointer('l', l, 'l', 'aux', 'bottom')
    a.setPointer('r', r, 'r', 'aux', 'bottom')
    a.setPointer('mid', mid, 'mid', 'compare', 'top')
    a.setTransientTone(mid, 'compare')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: 'PROBE',
        message: {
          en: `Midpoint mid = ${mid}, inspect a[${mid}] = ${val} vs target ${target}.`,
          zh: `取中点 mid = ${mid}，检查 a[${mid}] = ${val} 与目标 ${target}。`,
        },
        tone: 'compare',
      },
      variables: { target, l, mid, r, 'a[mid]': val },
      motion: { kind: 'glide', durationMs: 420 },
    })

    if (val === target) {
      a.clearTransient()
      a.setPersistentTone(mid, 'done')
      a.setPointer('mid', mid, 'FOUND', 'done', 'top')
      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'FOUND',
          message: {
            en: `Match! a[${mid}] == ${target} found in ${tracer.getMetric('comparisons')} comparisons.`,
            zh: `命中目标！a[${mid}] == ${target}，仅用 ${tracer.getMetric('comparisons')} 次比较。`,
          },
          tone: 'done',
        },
        variables: { target, foundIndex: mid },
        motion: { kind: 'pulse', durationMs: 450 },
      })
      return tracer.build()
    }

    if (val < target) {
      for (let k = l; k <= mid; k++) a.setPersistentTone(k, 'muted')
      l = mid + 1
      if (l <= r) {
        a.setRange('search', l, r, `search [${l}..${r}]`, 'aux')
        a.setPointer('l', l, 'l', 'active', 'bottom')
      } else {
        a.clearRanges()
        a.clearPointers()
      }
      tracer.snapshot({
        stepLine: 4,
        callout: {
          badge: 'DISCARD LEFT',
          message: {
            en: `${val} < ${target}: eliminate left half [..${mid}], move l ← ${l}.`,
            zh: `${val} < ${target}：排除左半区间 [..${mid}]，更新 l ← ${l}。`,
          },
          tone: 'active',
        },
        variables: { target, l, r },
        motion: { kind: 'glide', durationMs: 400 },
      })
    } else {
      for (let k = mid; k <= r; k++) a.setPersistentTone(k, 'muted')
      r = mid - 1
      if (l <= r) {
        a.setRange('search', l, r, `search [${l}..${r}]`, 'aux')
        a.setPointer('r', r, 'r', 'active', 'bottom')
      } else {
        a.clearRanges()
        a.clearPointers()
      }
      tracer.snapshot({
        stepLine: 5,
        callout: {
          badge: 'DISCARD RIGHT',
          message: {
            en: `${val} > ${target}: eliminate right half [${mid}..], move r ← ${r}.`,
            zh: `${val} > ${target}：排除右半区间 [${mid}..]，更新 r ← ${r}。`,
          },
          tone: 'active',
        },
        variables: { target, l, r },
        motion: { kind: 'glide', durationMs: 400 },
      })
    }
  }

  a.clearTransient()
  a.clearPointers()
  a.clearRanges()
  tracer.snapshot({
    stepLine: 6,
    callout: {
      badge: 'NOT FOUND',
      message: {
        en: `Search interval empty (l = ${l} > r = ${r}). Target ${target} is not in the array.`,
        zh: `搜索区间为空（l = ${l} > r = ${r}），数组中不存在目标值 ${target}。`,
      },
      tone: 'mutate',
    },
    variables: { target, result: -1 },
    motion: { kind: 'pulse', durationMs: 380 },
  })

  return tracer.build()
}

export const binarySearchAlgorithm: AlgorithmDefinition<BinarySearchInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'found',
      label: { en: 'Target Found (29)', zh: '命中目标（29）' },
      input: { values: [3, 8, 12, 17, 23, 29, 35, 42, 51, 64], target: 29 },
    },
    {
      id: 'not-found',
      label: { en: 'Target Absent (31)', zh: '目标不存在（31）' },
      input: { values: [3, 8, 12, 17, 23, 29, 35, 42, 51, 64], target: 31 },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 16) {
      return 'Provide between 2 and 16 sorted numbers.'
    }
    if (typeof input.target !== 'number' || !Number.isFinite(input.target)) {
      return 'Target must be a finite number.'
    }
    return null
  },
  run: runBinarySearch,
}
