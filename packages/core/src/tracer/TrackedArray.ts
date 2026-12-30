import type {
  ArrayItemState,
  ArrayPointerState,
  ArrayRangeState,
  ArrayViewState,
  DisplayText,
  SemanticTone,
} from '../ir/types'
import type { Tracer, TrackedViewLike } from './Tracer'

export interface TrackedArrayOptions {
  title?: DisplayText
  mode?: 'bars' | 'cells'
  subLabels?: readonly string[]
}

export interface ArrayOpSnapshotOptions {
  stepLine?: number
  badge?: string
  message: DisplayText
  variables?: Record<string, string | number | boolean | null | undefined>
  durationMs?: number
}

interface InternalItem<T extends number | string> {
  uid: string
  value: T
  persistentTone?: SemanticTone
  transientTone?: SemanticTone
  subLabel?: string
}

export class TrackedArray<T extends number | string = number> implements TrackedViewLike {
  readonly id: string
  private readonly title?: DisplayText
  private readonly mode: 'bars' | 'cells'
  private readonly tracer: Tracer
  private readonly items: InternalItem<T>[]
  private readonly pointers = new Map<string, ArrayPointerState>()
  private readonly ranges = new Map<string, ArrayRangeState>()
  private uidCounter = 0

  constructor(
    id: string,
    initialValues: readonly T[],
    tracer: Tracer,
    options: TrackedArrayOptions = {}
  ) {
    this.id = id
    this.title = options.title
    this.mode = options.mode ?? 'bars'
    this.tracer = tracer
    this.items = initialValues.map((value, idx) => ({
      uid: `${id}-item-${this.uidCounter++}`,
      value,
      subLabel: options.subLabels?.[idx],
    }))
  }

  get length(): number {
    return this.items.length
  }

  get(index: number): T {
    this.assertIndex(index)
    return this.items[index].value
  }

  values(): T[] {
    return this.items.map((item) => item.value)
  }

  set(index: number, value: T, tone: SemanticTone = 'mutate'): void {
    this.assertIndex(index)
    this.items[index].value = value
    this.items[index].transientTone = tone
  }

  setPersistentTone(index: number, tone: SemanticTone | undefined): void {
    this.assertIndex(index)
    this.items[index].persistentTone = tone
  }

  setTransientTone(index: number, tone: SemanticTone | undefined): void {
    this.assertIndex(index)
    this.items[index].transientTone = tone
  }

  clearTransient(): void {
    for (const item of this.items) {
      item.transientTone = undefined
    }
  }

  setPointer(
    id: string,
    index: number,
    label: string,
    tone: SemanticTone = 'active',
    position: 'top' | 'bottom' = 'top'
  ): void {
    this.assertIndex(index)
    this.pointers.set(id, { id, label, index, tone, position })
  }

  removePointer(id: string): void {
    this.pointers.delete(id)
  }

  clearPointers(): void {
    this.pointers.clear()
  }

  setRange(
    id: string,
    from: number,
    to: number,
    label?: string,
    tone: SemanticTone = 'aux'
  ): void {
    this.ranges.set(id, { id, from, to, label, tone })
  }

  removeRange(id: string): void {
    this.ranges.delete(id)
  }

  clearRanges(): void {
    this.ranges.clear()
  }

  /**
   * Compare two indices, automatically incrementing `comparisons`
   * and recording a trace frame when `opts` is provided.
   */
  compare(i: number, j: number, opts?: ArrayOpSnapshotOptions): number {
    this.assertIndex(i)
    this.assertIndex(j)
    this.tracer.incrementMetric('comparisons', 1)

    if (opts) {
      this.clearTransient()
      this.items[i].transientTone = 'compare'
      this.items[j].transientTone = 'compare'
      this.tracer.snapshot({
        stepLine: opts.stepLine,
        callout: {
          badge: opts.badge ?? 'COMPARE',
          message: opts.message,
          tone: 'compare',
        },
        variables: opts.variables,
        motion: { kind: 'glide', durationMs: opts.durationMs ?? 360 },
      })
    }

    const a = this.items[i].value
    const b = this.items[j].value
    if (a < b) return -1
    if (a > b) return 1
    return 0
  }

  /**
   * Swap two items (moving their stable `uid` with their value!),
   * automatically incrementing `swaps` and recording a `swap-arc` frame when `opts` is provided.
   */
  swap(i: number, j: number, opts?: ArrayOpSnapshotOptions): void {
    this.assertIndex(i)
    this.assertIndex(j)
    const tmp = this.items[i]
    this.items[i] = this.items[j]
    this.items[j] = tmp
    this.tracer.incrementMetric('swaps', 1)

    if (opts) {
      this.clearTransient()
      this.items[i].transientTone = 'mutate'
      this.items[j].transientTone = 'mutate'
      this.tracer.snapshot({
        stepLine: opts.stepLine,
        callout: {
          badge: opts.badge ?? 'SWAP',
          message: opts.message,
          tone: 'mutate',
        },
        variables: opts.variables,
        motion: { kind: 'swap-arc', durationMs: opts.durationMs ?? 480 },
      })
    }
  }

  toSnapshot(): ArrayViewState {
    const items: ArrayItemState[] = this.items.map((item) => {
      const tone = item.transientTone ?? item.persistentTone
      return {
        uid: item.uid,
        value: item.value,
        ...(tone && tone !== 'default' ? { tone } : {}),
        ...(item.subLabel ? { subLabel: item.subLabel } : {}),
      }
    })

    return {
      id: this.id,
      ...(this.title ? { title: this.title } : {}),
      kind: 'array',
      mode: this.mode,
      items,
      ...(this.pointers.size > 0
        ? { pointers: Array.from(this.pointers.values()).map((p) => ({ ...p })) }
        : {}),
      ...(this.ranges.size > 0
        ? { ranges: Array.from(this.ranges.values()).map((r) => ({ ...r })) }
        : {}),
    }
  }

  private assertIndex(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.items.length) {
      throw new RangeError(`TrackedArray "${this.id}" index ${index} out of bounds [0..${this.items.length - 1}]`)
    }
  }
}
