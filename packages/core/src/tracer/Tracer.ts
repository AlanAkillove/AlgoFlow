import type {
  CallFrame,
  DisplayText,
  FrameCallout,
  MotionHint,
  SemanticTone,
  SourceSnippet,
  TraceDocument,
  TraceFrame,
  TraceMeta,
  VariableEntry,
  ViewState,
} from '../ir/types'
import { TrackedArray, type TrackedArrayOptions } from './TrackedArray'
import { TrackedLinear, type TrackedLinearOptions } from './TrackedLinear'
import { TrackedTree, type TrackedTreeOptions } from './TrackedTree'
import { TrackedGraph, type TrackedGraphOptions } from './TrackedGraph'
import { TrackedMatrix, type TrackedMatrixOptions } from './TrackedMatrix'

export interface TrackedViewLike {
  readonly id: string
  toSnapshot(): ViewState
}

export interface TracerOptions {
  meta: TraceMeta
  sources: SourceSnippet[]
  inputSummary?: string
}

export interface SnapshotOptions {
  stepLine?: number
  activeLines?: number[]
  callout: FrameCallout | DisplayText
  badge?: string
  tone?: SemanticTone
  variables?: Record<string, string | number | boolean | null | undefined>
  motion?: MotionHint
}

export class Tracer {
  private readonly meta: TraceMeta
  private readonly sources: SourceSnippet[]
  private inputSummary?: string
  private readonly views: TrackedViewLike[] = []
  private readonly frames: TraceFrame[] = []
  private readonly callStack: CallFrame[] = []
  private readonly metrics: Record<string, number> = {}
  private lastVariables = new Map<string, string>()

  constructor(options: TracerOptions) {
    this.meta = options.meta
    this.sources = options.sources
    this.inputSummary = options.inputSummary
  }

  setInputSummary(summary: string): void {
    this.inputSummary = summary
  }

  registerView<T extends TrackedViewLike>(view: T): T {
    if (this.views.some((v) => v.id === view.id)) {
      throw new Error(`Duplicate view id "${view.id}" in Tracer`)
    }
    this.views.push(view)
    return view
  }

  array<T extends number | string = number>(
    id: string,
    initialValues: readonly T[],
    options: TrackedArrayOptions = {}
  ): TrackedArray<T> {
    return this.registerView(new TrackedArray<T>(id, initialValues, this, options))
  }

  linear<T extends number | string = number>(
    id: string,
    kind: 'stack' | 'queue' | 'priority-queue',
    options: TrackedLinearOptions = {}
  ): TrackedLinear<T> {
    return this.registerView(new TrackedLinear<T>(id, kind, options))
  }

  tree(id: string, kind: 'tree' | 'bst' | 'heap', options: TrackedTreeOptions = {}): TrackedTree {
    return this.registerView(new TrackedTree(id, kind, options))
  }

  graph(id: string, options: TrackedGraphOptions): TrackedGraph {
    return this.registerView(new TrackedGraph(id, options))
  }

  matrix(id: string, options: TrackedMatrixOptions): TrackedMatrix {
    return this.registerView(new TrackedMatrix(id, options))
  }

  incrementMetric(name: string, delta = 1): number {
    this.metrics[name] = (this.metrics[name] ?? 0) + delta
    return this.metrics[name]
  }

  setMetric(name: string, value: number): void {
    this.metrics[name] = value
  }

  getMetric(name: string): number {
    return this.metrics[name] ?? 0
  }

  pushCall(fn: string, args: string): void {
    this.callStack.push({ fn, args, depth: this.callStack.length })
  }

  popCall(): void {
    this.callStack.pop()
  }

  snapshot(options: SnapshotOptions): TraceFrame {
    const callout: FrameCallout =
      typeof options.callout === 'object' && 'message' in options.callout
        ? {
            badge: options.callout.badge ?? options.badge,
            message: options.callout.message,
            tone: options.callout.tone ?? options.tone,
          }
        : {
            badge: options.badge,
            message: options.callout,
            tone: options.tone,
          }

    let variables: VariableEntry[] | undefined
    if (options.variables) {
      variables = []
      const nextMap = new Map<string, string>()
      for (const [name, rawVal] of Object.entries(options.variables)) {
        if (rawVal === undefined) continue
        const strVal = rawVal === null ? 'null' : String(rawVal)
        nextMap.set(name, strVal)
        const prevVal = this.lastVariables.get(name)
        const changed = prevVal !== undefined && prevVal !== strVal
        variables.push({ name, value: strVal, ...(changed ? { changed: true } : {}) })
      }
      this.lastVariables = nextMap
    }

    const frame: TraceFrame = {
      index: this.frames.length,
      ...(options.stepLine !== undefined ? { stepLine: options.stepLine } : {}),
      ...(options.activeLines ? { activeLines: [...options.activeLines] } : {}),
      callout,
      ...(variables && variables.length > 0 ? { variables } : {}),
      ...(this.callStack.length > 0
        ? { callStack: this.callStack.map((c) => ({ ...c })) }
        : {}),
      ...(Object.keys(this.metrics).length > 0 ? { metrics: { ...this.metrics } } : {}),
      ...(options.motion ? { motion: { ...options.motion } } : {}),
      views: this.views.map((v) => v.toSnapshot()),
    }

    this.frames.push(frame)
    return frame
  }

  build(): TraceDocument {
    return {
      version: '2.0',
      meta: this.meta,
      sources: this.sources,
      ...(this.inputSummary ? { inputSummary: this.inputSummary } : {}),
      frames: this.frames,
    }
  }
}

export function createTracer(options: TracerOptions): Tracer {
  return new Tracer(options)
}
