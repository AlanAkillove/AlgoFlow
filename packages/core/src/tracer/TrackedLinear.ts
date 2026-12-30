import type {
  DisplayText,
  LinearItemState,
  LinearViewState,
  SemanticTone,
} from '../ir/types'
import type { TrackedViewLike } from './Tracer'

export interface TrackedLinearOptions {
  title?: DisplayText
  capacity?: number
}

export interface LinearPushOptions {
  subtitle?: string
  priority?: number
  tone?: SemanticTone
}

export class TrackedLinear<T extends number | string = number> implements TrackedViewLike {
  readonly id: string
  private readonly kind: 'stack' | 'queue' | 'priority-queue'
  private readonly title?: DisplayText
  private readonly capacity?: number
  private readonly items: Array<{
    uid: string
    value: T
    subtitle?: string
    priority?: number
    tone?: SemanticTone
  }> = []
  private uidCounter = 0

  constructor(
    id: string,
    kind: 'stack' | 'queue' | 'priority-queue',
    options: TrackedLinearOptions = {}
  ) {
    this.id = id
    this.kind = kind
    this.title = options.title
    this.capacity = options.capacity
  }

  get size(): number {
    return this.items.length
  }

  isEmpty(): boolean {
    return this.items.length === 0
  }

  push(value: T, opts: LinearPushOptions = {}): string {
    const uid = `${this.id}-el-${this.uidCounter++}`
    this.items.push({
      uid,
      value,
      subtitle: opts.subtitle,
      priority: opts.priority,
      tone: opts.tone ?? 'mutate',
    })
    if (this.kind === 'priority-queue') {
      this.sortByPriority()
    }
    return uid
  }

  pop(): { uid: string; value: T; priority?: number } | undefined {
    const removed = this.items.pop()
    if (!removed) return undefined
    return { uid: removed.uid, value: removed.value, priority: removed.priority }
  }

  shift(): { uid: string; value: T; priority?: number } | undefined {
    const removed = this.items.shift()
    if (!removed) return undefined
    return { uid: removed.uid, value: removed.value, priority: removed.priority }
  }

  peekTop(): { uid: string; value: T; priority?: number } | undefined {
    const top = this.items[this.items.length - 1]
    if (!top) return undefined
    return { uid: top.uid, value: top.value, priority: top.priority }
  }

  peekFront(): { uid: string; value: T; priority?: number } | undefined {
    const front = this.items[0]
    if (!front) return undefined
    return { uid: front.uid, value: front.value, priority: front.priority }
  }

  setToneByUid(uid: string, tone: SemanticTone | undefined): void {
    const found = this.items.find((it) => it.uid === uid)
    if (found) found.tone = tone
  }

  setSubtitleByUid(uid: string, subtitle: string | undefined): void {
    const found = this.items.find((it) => it.uid === uid)
    if (found) found.subtitle = subtitle
  }

  clearTones(): void {
    for (const item of this.items) {
      item.tone = undefined
    }
  }

  toSnapshot(): LinearViewState {
    const items: LinearItemState[] = this.items.map((item) => ({
      uid: item.uid,
      value: item.value,
      ...(item.subtitle ? { subtitle: item.subtitle } : {}),
      ...(item.priority !== undefined ? { priority: item.priority } : {}),
      ...(item.tone && item.tone !== 'default' ? { tone: item.tone } : {}),
    }))

    return {
      id: this.id,
      ...(this.title ? { title: this.title } : {}),
      kind: this.kind,
      items,
      ...(this.capacity !== undefined ? { capacity: this.capacity } : {}),
    }
  }

  private sortByPriority(): void {
    this.items.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
  }
}
