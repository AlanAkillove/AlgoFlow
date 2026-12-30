import type { AlgorithmDefinition } from '../ir/types'
import { quickSortAlgorithm, runQuickSort, type QuickSortInput } from './quickSort'
import { mergeSortAlgorithm, runMergeSort, type MergeSortInput } from './mergeSort'
import { binarySearchAlgorithm, runBinarySearch, type BinarySearchInput } from './binarySearch'
import {
  monotonicStackAlgorithm,
  runMonotonicStack,
  type MonotonicStackInput,
} from './monotonicStack'
import { bstInsertAlgorithm, runBSTInsert, type BSTInsertInput } from './bstInsert'
import { binaryHeapAlgorithm, runBinaryHeap, type BinaryHeapInput } from './binaryHeap'
import { dijkstraAlgorithm, runDijkstra, type DijkstraInput } from './dijkstra'
import { knapsack01Algorithm, runKnapsack01, type Knapsack01Input } from './knapsack01'

export {
  quickSortAlgorithm,
  runQuickSort,
  mergeSortAlgorithm,
  runMergeSort,
  binarySearchAlgorithm,
  runBinarySearch,
  monotonicStackAlgorithm,
  runMonotonicStack,
  bstInsertAlgorithm,
  runBSTInsert,
  binaryHeapAlgorithm,
  runBinaryHeap,
  dijkstraAlgorithm,
  runDijkstra,
  knapsack01Algorithm,
  runKnapsack01,
}

export type {
  QuickSortInput,
  MergeSortInput,
  BinarySearchInput,
  MonotonicStackInput,
  BSTInsertInput,
  BinaryHeapInput,
  DijkstraInput,
  Knapsack01Input,
}

export type AnyAlgorithmDefinition =
  | AlgorithmDefinition<DijkstraInput>
  | AlgorithmDefinition<QuickSortInput>
  | AlgorithmDefinition<MergeSortInput>
  | AlgorithmDefinition<BinarySearchInput>
  | AlgorithmDefinition<MonotonicStackInput>
  | AlgorithmDefinition<BSTInsertInput>
  | AlgorithmDefinition<BinaryHeapInput>
  | AlgorithmDefinition<Knapsack01Input>

// Ordered flagship catalog for AlgoFlow Studio (8 classic ACM algorithms across all 5 categories)
export const BUILTIN_ALGORITHMS: readonly AnyAlgorithmDefinition[] = [
  dijkstraAlgorithm,
  quickSortAlgorithm,
  mergeSortAlgorithm,
  monotonicStackAlgorithm,
  binarySearchAlgorithm,
  bstInsertAlgorithm,
  binaryHeapAlgorithm,
  knapsack01Algorithm,
]

export function getAlgorithmById(id: string): AnyAlgorithmDefinition | undefined {
  return BUILTIN_ALGORITHMS.find((algo) => algo.meta.id === id)
}
