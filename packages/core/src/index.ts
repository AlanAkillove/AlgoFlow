/**
 * @algoflow/core — Pure TypeScript Engine for AlgoFlow v2
 *
 * Exports:
 * - Trace IR v2 types, JSON Schema Draft-07, structural/semantic validator & helpers
 * - Tracked* zero-double-bookkeeping Tracer SDK
 * - TracePlayer deterministic playback state machine
 * - Built-in ACM flagship algorithm runners
 */

export * from './ir/types'
export { TRACE_V2_SCHEMA } from './ir/schema'
export {
  validateTraceDocument,
  resolveText,
  resolveActiveLines,
  type ValidationIssue,
  type ValidationResult,
} from './ir/validate'

export { Tracer, createTracer, type TracerOptions, type SnapshotOptions, type TrackedViewLike } from './tracer/Tracer'
export { TrackedArray, type TrackedArrayOptions, type ArrayOpSnapshotOptions } from './tracer/TrackedArray'
export { TrackedLinear, type TrackedLinearOptions, type LinearPushOptions } from './tracer/TrackedLinear'
export { TrackedTree, type TrackedTreeOptions } from './tracer/TrackedTree'
export { TrackedGraph, type TrackedGraphOptions } from './tracer/TrackedGraph'
export { TrackedMatrix, type TrackedMatrixOptions } from './tracer/TrackedMatrix'

export {
  TracePlayer,
  type PlayerStatus,
  type PlayerSnapshot,
  type FrameChangeEvent,
  type TimerScheduler,
  type TracePlayerOptions,
} from './player/TracePlayer'

export * from './algorithms/index'
