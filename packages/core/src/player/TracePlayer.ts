import type { TraceDocument, TraceFrame } from '../ir/types'

export type PlayerStatus = 'idle' | 'playing' | 'paused' | 'ended'

export interface PlayerSnapshot {
  status: PlayerStatus
  frameIndex: number
  totalFrames: number
  speed: number
  canStepBack: boolean
  canStepForward: boolean
}

export interface FrameChangeEvent {
  index: number
  previousIndex: number
  frame: TraceFrame
  previousFrame: TraceFrame
  instant: boolean
}

export interface TimerScheduler {
  setTimeout(fn: () => void, ms: number): unknown
  clearTimeout(handle: unknown): void
}

export interface TracePlayerOptions {
  speed?: number
  defaultFrameMs?: number
  scheduler?: TimerScheduler
}

type PlayerEventMap = {
  frame: FrameChangeEvent
  state: PlayerSnapshot
  complete: { index: number; frame: TraceFrame }
}

const DEFAULT_SCHEDULER: TimerScheduler = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
}

const MIN_SPEED = 0.25
const MAX_SPEED = 4.0

export class TracePlayer {
  private doc: TraceDocument | null = null
  private frameIndex = 0
  private previousIndex = 0
  private status: PlayerStatus = 'idle'
  private speed: number
  private readonly defaultFrameMs: number
  private readonly scheduler: TimerScheduler
  private timerHandle: unknown = null
  private readonly listeners: {
    [K in keyof PlayerEventMap]: Set<(payload: PlayerEventMap[K]) => void>
  } = {
    frame: new Set(),
    state: new Set(),
    complete: new Set(),
  }

  constructor(doc?: TraceDocument, options: TracePlayerOptions = {}) {
    this.speed = this.clampSpeed(options.speed ?? 1)
    this.defaultFrameMs = options.defaultFrameMs ?? 650
    this.scheduler = options.scheduler ?? DEFAULT_SCHEDULER
    if (doc) {
      this.load(doc)
    }
  }

  load(doc: TraceDocument): void {
    this.clearTimer()
    this.doc = doc
    this.frameIndex = 0
    this.previousIndex = 0
    this.status = doc.frames.length <= 1 ? 'ended' : 'idle'
    this.emitState()
    const frame = this.getCurrentFrame()
    if (frame) {
      this.emit('frame', {
        index: 0,
        previousIndex: 0,
        frame,
        previousFrame: frame,
        instant: true,
      })
    }
  }

  get state(): PlayerSnapshot {
    const total = this.doc?.frames.length ?? 0
    return {
      status: this.status,
      frameIndex: this.frameIndex,
      totalFrames: total,
      speed: this.speed,
      canStepBack: this.frameIndex > 0,
      canStepForward: total > 0 && this.frameIndex < total - 1,
    }
  }

  getCurrentFrame(): TraceFrame | null {
    if (!this.doc || this.doc.frames.length === 0) return null
    return this.doc.frames[this.frameIndex] ?? null
  }

  getPreviousFrame(): TraceFrame | null {
    if (!this.doc || this.doc.frames.length === 0) return null
    return this.doc.frames[this.previousIndex] ?? null
  }

  play(): void {
    if (!this.doc || this.doc.frames.length <= 1) return
    if (this.status === 'playing') return

    if (this.frameIndex >= this.doc.frames.length - 1) {
      this.goToIndex(0, true)
    }

    this.status = 'playing'
    this.emitState()
    this.scheduleNextTick()
  }

  pause(): void {
    if (this.status !== 'playing') return
    this.clearTimer()
    this.status = 'paused'
    this.emitState()
  }

  togglePlay(): void {
    if (this.status === 'playing') {
      this.pause()
    } else {
      this.play()
    }
  }

  stepForward(): TraceFrame | null {
    if (!this.doc) return null
    this.clearTimer()
    if (this.frameIndex >= this.doc.frames.length - 1) {
      this.status = 'ended'
      this.emitState()
      return this.getCurrentFrame()
    }
    this.goToIndex(this.frameIndex + 1, false)
    this.status = this.frameIndex === this.doc.frames.length - 1 ? 'ended' : 'paused'
    this.emitState()
    return this.getCurrentFrame()
  }

