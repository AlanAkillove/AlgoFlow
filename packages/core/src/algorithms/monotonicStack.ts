import type { AlgorithmDefinition, SourceSnippet, TraceDocument, TraceMeta } from '../ir/types'
import { createTracer } from '../tracer/Tracer'

export interface MonotonicStackInput {
  values: number[]
}

const META: TraceMeta = {
  id: 'monotonic-stack',
  title: { en: 'Monotonic Stack (Next Greater)', zh: '单调栈（下一个更大元素）' },
  subtitle: { en: 'Multi-view sync: Input, Stack & Answer array', zh: '三视图联动：输入数组、单调递减栈与结果表' },
  category: 'linear',
  difficulty: 'acm',
  complexity: { time: 'O(n)', space: 'O(n)' },
  tags: ['monotonic-stack', 'linear', 'multi-view', 'acm'],
  summary: {
    en: 'Maintains a decreasing stack of unresolved indices so each element is pushed and popped at most once in O(n) amortized time.',
    zh: '维护下标单调递减栈：每当新元素大于栈顶时立即弹出并写回答案，每个元素至多入栈出栈各一次，均摊复杂度 O(n)。',
  },
}

const SOURCES: SourceSnippet[] = [
  {
    language: 'cpp',
    label: 'C++',
    code: `vector<int> nextGreater(const vector<int>& a) {
  int n = a.size();
  vector<int> ans(n, -1);
  stack<int> st; // indices with decreasing values
  for (int i = 0; i < n; ++i) {
    while (!st.empty() && a[i] > a[st.top()]) {
      ans[st.top()] = a[i];
      st.pop();
    }
    st.push(i);
  }
  return ans;
}`,
    lineMap: {
      1: [3, 4],
      2: [5],
      3: [6],
      4: [7, 8],
      5: [10],
      6: [12],
    },
  },
  {
    language: 'python',
    label: 'Python',
    code: `def next_greater(a: list[int]) -> list[int]:
    ans = [-1] * len(a)
    st: list[int] = []  # indices with decreasing values
    for i, x in enumerate(a):
        while st and x > a[st[-1]]:
            ans[st.pop()] = x
        st.append(i)
    return ans`,
    lineMap: {
      1: [2, 3],
      2: [4],
      3: [5],
      4: [6],
      5: [7],
      6: [8],
    },
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: `function nextGreater(a: number[]): number[] {
  const ans = new Array<number>(a.length).fill(-1)
  const st: number[] = []
  for (let i = 0; i < a.length; i++) {
    while (st.length > 0 && a[i] > a[st[st.length - 1]]) {
      ans[st.pop()!] = a[i]
    }
    st.push(i)
  }
  return ans
}`,
    lineMap: {
      1: [2, 3],
      2: [4],
      3: [5],
      4: [6],
      5: [8],
      6: [10],
    },
  },
]

