import { describe, it, expect } from 'vitest'
import Ajv from 'ajv'
import {
  BUILTIN_ALGORITHMS,
  TRACE_V2_SCHEMA,
  TracePlayer,
  createTracer,
  bfsAlgorithm,
  dijkstraAlgorithm,
  getAlgorithmById,
  heapSortAlgorithm,
  kmpAlgorithm,
  knapsack01Algorithm,
  kruskalAlgorithm,
  lcsAlgorithm,
  quickSortAlgorithm,
  resolveActiveLines,
  resolveText,
  runBFS,
  runDijkstra,
  runHeapSort,
  runKMP,
  runKnapsack01,
  runKruskal,
  runLCS,
  runMonotonicStack,
  runQuickSort,
  runSegmentTree,
  runSlidingWindow,
  runTopoSort,
  segmentTreeAlgorithm,
  slidingWindowAlgorithm,
  topoSortAlgorithm,
  validateTraceDocument,
  type ArrayViewState,
  type MatrixViewState,
  type TimerScheduler,
} from '../index'

const ajv = new Ajv({ allErrors: true, strict: false })
const validateSchema = ajv.compile(TRACE_V2_SCHEMA)

class FakeScheduler implements TimerScheduler {
  private nextId = 1
  private tasks = new Map<number, { fn: () => void; ms: number }>()

  setTimeout(fn: () => void, ms: number): number {
    const id = this.nextId++
    this.tasks.set(id, { fn, ms })
    return id
  }

  clearTimeout(handle: unknown): void {
    this.tasks.delete(handle as number)
  }

  get pendingCount(): number {
    return this.tasks.size
  }

  get lastScheduledMs(): number | undefined {
    const values = Array.from(this.tasks.values())
    return values[values.length - 1]?.ms
  }

  flushNext(): boolean {
    const first = this.tasks.entries().next()
    if (first.done) return false
    const [id, task] = first.value
    this.tasks.delete(id)
    task.fn()
    return true
  }
}

describe('@algoflow/core — Trace IR v2 Schema & All Built-in Runners', () => {
  it('registers all 16 flagship algorithms with C++ first and Python second', () => {
    expect(BUILTIN_ALGORITHMS.map((a) => a.meta.id)).toEqual([
      'dijkstra',
      'bfs-shortest-path',
      'topo-sort',
      'kruskal-mst',
      'quick-sort',
      'merge-sort',
      'heap-sort',
      'monotonic-stack',
      'sliding-window',
      'binary-search',
      'kmp-matching',
      'bst-insert',
      'binary-heap',
      'segment-tree',
      'knapsack-01',
      'lcs-dp',
    ])

    for (const algo of BUILTIN_ALGORITHMS) {
      expect(getAlgorithmById(algo.meta.id)).toBe(algo)
      expect(algo.sources[0]?.language).toBe('cpp')
      expect(algo.sources[1]?.language).toBe('python')
      expect(algo.sources[2]?.language).toBe('typescript')
    }
  })

  it('produces valid Trace IR v2 (Ajv Draft-07 + semantic validator) for every preset', () => {
    for (const algo of BUILTIN_ALGORITHMS) {
      for (const preset of algo.presets) {
        if (algo.validateInput) {
          expect(algo.validateInput(preset.input)).toBeNull()
        }

        const doc = algo.run(preset.input)
        const schemaOk = validateSchema(doc)
        if (!schemaOk) {
          throw new Error(
            `Schema errors in ${algo.meta.id}/${preset.id}: ${JSON.stringify(validateSchema.errors, null, 2)}`
          )
        }
        expect(schemaOk).toBe(true)

        const semantic = validateTraceDocument(doc)
        expect(semantic.issues).toEqual([])
        expect(semantic.valid).toBe(true)

        // Verify bilingual text and valid active code lines on every frame
        for (const frame of doc.frames) {
          expect(resolveText(frame.callout.message, 'en').length).toBeGreaterThan(0)
          expect(resolveText(frame.callout.message, 'zh').length).toBeGreaterThan(0)

          for (const snippet of doc.sources) {
            const totalLines = snippet.code.split('\n').length
            const lines = resolveActiveLines(doc, frame, snippet.language)
            expect(lines.length).toBeGreaterThan(0)
            for (const ln of lines) {
              expect(ln).toBeGreaterThanOrEqual(1)
              expect(ln).toBeLessThanOrEqual(totalLines)
            }
          }
        }
      }
    }
  })
})