  stepBackward(): TraceFrame | null {
    if (!this.doc) return null
    this.clearTimer()
    if (this.frameIndex <= 0) {
      return this.getCurrentFrame()
    }
    this.goToIndex(this.frameIndex - 1, false)
    this.status = this.frameIndex === 0 ? 'idle' : 'paused'
    this.emitState()
    return this.getCurrentFrame()
  }

  seek(targetIndex: number, opts: { instant?: boolean } = {}): TraceFrame | null {
    if (!this.doc || this.doc.frames.length === 0) return null
    const clamped = Math.max(0, Math.min(this.doc.frames.length - 1, Math.trunc(targetIndex)))
    const wasPlaying = this.status === 'playing'
    this.clearTimer()

    this.goToIndex(clamped, opts.instant ?? true)

    if (clamped >= this.doc.frames.length - 1) {
      this.status = 'ended'
    } else if (wasPlaying) {
      this.status = 'playing'
      this.scheduleNextTick()
    } else {
      this.status = clamped === 0 ? 'idle' : 'paused'
    }

    this.emitState()
    return this.getCurrentFrame()
  }

  reset(): void {
    this.seek(0, { instant: true })
  }

  setSpeed(nextSpeed: number): void {
    const clamped = this.clampSpeed(nextSpeed)
    if (clamped === this.speed) return
    this.speed = clamped
    if (this.status === 'playing') {
      this.clearTimer()
      this.scheduleNextTick()
    }
    this.emitState()
  }

  on<K extends keyof PlayerEventMap>(
    event: K,
    listener: (payload: PlayerEventMap[K]) => void
  ): () => void {
    this.listeners[event].add(listener)
    return () => this.off(event, listener)
  }

  off<K extends keyof PlayerEventMap>(
    event: K,
    listener: (payload: PlayerEventMap[K]) => void
  ): void {
    this.listeners[event].delete(listener)
  }

  destroy(): void {
    this.clearTimer()
    this.listeners.frame.clear()
    this.listeners.state.clear()
    this.listeners.complete.clear()
    this.doc = null
  }

  private goToIndex(nextIndex: number, instant: boolean): void {
    if (!this.doc) return
    const prevIdx = this.frameIndex
    const prevFrame = this.doc.frames[prevIdx]
    const nextFrame = this.doc.frames[nextIndex]
    this.previousIndex = prevIdx
    this.frameIndex = nextIndex

    this.emit('frame', {
      index: nextIndex,
      previousIndex: prevIdx,
      frame: nextFrame,
      previousFrame: prevFrame,
      instant,
    })
  }

  private scheduleNextTick(): void {
    if (!this.doc || this.status !== 'playing') return
    const current = this.doc.frames[this.frameIndex]
    const baseMs = current?.motion?.durationMs ?? this.defaultFrameMs
    const waitMs = Math.max(90, Math.round(baseMs / this.speed))

    this.timerHandle = this.scheduler.setTimeout(() => {
      this.timerHandle = null
      if (!this.doc || this.status !== 'playing') return

      if (this.frameIndex < this.doc.frames.length - 1) {
        this.goToIndex(this.frameIndex + 1, false)
        if (this.frameIndex >= this.doc.frames.length - 1) {
          this.status = 'ended'
          this.emitState()
          const finalFrame = this.doc.frames[this.frameIndex]
          this.emit('complete', { index: this.frameIndex, frame: finalFrame })
        } else {
          this.emitState()
          this.scheduleNextTick()
        }
      } else {
        this.status = 'ended'
        this.emitState()
      }
    }, waitMs)
  }

  private clearTimer(): void {
    if (this.timerHandle !== null) {
      this.scheduler.clearTimeout(this.timerHandle)
      this.timerHandle = null
    }
  }

  private clampSpeed(v: number): number {
    if (!Number.isFinite(v) || v <= 0) return 1
    return Math.max(MIN_SPEED, Math.min(MAX_SPEED, v))
  }

  private emitState(): void {
    this.emit('state', this.state)
  }

  private emit<K extends keyof PlayerEventMap>(event: K, payload: PlayerEventMap[K]): void {
    this.listeners[event].forEach((fn) => fn(payload))
  }
}