export function runMonotonicStack(input: MonotonicStackInput): TraceDocument {
  const values = [...input.values]
  const n = values.length
  const tracer = createTracer({
    meta: META,
    sources: SOURCES,
    inputSummary: `n=${n} · [${values.join(', ')}]`,
  })

  const arr = tracer.array('input', values, {
    title: { en: 'Input Array a[]', zh: '输入数组 a[]' },
    mode: 'cells',
  })

  const ans = tracer.array<number | string>(
    'answer',
    new Array(n).fill(-1),
    {
      title: { en: 'Next Greater ans[]', zh: '答案数组 ans[]' },
      mode: 'cells',
    }
  )

  const stack = tracer.linear<string>('stack', 'stack', {
    title: { en: 'Decreasing Stack (idx: val)', zh: '单调递减栈（下标: 值）' },
  })

  const indexStack: number[] = []
  const uidByIndex = new Map<number, string>()

  tracer.setMetric('pushes', 0)
  tracer.setMetric('pops', 0)
  tracer.setMetric('comparisons', 0)

  tracer.snapshot({
    stepLine: 1,
    callout: {
      badge: 'INIT',
      message: {
        en: 'Initialize ans[] = -1 and an empty monotonic decreasing stack.',
        zh: '初始化 ans[] 为 -1，并建立空的单调递减栈。',
      },
      tone: 'active',
    },
    variables: { n, stackSize: 0 },
    motion: { kind: 'instant', durationMs: 0 },
  })

  for (let i = 0; i < n; i++) {
    const x = values[i]
    arr.clearTransient()
    ans.clearTransient()
    stack.clearTones()
    arr.setPointer('i', i, 'i', 'active', 'top')
    arr.setTransientTone(i, 'active')

    tracer.snapshot({
      stepLine: 2,
      callout: {
        badge: 'SCAN',
        message: {
          en: `Inspect a[${i}] = ${x}. Check against stack top.`,
          zh: `扫描到 a[${i}] = ${x}，检查栈顶元素。`,
        },
        tone: 'active',
      },
      variables: {
        i,
        'a[i]': x,
        top: indexStack.length > 0 ? `a[${indexStack[indexStack.length - 1]}]=${values[indexStack[indexStack.length - 1]]}` : 'empty',
      },
      motion: { kind: 'glide', durationMs: 420 },
    })

    while (indexStack.length > 0) {
      const topIdx = indexStack[indexStack.length - 1]
      const topVal = values[topIdx]
      const topUid = uidByIndex.get(topIdx)!
      tracer.incrementMetric('comparisons', 1)

      arr.clearTransient()
      ans.clearTransient()
      stack.clearTones()
      arr.setTransientTone(i, 'active')
      arr.setTransientTone(topIdx, 'compare')
      stack.setToneByUid(topUid, 'compare')

      tracer.snapshot({
        stepLine: 3,
        callout: {
          badge: 'COMPARE',
          message: {
            en: `Compare a[${i}] = ${x} with stack top a[${topIdx}] = ${topVal} (${x > topVal ? 'greater → pop' : '≤ top → stop'}).`,
            zh: `比较 a[${i}] = ${x} 与栈顶 a[${topIdx}] = ${topVal}（${x > topVal ? '更大，触发弹栈' : '不大于栈顶，停止弹出'}）。`,
          },
          tone: 'compare',
        },
        variables: { i, 'a[i]': x, topIdx, 'a[top]': topVal },
        motion: { kind: 'glide', durationMs: 380 },
      })

      if (x > topVal) {
        indexStack.pop()
        stack.pop()
        uidByIndex.delete(topIdx)
        tracer.incrementMetric('pops', 1)

        ans.set(topIdx, x, 'mutate')
        ans.setPersistentTone(topIdx, 'done')
        ans.setPointer('write', topIdx, 'ans', 'mutate', 'top')
        arr.setPersistentTone(topIdx, 'done')

        tracer.snapshot({
          stepLine: 4,
          callout: {
            badge: 'POP & RESOLVE',
            message: {
              en: `Pop index ${topIdx} (val ${topVal}) and record ans[${topIdx}] = ${x}.`,
              zh: `弹出下标 ${topIdx}（值 ${topVal}），立即确定 ans[${topIdx}] = ${x}。`,
            },
            tone: 'mutate',
          },
          variables: { i, 'a[i]': x, resolvedIdx: topIdx, 'ans[top]': x, stackSize: indexStack.length },
          motion: { kind: 'pulse', durationMs: 460 },
        })
      } else {
        break
      }
    }

    ans.removePointer('write')
    indexStack.push(i)
    const pushedUid = stack.push(`${x}`, { subtitle: `idx ${i}`, tone: 'aux' })
    uidByIndex.set(i, pushedUid)
    tracer.incrementMetric('pushes', 1)

    arr.clearTransient()
    ans.clearTransient()
    arr.setTransientTone(i, 'aux')

    tracer.snapshot({
      stepLine: 5,
      callout: {
        badge: 'PUSH',
        message: {
          en: `Push index ${i} (val ${x}) onto monotonic stack. Stack invariant preserved.`,
          zh: `将下标 ${i}（值 ${x}）压入单调栈，栈内保持严格非递增。`,
        },
        tone: 'aux',
      },
      variables: { i, 'a[i]': x, stackSize: indexStack.length },
      motion: { kind: 'glide', durationMs: 420 },
    })
  }

  arr.clearTransient()
  arr.clearPointers()
  ans.clearTransient()
  ans.clearPointers()
  stack.clearTones()

  for (const remIdx of indexStack) {
    arr.setPersistentTone(remIdx, 'muted')
    ans.setPersistentTone(remIdx, 'muted')
  }

  tracer.snapshot({
    stepLine: 6,
    callout: {
      badge: 'DONE',
      message: {
        en: `Finished in O(n): ans = [${ans.values().join(', ')}]. Remaining stack elements have no greater value to their right (-1).`,
        zh: `O(n) 扫描完成：ans = [${ans.values().join(', ')}]。栈内剩余元素右侧不存在更大值，保持 -1。`,
      },
      tone: 'done',
    },
    variables: { ans: `[${ans.values().join(', ')}]`, remaining: indexStack.length },
    motion: { kind: 'pulse', durationMs: 420 },
  })

  return tracer.build()
}

export const monotonicStackAlgorithm: AlgorithmDefinition<MonotonicStackInput> = {
  meta: META,
  sources: SOURCES,
  presets: [
    {
      id: 'classic',
      label: { en: 'Wave Sequence (7)', zh: '经典波动序列（7 项）' },
      input: { values: [2, 1, 5, 3, 4, 8, 6] },
    },
    {
      id: 'temperatures',
      label: { en: 'Daily Peaks (6)', zh: '峰值递增（6 项）' },
      input: { values: [73, 74, 75, 71, 69, 76] },
    },
    {
      id: 'descending',
      label: { en: 'Strictly Decreasing', zh: '严格递减（全 -1）' },
      input: { values: [9, 7, 5, 3, 1] },
    },
  ],
  validateInput(input) {
    if (!Array.isArray(input.values) || input.values.length < 2 || input.values.length > 16) {
      return 'Please provide between 2 and 16 numbers.'
    }
    if (input.values.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
      return 'All elements must be finite numbers.'
    }
    return null
  },
  run: runMonotonicStack,
}
