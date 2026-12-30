/**
 * AlgoFlow v2 — Physics & Interpolation Utilities (TweenDriver)
 */

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function easeOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t))
  return 1 - Math.pow(1 - u, 3)
}

export function easeInOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t))
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
}

/**
 * Parabolic vertical arc for crossing swaps:
 * Δy(p) = direction * amplitude * sin(π * p)
 */
export function swapArcOffset(progress: number, direction: 1 | -1, amplitude = 26): number {
  const p = Math.max(0, Math.min(1, progress))
  return Math.sin(Math.PI * p) * amplitude * direction
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export class TweenDriver {
  private rafId: number | null = null

  animate(
    durationMs: number,
    onProgress: (easedProgress: number, rawProgress: number) => void,
    onComplete?: () => void
  ): void {
    this.cancel()

    if (durationMs <= 0 || prefersReducedMotion() || typeof requestAnimationFrame === 'undefined') {
      onProgress(1, 1)
      onComplete?.()
      return
    }

    const start = performance.now()
    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / durationMs)
      const eased = easeOutCubic(raw)
      onProgress(eased, raw)
      if (raw < 1) {
        this.rafId = requestAnimationFrame(tick)
      } else {
        this.rafId = null
        onComplete?.()
      }
    }

    this.rafId = requestAnimationFrame(tick)
  }

  cancel(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }
}
