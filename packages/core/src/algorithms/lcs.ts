import type { AlgorithmDefinition, MatrixTransitionArrow, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface LCSInput {
  a: string
  b: string
}

const META: TraceMeta = {
  id: 'lcs-dp',
  title: { en: 'Longest Common Subsequence (LCS)', zh: '最长公共子序列（LCS · 二维 DP）' },
  subtitle: { en: '2D DP matrix with diagonal match arrows & traceback', zh: '二维字符网格、对角匹配箭头与公共子序列回溯' },
  category: 'dp',
  difficulty: 'classic',
  complexity: { time: 'O(n · m)', space: 'O(n · m)' },
  tags: ['dynamic-programming', 'string', 'matrix', 'lcs'],
  summary: {
    en: 'Fills dp[i][j] comparing prefixes A[0..i-1] and B[0..j-1]: matching characters take diagonal +1; mismatches inherit max(top, left).',
    zh: '对比前缀 A[0..i-1] 与 B[0..j-1]：字符相等时沿对角线 +1，不等时继承上方与左方较大值，末尾回溯输出 LCS。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
for (int i = 1; i <= n; ++i) {
  for (int j = 1; j <= m; ++j) {
    if (A[i - 1] == B[j - 1])
      dp[i][j] = dp[i - 1][j - 1] + 1; // match
    else
      dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
  }
}
return dp[n][m];`,
    lineMap: {
      1: [1],
      2: [4, 5],
      3: [6, 7],
      4: [10],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `dp = [[0] * (m + 1) for _ in range(n + 1)]
for i in range(1, n + 1):
    for j in range(1, m + 1):
        if A[i - 1] == B[j - 1]:
            dp[i][j] = dp[i - 1][j - 1] + 1  # match
        else:
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
return dp[n][m]`,
    lineMap: {
      1: [1],
      2: [4, 5],
      3: [6, 7],
      4: [8],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
for (let i = 1; i <= n; i++) {
  for (let j = 1; j <= m; j++) {
    if (A[i - 1] === B[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1
    else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
  }
}
return dp[n][m]`,
    lineMap: {
      1: [1],
      2: [4],
      3: [5],
      4: [8],
    },
  },
]

export function runLCS(input: LCSInput): TraceDocument {
  const { a, b } = input
  const n = a.length
  const m = b.length

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `A="${a}" · B="${b}"`,
  })

  const dp = tracer.matrix('lcs', {
    title: { en: `LCS Table dp[i][j] ("${a}" vs "${b}")`, zh: `LCS 状态表 dp[i][j]（"${a}" vs "${b}"）` },
    rows: n + 1,
    cols: m + 1,
    initialValue: 0,
    rowHeaders: ['∅', ...[...a].map((ch, i) => `${i + 1}: '${ch}'`)],
    colHeaders: ['∅', ...[...b].map((ch, j) => `${j + 1}: '${ch}'`)],
  })

  for (let i = 0; i <= n; i++) dp.setTone(i, 0, 'muted', true)
  for (let j = 0; j <= m; j++) dp.setTone(0, j, 'muted', true)

  tracer.setMetric('states', 0)
  tracer.setMetric('matches', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: `Initialize empty-prefix row 0 and column 0 to 0 for "${a}" vs "${b}".`,
        zh: `初始化空前缀第 0 行与第 0 列为 0，准备计算 "${a}" 与 "${b}" 的最长公共子序列。`,
      },
      tone: 'active',
    },
    variables: { A: a, B: b },
    motion: { kind: 'instant', durationMs: 0 },
  })

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp.clearTransient()
      tracer.incrementMetric('states', 1)

      if (a[i - 1] === b[j - 1]) {
        const prev = Number(dp.get(i - 1, j - 1))
        const val = prev + 1
        tracer.incrementMetric('matches', 1)

        dp.set(i, j, val, 'mutate')
        dp.setTone(i - 1, j - 1, 'done', false)
        dp.setTransitions([
          { from: [i - 1, j - 1], to: [i, j], label: `'${a[i - 1]}' +1`, tone: 'mutate' },
        ])

        tracer.snapshot({
          stepLine: 2,
          callout: {
            badge: 'MATCH +1',
            message: {
              en: `A[${i - 1}] == B[${j - 1}] == '${a[i - 1]}': dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${val}.`,
              zh: `字符匹配 A[${i - 1}] == B[${j - 1}] == '${a[i - 1]}'：沿对角线 dp[${i}][${j}] = ${prev} + 1 = ${val}。`,
            },
            tone: 'mutate',
          },
          variables: { i, j, char: a[i - 1], 'dp[i][j]': val },
          motion: { kind: 'pulse', durationMs: 420 },
        })
      } else {
        const top = Number(dp.get(i - 1, j))
        const left = Number(dp.get(i, j - 1))
        const val = Math.max(top, left)

        dp.set(i, j, val, 'active')
        dp.setTone(i - 1, j, top >= left ? 'compare' : 'muted', false)
        dp.setTone(i, j - 1, left > top ? 'compare' : 'muted', false)
        dp.setTransitions([
          { from: [i - 1, j], to: [i, j], label: `max=${val}`, tone: 'active' },
        ])

        tracer.snapshot({
          stepLine: 3,
          callout: {
            badge: 'INHERIT MAX',
            message: {
              en: `'${a[i - 1]}' ≠ '${b[j - 1]}': dp[${i}][${j}] = max(top=${top}, left=${left}) = ${val}.`,
              zh: `'${a[i - 1]}' ≠ '${b[j - 1]}'：取 max(上=${top}, 左=${left}) = ${val}。`,
            },
            tone: 'active',
          },
          variables: { i, j, top, left, 'dp[i][j]': val },
          motion: { kind: 'glide', durationMs: 300 },
        })
      }
    }
  }

  // Optimal LCS traceback
  dp.clearTransient()
  const lcsChars: string[] = []
  const traceArrows: MatrixTransitionArrow[] = []
  let r = n
  let c = m
  while (r > 0 && c > 0) {
    dp.setTone(r, c, 'done', true)
    if (a[r - 1] === b[c - 1]) {
      lcsChars.unshift(a[r - 1])
      traceArrows.push({ from: [r - 1, c - 1], to: [r, c], label: a[r - 1], tone: 'done' })
      r--
      c--
    } else if (Number(dp.get(r - 1, c)) >= Number(dp.get(r, c - 1))) {
      traceArrows.push({ from: [r - 1, c], to: [r, c], tone: 'done' })
      r--
    } else {
      c--
    }
  }
  dp.setTone(r, c, 'done', true)
  dp.setTransitions(traceArrows)

  const lcsStr = lcsChars.join('')
  tracer.snapshot({
    stepLine: 4,
    callout: {
      badge: 'LCS FOUND',
      message: {
        en: `LCS("${a}", "${b}") = "${lcsStr}" with optimal length ${lcsStr.length}.`,
        zh: `回溯完成：LCS("${a}", "${b}") = "${lcsStr}"，最长公共子序列长度为 ${lcsStr.length}。`,
      },
      tone: 'done',
    },
    variables: { lcs: `"${lcsStr}"`, length: lcsStr.length },
    motion: { kind: 'pulse', durationMs: 460 },
  })

  return tracer.build()
}

export const lcsAlgorithm: AlgorithmDefinition<LCSInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic',
      label: { en: 'ACDBE vs ABCDE', zh: '经典对照（ACDBE vs ABCDE）' },
      input: { a: 'ACDBE', b: 'ABCDE' },
    },
    {
      id: 'dna',
      label: { en: 'DNA Motif (AGGTAB vs GXTXAB)', zh: 'DNA 序列（AGGTAB vs GXTXAB）' },
      input: { a: 'AGGTAB', b: 'GXTXAB' },
    },
  ],
  validateInput(input) {
    if (!input.a || input.a.length < 2 || input.a.length > 6 || !input.b || input.b.length < 2 || input.b.length > 6) {
      return 'Keep both strings between 2 and 6 characters for clear 2D matrix display.'
    }
    return null
  },
  run: runLCS,
}
