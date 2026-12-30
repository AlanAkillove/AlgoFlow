import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface KMPInput {
  text: string
  pattern: string
}

const META: TraceMeta = {
  id: 'kmp-matching',
  title: { en: 'KMP String Matching (π Table)', zh: 'KMP 字符串匹配（前缀函数 π）' },
  subtitle: { en: '3-view sync: Text T[], Pattern P[] & Failure Link π[]', zh: '三视图联动：文本串 T[]、模式串 P[] 与前缀函数 π[]' },
  category: 'linear',
  difficulty: 'acm',
  complexity: { time: 'O(n + m)', space: 'O(m)' },
  tags: ['string', 'kmp', 'prefix-function', 'multi-view', 'acm'],
  summary: {
    en: 'Uses the precomputed prefix function π[] so mismatches jump pattern cursor j = π[j-1] without ever moving text cursor i backward.',
    zh: '借助前缀函数 π[] 在失配时直接回退模式指针 j = π[j-1]，文本指针 i 永不回退，实现严格线性 O(n + m) 匹配。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `// Precomputed prefix function pi[0..m-1]
int j = 0;
for (int i = 0; i < n; ++i) {
  while (j > 0 && T[i] != P[j])
    j = pi[j - 1]; // fallback via prefix border
  if (T[i] == P[j]) j++;
  if (j == m) {
    matches.push_back(i - m + 1);
    j = pi[j - 1];
  }
}`,
    lineMap: {
      1: [2],
      2: [4, 5],
      3: [6],
      4: [7, 8, 9],
      5: [3],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `# Precomputed prefix function pi[0..m-1]
j = 0
for i, ch in enumerate(T):
    while j > 0 and ch != P[j]:
        j = pi[j - 1]  # fallback via prefix border
    if ch == P[j]:
        j += 1
    if j == len(P):
        matches.append(i - len(P) + 1)
        j = pi[j - 1]`,
    lineMap: {
      1: [2],
      2: [4, 5],
      3: [6, 7],
      4: [8, 9, 10],
      5: [3],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `// Precomputed prefix function pi[0..m-1]
let j = 0
for (let i = 0; i < T.length; i++) {
  while (j > 0 && T[i] !== P[j]) j = pi[j - 1]
  if (T[i] === P[j]) j++
  if (j === P.length) {
    matches.push(i - P.length + 1)
    j = pi[j - 1]
  }
}`,
    lineMap: {
      1: [2],
      2: [4],
      3: [5],
      4: [6, 7, 8],
      5: [3],
    },
  },
]

function buildPrefixFunction(pattern: string): number[] {
  const m = pattern.length
  const pi = new Array<number>(m).fill(0)
  for (let i = 1; i < m; i++) {
    let k = pi[i - 1]
    while (k > 0 && pattern[i] !== pattern[k]) k = pi[k - 1]
    if (pattern[i] === pattern[k]) k++
    pi[i] = k
  }
  return pi
}

export function runKMP(input: KMPInput): TraceDocument {
  const T = input.text
  const P = input.pattern
  const n = T.length
  const m = P.length
  const pi = buildPrefixFunction(P)

  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `T="${T}" (${n}) · P="${P}" (${m})`,
  })

  const textArr = tracer.array<string>('text', [...T], {
    title: { en: `Text T[0..${n - 1}]`, zh: `文本串 T[0..${n - 1}]` },
    mode: 'cells',
  })

  const patArr = tracer.array<string>('pattern', [...P], {
    title: { en: `Pattern P[0..${m - 1}]`, zh: `模式串 P[0..${m - 1}]` },
    mode: 'cells',
  })

  const piArr = tracer.array<number>('pi', pi, {
    title: { en: 'Prefix Function π[] (LPS)', zh: '前缀函数表 π[]' },
    mode: 'cells',
    subLabels: [...P],
  })

  const matches: number[] = []
  let j = 0
  tracer.setMetric('comparisons', 0)
  tracer.setMetric('fallbacks', 0)
  tracer.setMetric('matches', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'PREFIX TABLE',
      message: {
        en: `Precomputed π[] = [${pi.join(', ')}] for "${P}". Begin linear scan with i = 0, j = 0.`,
        zh: `已预计算 "${P}" 的前缀函数 π[] = [${pi.join(', ')}]，从 i = 0, j = 0 开始线性扫描。`,
      },
      tone: 'aux',
    },
    variables: { pi: `[${pi.join(',')}]`, i: 0, j: 0 },
    motion: { kind: 'instant', durationMs: 0 },
  })

  for (let i = 0; i < n; i++) {
    while (j > 0 && T[i] !== P[j]) {
      tracer.incrementMetric('comparisons', 1)
      tracer.incrementMetric('fallbacks', 1)
      const prevJ = j
      const nextJ = pi[j - 1]

      textArr.clearTransient()
      patArr.clearTransient()
      piArr.clearTransient()
      textArr.setPointer('i', i, 'i', 'mutate', 'top')
      textArr.setTransientTone(i, 'mutate')
      patArr.setPointer('j', prevJ, 'j', 'mutate', 'top')
      patArr.setTransientTone(prevJ, 'mutate')
      piArr.setPointer('pi', prevJ - 1, 'π[j-1]', 'aux', 'top')
      piArr.setTransientTone(prevJ - 1, 'aux')

      tracer.snapshot({
        stepLine: 2,
        callout: {
          badge: 'FALLBACK',
          message: {
            en: `Mismatch T[${i}]='${T[i]}' ≠ P[${prevJ}]='${P[prevJ]}'. Jump j ← π[${prevJ - 1}] = ${nextJ} (i stays at ${i}!).`,
            zh: `失配 T[${i}]='${T[i]}' ≠ P[${prevJ}]='${P[prevJ]}'，按前缀表跳转 j ← π[${prevJ - 1}] = ${nextJ}（i 停留在 ${i} 不回退！）。`,
          },
          tone: 'mutate',
        },
        variables: { i, 'T[i]': T[i], prevJ, nextJ },
        motion: { kind: 'glide', durationMs: 440 },
      })

      j = nextJ
    }

    tracer.incrementMetric('comparisons', 1)
    textArr.clearTransient()
    patArr.clearTransient()
    piArr.clearTransient()
    piArr.removePointer('pi')

    if (T[i] === P[j]) {
      textArr.setPointer('i', i, 'i', 'active', 'top')
      patArr.setPointer('j', j, 'j', 'active', 'top')
      textArr.setTransientTone(i, 'active')
      patArr.setTransientTone(j, 'active')
      for (let k = 0; k < j; k++) patArr.setTransientTone(k, 'aux')
      j++

      if (j === m) {
        const startPos = i - m + 1
        matches.push(startPos)
        tracer.incrementMetric('matches', 1)
        for (let k = startPos; k <= i; k++) textArr.setPersistentTone(k, 'done')
        for (let k = 0; k < m; k++) patArr.setTransientTone(k, 'done')
        const resumeJ = pi[j - 1]

        tracer.snapshot({
          stepLine: 4,
          callout: {
            badge: 'MATCH FOUND',
            message: {
              en: `Full match "${P}" at T[${startPos}..${i}]! Reset j ← π[${m - 1}] = ${resumeJ} to keep searching.`,
              zh: `在 T[${startPos}..${i}] 完整匹配 "${P}"！回退 j ← π[${m - 1}] = ${resumeJ} 继续寻找重叠匹配。`,
            },
            tone: 'done',
          },
          variables: { i, matchAt: startPos, resumeJ, totalMatches: matches.length },
          motion: { kind: 'pulse', durationMs: 520 },
        })
        j = resumeJ
      } else {
        tracer.snapshot({
          stepLine: 3,
          callout: {
            badge: 'CHAR MATCH',
            message: {
              en: `T[${i}] == P[${j - 1}] == '${T[i]}': advance matched prefix length to j = ${j}.`,
              zh: `字符匹配 T[${i}] == P[${j - 1}] == '${T[i]}'，已匹配前缀长度增至 j = ${j}。`,
            },
            tone: 'active',
          },
          variables: { i, 'T[i]': T[i], j },
          motion: { kind: 'glide', durationMs: 340 },
        })
      }
    } else {
      textArr.setPointer('i', i, 'i', 'compare', 'top')
      patArr.setPointer('j', 0, 'j', 'compare', 'top')
      textArr.setTransientTone(i, 'compare')
      patArr.setTransientTone(0, 'compare')

      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'MISMATCH',
          message: {
            en: `T[${i}]='${T[i]}' ≠ P[0]='${P[0]}' with j = 0: advance i to ${i + 1}.`,
            zh: `T[${i}]='${T[i]}' ≠ P[0]='${P[0]}' 且 j = 0，直接右移文本指针至 ${i + 1}。`,
          },
          tone: 'compare',
        },
        variables: { i, 'T[i]': T[i], j: 0 },
        motion: { kind: 'glide', durationMs: 320 },
      })
    }
  }

  textArr.clearTransient()
  textArr.clearPointers()
  patArr.clearTransient()
  patArr.clearPointers()
  piArr.clearTransient()
  piArr.clearPointers()

  tracer.snapshot({
    stepLine: 5,
    callout: {
      badge: 'DONE',
      message: {
        en: matches.length > 0
          ? `KMP scan finished! Found ${matches.length} occurrence(s) at index [${matches.join(', ')}].`
          : `KMP scan finished! Pattern "${P}" was not found in "${T}".`,
        zh: matches.length > 0
          ? `KMP 扫描完成！共找到 ${matches.length} 处匹配，起始下标：[${matches.join(', ')}]。`
          : `KMP 扫描完成！文本中未找到模式串 "${P}"。`,
      },
      tone: 'done',
    },
    variables: { matches: matches.length > 0 ? `[${matches.join(', ')}]` : 'none' },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const kmpAlgorithm: AlgorithmDefinition<KMPInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic-border',
      label: { en: 'Overlap Fallback (ABABC)', zh: '经典回退（ABABC）' },
      input: { text: 'ABABDABABCAB', pattern: 'ABABC' },
    },
    {
      id: 'multi-overlap',
      label: { en: 'Overlapping Matches (ABA)', zh: '重叠多次匹配（ABA）' },
      input: { text: 'ABABACABABA', pattern: 'ABA' },
    },
  ],
  validateInput(input) {
    if (!input.text || input.text.length < 2 || input.text.length > 16) {
      return 'Text length must be between 2 and 16 characters.'
    }
    if (!input.pattern || input.pattern.length < 2 || input.pattern.length > input.text.length) {
      return 'Pattern length must be between 2 and text length.'
    }
    return null
  },
  run: runKMP,
}
