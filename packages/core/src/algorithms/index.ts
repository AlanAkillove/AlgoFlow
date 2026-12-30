import type { AlgorithmDefinition } from '../ir/types'
import { dijkstraAlgorithm, runDijkstra, type DijkstraInput } from './dijkstra'
import { bfsAlgorithm, runBFS, type BFSInput } from './bfs'
import { topoSortAlgorithm, runTopoSort, type TopoSortInput } from './topoSort'
import { kruskalAlgorithm, runKruskal, type KruskalInput } from './kruskal'
import { quickSortAlgorithm, runQuickSort, type QuickSortInput } from './quickSort'
import { mergeSortAlgorithm, runMergeSort, type MergeSortInput } from './mergeSort'
import { heapSortAlgorithm, runHeapSort, type HeapSortInput } from './heapSort'
import {
  monotonicStackAlgorithm,
  runMonotonicStack,
  type MonotonicStackInput,
} from './monotonicStack'
import {
  slidingWindowAlgorithm,
  runSlidingWindow,
  type SlidingWindowInput,
} from './slidingWindow'
import { binarySearchAlgorithm, runBinarySearch, type BinarySearchInput } from './binarySearch'
import { kmpAlgorithm, runKMP, type KMPInput } from './kmp'
import { bstInsertAlgorithm, runBSTInsert, type BSTInsertInput } from './bstInsert'
import { binaryHeapAlgorithm, runBinaryHeap, type BinaryHeapInput } from './binaryHeap'
import { segmentTreeAlgorithm, runSegmentTree, type SegmentTreeInput } from './segmentTree'
import { knapsack01Algorithm, runKnapsack01, type Knapsack01Input } from './knapsack01'
import { lcsAlgorithm, runLCS, type LCSInput } from './lcs'

export {
  dijkstraAlgorithm,
  runDijkstra,
  bfsAlgorithm,
  runBFS,
  topoSortAlgorithm,
  runTopoSort,
  kruskalAlgorithm,
  runKruskal,
  quickSortAlgorithm,
  runQuickSort,
  mergeSortAlgorithm,
  runMergeSort,
  heapSortAlgorithm,
  runHeapSort,
  monotonicStackAlgorithm,
  runMonotonicStack,
  slidingWindowAlgorithm,
  runSlidingWindow,
  binarySearchAlgorithm,
  runBinarySearch,
  kmpAlgorithm,
  runKMP,
  bstInsertAlgorithm,
  runBSTInsert,
  binaryHeapAlgorithm,
  runBinaryHeap,
  segmentTreeAlgorithm,
  runSegmentTree,
  knapsack01Algorithm,
  runKnapsack01,
  lcsAlgorithm,
  runLCS,
}

export type {
  DijkstraInput,
  BFSInput,
  TopoSortInput,
  KruskalInput,
  QuickSortInput,
  MergeSortInput,
  HeapSortInput,
  MonotonicStackInput,
  SlidingWindowInput,
  BinarySearchInput,
  KMPInput,
  BSTInsertInput,
  BinaryHeapInput,
  SegmentTreeInput,
  Knapsack01Input,
  LCSInput,
}

export type AnyAlgorithmDefinition =
  | AlgorithmDefinition<DijkstraInput>
  | AlgorithmDefinition<BFSInput>
  | AlgorithmDefinition<TopoSortInput>
  | AlgorithmDefinition<KruskalInput>
  | AlgorithmDefinition<QuickSortInput>
  | AlgorithmDefinition<MergeSortInput>
  | AlgorithmDefinition<HeapSortInput>
  | AlgorithmDefinition<MonotonicStackInput>
  | AlgorithmDefinition<SlidingWindowInput>
  | AlgorithmDefinition<BinarySearchInput>
  | AlgorithmDefinition<KMPInput>
  | AlgorithmDefinition<BSTInsertInput>
  | AlgorithmDefinition<BinaryHeapInput>
  | AlgorithmDefinition<SegmentTreeInput>
  | AlgorithmDefinition<Knapsack01Input>
  | AlgorithmDefinition<LCSInput>

// Ordered 16-plate flagship catalog across all 5 ACM / CS categories
export const BUILTIN_ALGORITHMS: readonly AnyAlgorithmDefinition[] = [
  // Graphs (4)
  dijkstraAlgorithm,
  bfsAlgorithm,
  topoSortAlgorithm,
  kruskalAlgorithm,
  // Sorting (3)
  quickSortAlgorithm,
  mergeSortAlgorithm,
  heapSortAlgorithm,
  // Linear, Search & Strings (4)
  monotonicStackAlgorithm,
  slidingWindowAlgorithm,
  binarySearchAlgorithm,
  kmpAlgorithm,
  // Trees & Data Structures (3)
  bstInsertAlgorithm,
  binaryHeapAlgorithm,
  segmentTreeAlgorithm,
  // Dynamic Programming (2)
  knapsack01Algorithm,
  lcsAlgorithm,
]

export function getAlgorithmById(id: string): AnyAlgorithmDefinition | undefined {
  return BUILTIN_ALGORITHMS.find((algo) => algo.meta.id === id)
}