describe('Algorithmic Correctness & Object Constancy Oracles', () => {
  it('QuickSort sorts accurately and preserves exact item uid identity across every frame', () => {
    const inputs = [
      [42, 18, 27, 64, 11, 51, 34],
      [60, 50, 40, 30, 20, 10],
      [30, 15, 30, 10, 25, 15, 20],
      [5, 5, 5],
    ]

    for (const values of inputs) {
      const doc = runQuickSort({ values })
      const firstView = doc.frames[0].views[0] as ArrayViewState
      const initialUids = new Set(firstView.items.map((it) => it.uid))

      // Every frame must contain the exact same physical item uids (object constancy!)
      for (const frame of doc.frames) {
        const view = frame.views[0] as ArrayViewState
        expect(new Set(view.items.map((it) => it.uid))).toEqual(initialUids)
      }

      const finalView = doc.frames[doc.frames.length - 1].views[0] as ArrayViewState
      const actualSorted = finalView.items.map((it) => it.value)
      const expectedSorted = [...values].sort((a, b) => a - b)
      expect(actualSorted).toEqual(expectedSorted)
    }
  })

  it('Monotonic Stack computes exact Next Greater Element with 3 synchronized views', () => {
    const values = [2, 1, 5, 3, 4, 8, 6]
    const doc = runMonotonicStack({ values })

    expect(doc.frames[0].views.map((v) => v.id)).toEqual(['input', 'answer', 'stack'])

    const finalAnsView = doc.frames[doc.frames.length - 1].views.find(
      (v) => v.id === 'answer'
    ) as ArrayViewState
    expect(finalAnsView.items.map((it) => it.value)).toEqual([5, 5, 8, 4, 8, -1, -1])
  })

  it('Dijkstra computes exact shortest distances and demonstrates stale PQ skipping', () => {
    const doc = runDijkstra(dijkstraAlgorithm.presets[0].input)
    expect(doc.frames[0].views.map((v) => v.id)).toEqual(['graph', 'dist', 'pq'])

    const finalDist = doc.frames[doc.frames.length - 1].views.find(
      (v) => v.id === 'dist'
    ) as ArrayViewState
    // A:0, B:3, C:2, D:5 (relaxed from 7), E:8 (relaxed from 10), F:9
    expect(finalDist.items.map((it) => it.value)).toEqual([0, 3, 2, 5, 8, 9])

    const hasStaleSkip = doc.frames.some((f) => f.callout.badge === 'SKIP STALE')
    expect(hasStaleSkip).toBe(true)

    const diamondDoc = runDijkstra(dijkstraAlgorithm.presets[1].input)
    const diamondDist = diamondDoc.frames[diamondDoc.frames.length - 1].views.find(
      (v) => v.id === 'dist'
    ) as ArrayViewState
    // S:0, U:2, V:3, W:5, T:8
    expect(diamondDist.items.map((it) => it.value)).toEqual([0, 2, 3, 5, 8])
  })

  it('0/1 Knapsack computes optimal 2D DP table and beats greedy on greedy-trap preset', () => {
    const classicDoc = runKnapsack01(knapsack01Algorithm.presets[0].input)
    const classicMat = classicDoc.frames[classicDoc.frames.length - 1].views[0] as MatrixViewState
    expect(classicMat.cells[3][5].value).toBe(45)

    const trapDoc = runKnapsack01(knapsack01Algorithm.presets[1].input)
    const trapMat = trapDoc.frames[trapDoc.frames.length - 1].views[0] as MatrixViewState
    // Greedy picks X(w=4, v=28), optimal DP picks Y(3,18)+Z(3,18)=36
    expect(trapMat.cells[3][6].value).toBe(36)
  })

  it('verifies correctness of the 8 newly added ACM algorithm plates', () => {
    // BFS hop distances S:0, A:1, B:1, C:2, D:2, E:2, T:3
    const bfsDoc = runBFS(bfsAlgorithm.presets[0].input)
    const bfsDist = bfsDoc.frames[bfsDoc.frames.length - 1].views.find((v) => v.id === 'dist') as ArrayViewState
    expect(bfsDist.items.map((it) => it.value)).toEqual([0, 1, 1, 2, 2, 2, 3])

    // Topological sort emits all 6 DAG nodes with no cycle
    const topoDoc = runTopoSort(topoSortAlgorithm.presets[0].input)
    expect(topoDoc.frames[topoDoc.frames.length - 1].callout.badge).toBe('VALID ORDER')
    expect(topoDoc.frames[topoDoc.frames.length - 1].metrics?.emitted).toBe(6)

    // Kruskal MST picks 5 edges with optimal total weight 1 + 2 + 3 + 3 + 5 = 14
    const kruskalDoc = runKruskal(kruskalAlgorithm.presets[0].input)
    const kruskalLast = kruskalDoc.frames[kruskalDoc.frames.length - 1]
    expect(kruskalLast.metrics?.edgesPicked).toBe(5)
    expect(kruskalLast.metrics?.mstWeight).toBe(14)

    // HeapSort sorts accurately
    const hsDoc = runHeapSort(heapSortAlgorithm.presets[0].input)
    const hsView = hsDoc.frames[hsDoc.frames.length - 1].views[0] as ArrayViewState
    expect(hsView.items.map((it) => it.value)).toEqual([12, 19, 27, 31, 48, 54, 65])

    // Sliding window max length with sum <= 10 on [3,1,2,7,4,2,1,1] is 4 ([4,2,1,1])
    const swDoc = runSlidingWindow(slidingWindowAlgorithm.presets[0].input)
    expect(swDoc.frames[swDoc.frames.length - 1].variables?.find((v) => v.name === 'best')?.value).toBe('4')

    // KMP finds exact match index [5] and overlapping [0, 2, 6, 8]
    const kmp1 = runKMP(kmpAlgorithm.presets[0].input)
    expect(kmp1.frames[kmp1.frames.length - 1].metrics?.matches).toBe(1)
    const kmp2 = runKMP(kmpAlgorithm.presets[1].input)
    expect(kmp2.frames[kmp2.frames.length - 1].metrics?.matches).toBe(4)

    // Segment tree query([1..4]) on [5,8,6,3,2,7] = 8+6+3+2 = 19
    const stDoc = runSegmentTree(segmentTreeAlgorithm.presets[0].input)
    expect(stDoc.frames[stDoc.frames.length - 1].variables?.find((v) => v.name === 'sum')?.value).toBe('19')

    // LCS("ACDBE", "ABCDE") = "ACDE" (length 4)
    const lcsDoc = runLCS(lcsAlgorithm.presets[0].input)
    const lcsMat = lcsDoc.frames[lcsDoc.frames.length - 1].views[0] as MatrixViewState
    expect(lcsMat.cells[5][5].value).toBe(4)
  })
})

