import type { AlgorithmDefinition, MatrixTransitionArrow, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface KnapsackItem {
  name: string
  weight: number
  value: number
}

export interface Knapsack01Input {
  capacity: number
  items: KnapsackItem[]
}

const META: TraceMeta = {
  id: 'knapsack-01',
  title: { en: '0/1 Knapsack (2D DP)', zh: '0/1 背包问题（二维动态规划）' },
  subtitle: { en: '2D DP table with Bellman transition arrows & traceback', zh: '二维 DP 表、贝尔曼转移箭头与最优解回溯' },
  category: 'dp',
  difficulty: 'acm',
  complexity: { time: 'O(n · W)', space: 'O(n · W)' },
  tags: ['dynamic-programming', 'matrix', 'knapsack', 'acm'],
  summary: {
    en: 'Computes optimal value dp[i][w] over the first i items and capacity w, explicitly visualizing skip vs. take subproblem arrows.',
    zh: '按物品数 i 与容量 w 递推填充 dp[i][w]，以箭头直连「不选」与「选第 i 件」两个子问题，并在末尾回溯最优装包方案。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));
for (int i = 1; i <= n; ++i) {
  for (int w = 0; w <= W; ++w) {
    dp[i][w] = dp[i - 1][w]; // skip item i
    if (w >= wt[i]) {
      int take = dp[i - 1][w - wt[i]] + val[i];
      dp[i][w] = max(dp[i][w], take);
    }
  }
}
return dp[n][W];`,
    lineMap: {
      1: [1],
      2: [4],
      3: [5, 6, 7],
      4: [11],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `dp = [[0] * (W + 1) for _ in range(n + 1)]
for i in range(1, n + 1):
    for w in range(W + 1):
        dp[i][w] = dp[i - 1][w]  # skip item i
        if w >= wt[i - 1]:
            take = dp[i - 1][w - wt[i - 1]] + val[i - 1]
            dp[i][w] = max(dp[i][w], take)
return dp[n][W]`,
    lineMap: {
      1: [1],
      2: [4],
      3: [5, 6, 7],
      4: [8],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `const dp = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0))
for (let i = 1; i <= n; i++) {
  for (let w = 0; w <= W; w++) {
    dp[i][w] = dp[i - 1][w] // skip item i
    if (w >= wt[i - 1]) {
      const take = dp[i - 1][w - wt[i - 1]] + val[i - 1]
      dp[i][w] = Math.max(dp[i][w], take)
    }
  }
}
return dp[n][W]`,
    lineMap: {
      1: [1],
      2: [4],
      3: [5, 6, 7],
      4: [11],
    },
  },
]

export function runKnapsack01(input: Knapsack01Input): TraceDocument {
  const { capacity: W, items } = input
  const n = items.length

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `W=${W}, n=${n} · ${items.map((it) => `${it.name}(w=${it.weight},v=${it.value})`).join(' ')}`,
  })

  const rowHeaders = [
    'i=0 (∅)',
    ...items.map((it, idx) => `i=${idx + 1} ${it.name}(${it.weight},${it.value})`),
  ]
  const colHeaders = Array.from({ length: W + 1 }, (_, w) => `w=${w}`)

  const dp = tracer.matrix('dp', {
    title: { en: 'DP Table dp[i][w]', zh: '状态表 dp[i][w]' },
    rows: n + 1,
    cols: W + 1,
    initialValue: 0,
    rowHeaders,
    colHeaders,
  })

  for (let w = 0; w <= W; w++) {
    dp.setTone(0, w, 'muted', true)
  }

  tracer.setMetric('states', 0)
  tracer.setMetric('takes', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Base row i = 0 initialized to 0 for capacities w ∈ [0..${W}].`,
        zh: `初始化边界行 i = 0（0 件物品），所有容量 w ∈ [0..${W}] 的价值均为 0。`,
      },
      tone: 'active',
    },
    variables: { n, W },
    motion: { kind: 'instant', durationMs: 0 },
  })

  for (let i = 1; i <= n; i++) {
    const item = items[i - 1]
    for (let w = 0; w <= W; w++) {
      dp.clearTransient()
      tracer.incrementMetric('states', 1)

      const skipVal = Number(dp.get(i - 1, w))
      if (w < item.weight) {
        dp.set(i, w, skipVal, 'active')
        dp.setTone(i - 1, w, 'compare', false)
        dp.setTransitions([
          { from: [i - 1, w], to: [i, w], label: 'skip', tone: 'active' },
        ])

        tracer.snapshot({
          stepLine: 2,
          callout: {
            badge: 'SKIP',
            message: {
              en: `dp[${i}][${w}]: capacity ${w} < weight ${item.weight} (${item.name}), inherit dp[${i - 1}][${w}] = ${skipVal}.`,
              zh: `dp[${i}][${w}]：容量 ${w} < 物品 ${item.name} 重量 ${item.weight}，只能继承 dp[${i - 1}][${w}] = ${skipVal}。`,
            },
            tone: 'active',
          },
          variables: { i, w, item: `${item.name}(w=${item.weight},v=${item.value})`, skip: skipVal },
          motion: { kind: 'glide', durationMs: 320 },
        })
      } else {
        const prevRem = Number(dp.get(i - 1, w - item.weight))
        const takeVal = prevRem + item.value
        const choseTake = takeVal > skipVal
        const best = Math.max(skipVal, takeVal)
        if (choseTake) tracer.incrementMetric('takes', 1)

        dp.set(i, w, best, choseTake ? 'mutate' : 'active')
        dp.setTone(i - 1, w, 'active', false)
        dp.setTone(i - 1, w - item.weight, 'compare', false)

        const arrows: MatrixTransitionArrow[] = [
          {
            from: [i - 1, w],
            to: [i, w],
            label: `${skipVal}`,
            tone: choseTake ? 'active' : 'mutate',
          },
          {
            from: [i - 1, w - item.weight],
            to: [i, w],
            label: `${prevRem}+${item.value}`,
            tone: choseTake ? 'mutate' : 'compare',
          },
        ]
        dp.setTransitions(arrows)

        tracer.snapshot({
          stepLine: 3,
          callout: {
            badge: choseTake ? 'TAKE' : 'SKIP',
            message: {
              en: `dp[${i}][${w}] = max(skip=${skipVal}, take=${prevRem}+${item.value}=${takeVal}) = ${best}.`,
              zh: `dp[${i}][${w}] = max(不选=${skipVal}, 选${item.name}=${prevRem}+${item.value}=${takeVal}) = ${best}。`,
            },
            tone: choseTake ? 'mutate' : 'active',
          },
          variables: {
            i,
            w,
            skip: skipVal,
            take: takeVal,
            'dp[i][w]': best,
          },
          motion: { kind: 'pulse', durationMs: 420 },
        })
      }
    }
  }

  // Optimal solution traceback
  dp.clearTransient()
  const chosenNames: string[] = []
  const traceArrows: MatrixTransitionArrow[] = []
  let remW = W
  for (let i = n; i >= 1; i--) {
    const cur = Number(dp.get(i, remW))
    const above = Number(dp.get(i - 1, remW))
    dp.setTone(i, remW, 'done', true)
    if (cur !== above) {
      const item = items[i - 1]
      chosenNames.unshift(item.name)
      traceArrows.push({
        from: [i - 1, remW - item.weight],
        to: [i, remW],
        label: `+${item.value}`,
        tone: 'done',
      })
      remW -= item.weight
    } else {
      traceArrows.push({
        from: [i - 1, remW],
        to: [i, remW],
        tone: 'done',
      })
    }
  }
  dp.setTone(0, remW, 'done', true)
  dp.setTransitions(traceArrows)

  const optimal = Number(dp.get(n, W))
  tracer.snapshot({
    stepLine: 4,
    callout: {
      badge: 'OPTIMAL',
      message: {
        en: `Optimal value dp[${n}][${W}] = ${optimal}. Chosen items: ${chosenNames.length > 0 ? chosenNames.join(', ') : 'none'}.`,
        zh: `最优总价值 dp[${n}][${W}] = ${optimal}，回溯选中物品：${chosenNames.length > 0 ? chosenNames.join('、') : '无'}。`,
      },
      tone: 'done',
    },
    variables: { optimal, chosen: chosenNames.join(', ') || 'none' },
    motion: { kind: 'pulse', durationMs: 480 },
  })

  return tracer.build()
}

