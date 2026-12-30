import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import {
  dijkstraAlgorithm,
  knapsack01Algorithm,
  quickSortAlgorithm,
  runDijkstra,
  runKnapsack01,
  runQuickSort,
  type GraphViewState,
  type TreeViewState,
} from '@algoflow/core'
import {
  AlgoEmbed,
  computeArrayLayout,
  computeGraphLayout,
  computeMatrixLayout,
  computeTreeLayout,
  swapArcOffset,
} from '../index'

describe('@algoflow/ui — Deterministic SVG Layouts & Motion Math', () => {
  it('computes symmetric parabolic swap arc offsets', () => {
    expect(swapArcOffset(0, -1, 24)).toBeCloseTo(0, 6)
    expect(swapArcOffset(0.5, -1, 24)).toBeCloseTo(-24, 6)
    expect(swapArcOffset(0.5, 1, 24)).toBeCloseTo(24, 6)
    expect(swapArcOffset(1, -1, 24)).toBeCloseTo(0, 6)
  })

  it('stacks overlapping array pointers vertically without collision', () => {
    const layout = computeArrayLayout(
      {
        id: 'arr',
        kind: 'array',
        mode: 'bars',
        items: [
          { uid: 'a0', value: 10 },
          { uid: 'a1', value: 20 },
        ],
        pointers: [
          { id: 'i', label: 'i', index: 0, position: 'top' },
          { id: 'j', label: 'j', index: 0, position: 'top' },
        ],
      },
      { width: 400, height: 220 }
    )
    expect(layout.pointers).toHaveLength(2)
    expect(layout.pointers[0].x).toBe(layout.pointers[1].x)
    expect(layout.pointers[0].y).not.toBe(layout.pointers[1].y)
  })

  it('preserves explicit right-child geometry and emits null-slot hint in BST layout', () => {
    const bst: TreeViewState = {
      id: 'bst',
      kind: 'bst',
      nodes: [
        { uid: 'n50', parentUid: null, value: 50 },
        { uid: 'n72', parentUid: 'n50', slot: 'right', value: 72 },
      ],
    }
    const layout = computeTreeLayout(bst, { width: 500, height: 240 })
    const root = layout.nodes.find((n) => n.uid === 'n50')!
    const right = layout.nodes.find((n) => n.uid === 'n72')!
    expect(right.x).toBeGreaterThan(root.x)
    expect(layout.nullSlots).toHaveLength(1)
    expect(layout.nullSlots[0].x2).toBeLessThan(root.x)
  })

  it('memoizes seeded-force graph layout deterministically (zero frame jitter)', () => {
    const graph: GraphViewState = {
      id: 'g',
      kind: 'graph',
      directed: true,
      weighted: true,
      layoutHint: 'seeded-force',
      seed: 99,
      nodes: [
        { uid: 'A', label: 'A' },
        { uid: 'B', label: 'B' },
        { uid: 'C', label: 'C' },
        { uid: 'D', label: 'D' },
      ],
      edges: [
        { uid: 'e1', from: 'A', to: 'B', weight: 2 },
        { uid: 'e2', from: 'B', to: 'C', weight: 3 },
        { uid: 'e3', from: 'C', to: 'D', weight: 4 },
      ],
    }
    const first = computeGraphLayout(graph, { width: 640, height: 240 })
    const second = computeGraphLayout(graph, { width: 640, height: 240 })
    expect(second.nodes.map((n) => [n.x, n.y])).toEqual(first.nodes.map((n) => [n.x, n.y]))
  })

  it('computes 2D DP matrix with clean inter-row transition arrows', () => {
    const doc = runKnapsack01(knapsack01Algorithm.presets[0].input)
    const frameWithArrows = doc.frames.find(
      (f) => f.views[0].kind === 'matrix' && (f.views[0].transitions?.length ?? 0) >= 2
    )!
    expect(frameWithArrows).toBeDefined()
    const matView = frameWithArrows.views[0]
    if (matView.kind !== 'matrix') throw new Error('expected matrix')
    const layout = computeMatrixLayout(matView, { width: 640, height: 320 })
    expect(layout.arrows.length).toBeGreaterThanOrEqual(2)
  })
})

describe('@algoflow/ui — AlgoEmbed Component Integration', () => {
  it('mounts Dijkstra 3-view embed with C++ first, interactive stepping, bilingual switch, and dark blueprint mode', async () => {
    const doc = runDijkstra(dijkstraAlgorithm.presets[0].input)
    const wrapper = mount(AlgoEmbed, {
      props: {
        trace: doc,
        theme: 'light',
        locale: 'en',
        enableKeyboard: false,
      },
    })

    // 3 synchronized SVG views rendered
    expect(wrapper.findAll('svg.af-svg-stage').length).toBe(3)

    // Language tab order: C++ first, Python second, TypeScript third
    const tabs = wrapper.findAll('.af-lang-tab').map((t) => t.text())
    expect(tabs).toEqual(['C++', 'Python', 'TypeScript'])
    expect(wrapper.find('.af-lang-tab.active').text()).toBe('C++')

    // Initial readout
    expect(wrapper.find('.af-readout').text()).toBe(`1 / ${doc.frames.length}`)

    // Step forward then step back
    const buttons = wrapper.findAll('.af-tbtn')
    await buttons[3].trigger('click') // Step Forward
    expect(wrapper.find('.af-readout').text()).toBe(`2 / ${doc.frames.length}`)

    await buttons[1].trigger('click') // Step Back
    expect(wrapper.find('.af-readout').text()).toBe(`1 / ${doc.frames.length}`)

    // Switch to Chinese & Dark Cyanotype Blueprint
    await wrapper.setProps({ locale: 'zh', theme: 'dark' })
    expect(wrapper.find('.af-embed').attributes('data-af-theme')).toBe('dark')
    expect(wrapper.find('.af-callout-text').text()).toContain('初始化')

    wrapper.unmount()
  })

  it('mounts QuickSort and 0/1 Knapsack traces cleanly', () => {
    const qs = mount(AlgoEmbed, {
      props: { trace: runQuickSort(quickSortAlgorithm.presets[0].input), enableKeyboard: false },
    })
    expect(qs.findAll('svg.af-svg-stage').length).toBe(1)
    qs.unmount()

    const kp = mount(AlgoEmbed, {
      props: { trace: runKnapsack01(knapsack01Algorithm.presets[0].input), enableKeyboard: false },
    })
    expect(kp.findAll('svg.af-svg-stage').length).toBe(1)
    kp.unmount()
  })
})