describe('Tracer Auto-Diff & TracePlayer Deterministic State Machine', () => {
  it('automatically marks changed variables across consecutive snapshots', () => {
    const tracer = createTracer({
      meta: quickSortAlgorithm.meta,
      sources: quickSortAlgorithm.sources,
    })
    tracer.array('a', [3, 1])

    const f0 = tracer.snapshot({ callout: 'start', variables: { i: 0, j: 0 } })
    const f1 = tracer.snapshot({ callout: 'step', variables: { i: 0, j: 1 } })

    expect(f0.variables).toEqual([
      { name: 'i', value: '0' },
      { name: 'j', value: '0' },
    ])
    expect(f1.variables).toEqual([
      { name: 'i', value: '0' },
      { name: 'j', value: '1', changed: true },
    ])
  })

  it('plays, pauses, steps forward/backward, seeks, and adjusts speed deterministically', () => {
    const scheduler = new FakeScheduler()
    const doc = runQuickSort({ values: [4, 2, 1] })
    const player = new TracePlayer(doc, { scheduler, defaultFrameMs: 500 })

    expect(player.state.frameIndex).toBe(0)
    expect(player.state.status).toBe('idle')
    expect(player.state.canStepBack).toBe(false)
    expect(player.state.canStepForward).toBe(true)

    const visited: number[] = []
    player.on('frame', (e) => visited.push(e.index))

    player.stepForward()
    expect(player.state.frameIndex).toBe(1)
    expect(player.state.status).toBe('paused')

    player.stepBackward()
    expect(player.state.frameIndex).toBe(0)
    expect(player.getCurrentFrame()).toBe(doc.frames[0])

    // Speed scales scheduled timer cleanly
    player.setSpeed(2)
    player.play()
    expect(player.state.status).toBe('playing')
    expect(scheduler.pendingCount).toBe(1)

    let completed = false
    player.on('complete', () => {
      completed = true
    })

    // Flush until complete
    let guard = 0
    while (scheduler.flushNext() && guard < 200) {
      guard++
    }
    expect(completed).toBe(true)
    expect(player.state.status).toBe('ended')
    expect(player.state.frameIndex).toBe(doc.frames.length - 1)

    // Calling play at the end restarts cleanly from frame 0
    player.play()
    expect(player.state.frameIndex).toBe(0)
    expect(player.state.status).toBe('playing')

    player.pause()
    expect(player.state.status).toBe('paused')
    expect(scheduler.pendingCount).toBe(0)

    // Random seek works in O(1)
    player.seek(Math.floor(doc.frames.length / 2))
    expect(player.state.frameIndex).toBe(Math.floor(doc.frames.length / 2))
    expect(visited.length).toBeGreaterThan(2)

    player.destroy()
  })

  it('catches structural and semantic errors in validateTraceDocument', () => {
    const broken = {
      version: '2.0',
      meta: quickSortAlgorithm.meta,
      sources: [],
      frames: [
        {
          index: 0,
          callout: { message: 'bad' },
          views: [
            {
              id: 'arr',
              kind: 'array',
              mode: 'bars',
              items: [
                { uid: 'dup', value: 1 },
                { uid: 'dup', value: 2 },
              ],
              pointers: [{ id: 'p', label: 'p', index: 5 }],
            },
          ],
        },
      ],
    }

    const result = validateTraceDocument(broken)
    expect(result.valid).toBe(false)
    expect(result.issues.some((i) => i.message.includes('Duplicate uid'))).toBe(true)
    expect(result.issues.some((i) => i.message.includes('out of bounds'))).toBe(true)
  })
})