export const knapsack01Algorithm: AlgorithmDefinition<Knapsack01Input> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic-3x5',
      label: { en: 'Classic 3 Items · W=5', zh: '经典 3 物品 · 容量 5' },
      input: {
        capacity: 5,
        items: [
          { name: 'A', weight: 1, value: 15 },
          { name: 'B', weight: 3, value: 20 },
          { name: 'C', weight: 4, value: 30 },
        ],
      },
    },
    {
      id: 'greedy-trap',
      label: { en: 'Greedy Trap · W=6', zh: '贪心反例 · 容量 6' },
      input: {
        capacity: 6,
        items: [
          { name: 'X', weight: 4, value: 28 },
          { name: 'Y', weight: 3, value: 18 },
          { name: 'Z', weight: 3, value: 18 },
        ],
      },
    },
  ],
  validateInput(input) {
    if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 12) {
      return 'Capacity W must be an integer between 1 and 12.'
    }
    if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 6) {
      return 'Provide between 1 and 6 items for clear 2D matrix display.'
    }
    for (const it of input.items) {
      if (!Number.isInteger(it.weight) || it.weight < 1 || it.value < 0) {
        return `Invalid item "${it.name}": weight must be ≥ 1 integer and value ≥ 0.`
      }
    }
    return null
  },
  run: runKnapsack01,
}
