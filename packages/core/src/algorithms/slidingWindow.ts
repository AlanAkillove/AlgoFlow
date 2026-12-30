import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface SlidingWindowInput {
  values: number[]
  limit: number
}

const META: TraceMeta = {
  id: 'sliding-window',
  title: { en: 'Sliding Window (Sum ≤ K)', zh: '滑动窗口（最长子数组和 ≤ K）' },
  subtitle: { en: 'Monotonic two-pointer expansion & contraction', zh: '双指针单调扩张与收缩维护窗口不变量' },
  category: 'linear',
  difficulty: 'intro',
  complexity: { time: 'O(n)', space: 'O(1)' },
  tags: ['two-pointers', 'sliding-window', 'subarray'],
  summary: {
    en: 'Finds the longest contiguous subarray of positive integers with sum ≤ K in linear time by advancing R and shrinking L only while sum > K.',
    zh: '在正整数数组中，右端点 R 单调右移扩窗、仅当窗口和超限时右移 L 缩窗，O(n) 求和不超过 K 的最长连续子数组。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `int longestSubarray(const vector<int>& a, int K) {
  int l = 0, sum = 0, best = 0;
  for (int r = 0; r < (int)a.size(); ++r) {
    sum += a[r];
    while (sum > K) {
      sum -= a[l++];
    }
    best = max(best, r - l + 1);
  }
  return best;
}`,
    lineMap: {
      1: [2],
      2: [3, 4],
      3: [5, 6],
      4: [8],
      5: [10],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def longest_subarray(a: list[int], K: int) -> int:
    l = total = best = 0
    for r, x in enumerate(a):
        total += x
        while total > K:
            total -= a[l]
            l += 1
        best = max(best, r - l + 1)
    return best`,
    lineMap: {
      1: [2],
      2: [3, 4],
      3: [5, 6, 7],
      4: [8],
      5: [9],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function longestSubarray(a: number[], K: number): number {
  let l = 0, sum = 0, best = 0
  for (let r = 0; r < a.length; r++) {
    sum += a[r]
    while (sum > K) sum -= a[l++]
    best = Math.max(best, r - l + 1)
  }
  return best
}`,
    lineMap: {
      1: [2],
      2: [3, 4],
      3: [5],
      4: [6],
      5: [8],
    },
  },
]

export function runSlidingWindow(input: SlidingWindowInput): TraceDocument {
  const values = [...input.values]
  const K = input.limit
  const n = values.length

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `K=${K} · [${values.join(', ')}]`,
  })

  const a = tracer.array('nums', values, {
    title: { en: `Array a[] · Budget K = ${K}`, zh: `数组 a[] · 上限 K = ${K}` },
    mode: 'cells',
  })

  let l = 0
  let sum = 0
  let best = 0
  let bestRange: [number, number] | null = null

  tracer.setMetric('expands', 0)
  tracer.setMetric('shrinks', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Find longest subarray with sum ≤ ${K}. Initialize window pointers l = 0, sum = 0.`,
        zh: `寻找区间和 ≤ ${K} 的最长连续子数组，初始化 l = 0、sum = 0。`,
      },
      tone: 'active',
    },
    variables: { K, l: 0, sum: 0, best: 0 },
    motion: { kind: 'instant', durationMs: 0 },
  })

  for (let r = 0; r < n; r++) {
    sum += values[r]
    tracer.incrementMetric('expands', 1)

    a.clearTransient()
    for (let k = l; k <= r; k++) a.setTransientTone(k, sum > K ? 'mutate' : 'active')
    a.setPointer('l', l, 'L', 'aux', 'bottom')
    a.setPointer('r', r, 'R', sum > K ? 'mutate' : 'active', 'top')
    a.setRange('win', l, r, `sum = ${sum}`, sum > K ? 'mutate' : 'active')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: sum > K ? 'OVERFLOW' : 'EXPAND',
        message: {
          en: `Add a[${r}] = ${values[r]} → window [${l}..${r}] has sum = ${sum} (${sum > K ? `> ${K}, must shrink` : `≤ ${K}`}).`,
          zh: `右扩纳入 a[${r}] = ${values[r]}，窗口 [${l}..${r}] 总和为 ${sum}（${sum > K ? `超过 ${K}，需要缩窗` : `合法 ≤ ${K}`}）。`,
        },
        tone: sum > K ? 'mutate' : 'active',
      },
      variables: { K, l, r, sum, best },
      motion: { kind: 'glide', durationMs: 400 },
    })

    while (sum > K && l <= r) {
      const dropped = values[l]
      sum -= dropped
      l++
      tracer.incrementMetric('shrinks', 1)

      a.clearTransient()
      if (l <= r) {
        for (let k = l; k <= r; k++) a.setTransientTone(k, sum > K ? 'mutate' : 'compare')
        a.setPointer('l', l, 'L', 'compare', 'bottom')
        a.setRange('win', l, r, `sum = ${sum}`, sum > K ? 'mutate' : 'compare')
      } else {
        a.removePointer('l')
        a.removeRange('win')
      }

      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'SHRINK',
          message: {
            en: `Drop a[${l - 1}] = ${dropped} from left → sum becomes ${sum}, L advances to ${l}.`,
            zh: `左侧移出 a[${l - 1}] = ${dropped}，窗口和降至 ${sum}，L 前移至 ${l}。`,
          },
          tone: 'compare',
        },
        variables: { K, l, r, sum, best },
        motion: { kind: 'glide', durationMs: 380 },
      })
    }

    const len = r - l + 1
    if (len > best) {
      best = len
      bestRange = [l, r]
      a.clearTransient()
      for (let k = l; k <= r; k++) a.setTransientTone(k, 'done')
      a.setRange('win', l, r, `best len = ${best}`, 'done')

      tracer.snapshot({
        stepLine: 4,
        callout: {
          badge: 'NEW BEST',
          message: {
            en: `Valid window [${l}..${r}] (sum = ${sum} ≤ ${K}) sets new max length = ${best}!`,
            zh: `合法窗口 [${l}..${r}]（和 = ${sum} ≤ ${K}）刷新最长记录：len = ${best}！`,
          },
          tone: 'done',
        },
        variables: { K, l, r, sum, best },
        motion: { kind: 'pulse', durationMs: 440 },
      })
    }
  }

  a.clearTransient()
  a.clearPointers()
  a.clearRanges()
  if (bestRange) {
    for (let k = bestRange[0]; k <= bestRange[1]; k++) a.setPersistentTone(k, 'done')
    a.setRange('best', bestRange[0], bestRange[1], `optimal [${bestRange[0]}..${bestRange[1]}] · len=${best}`, 'done')
  }

  tracer.snapshot({
    stepLine: 5,
    callout: {
      badge: 'DONE',
      message: {
        en: `Linear O(n) pass complete! Max valid subarray length = ${best}${bestRange ? ` at [${bestRange[0]}..${bestRange[1]}]` : ''}.`,
        zh: `O(n) 双指针扫描完成！最长合法子数组长度 = ${best}${bestRange ? `（区间 [${bestRange[0]}..${bestRange[1]}]）` : ''}。`,
      },
      tone: 'done',
    },
    variables: { best, K },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const slidingWindowAlgorithm: AlgorithmDefinition<SlidingWindowInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic',
      label: { en: 'Budget K=10 (8 items)', zh: '上限 K=10（8 项）' },
      input: { values: [3, 1, 2, 7, 4, 2, 1, 1], limit: 10 },
    },
    {
      id: 'tight',
      label: { en: 'Tight K=7 (7 items)', zh: '紧凑上限 K=7（7 项）' },
      input: { values: [4, 2, 1, 3, 2, 5, 1], limit: 7 },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 16) {
      return 'Provide between 2 and 16 positive numbers.'
    }
    if (input.values.some((v) => !Number.isFinite(v) || v <= 0)) {
      return 'Sliding window sum ≤ K requires strictly positive numbers.'
    }
    if (!Number.isFinite(input.limit) || input.limit < 1) {
      return 'Budget K must be ≥ 1.'
    }
    return null
  },
  run: runSlidingWindow,
}
