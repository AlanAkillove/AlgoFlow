import type { ArrayViewState, SemanticTone } from '@algoflow/core'

export interface ArrayItemGeometry {
  uid: string
  index: number
  value: number | string
  subLabel?: string
  tone: SemanticTone
  x: number
  y: number
  width: number
  height: number
  cx: number
}

export interface ArrayPointerGeometry {
  id: string
  label: string
  index: number
  tone: SemanticTone
  position: 'top' | 'bottom'
  x: number
  y: number
}

export interface ArrayRangeGeometry {
  id: string
  label?: string
  tone: SemanticTone
  x1: number
  x2: number
  y: number
}

export interface ArraySceneLayout {
  width: number
  height: number
  baselineY: number
  items: ArrayItemGeometry[]
  pointers: ArrayPointerGeometry[]
  ranges: ArrayRangeGeometry[]
}

export function computeArrayLayout(
  view: ArrayViewState,
  viewport: { width: number; height: number }
): ArraySceneLayout {
  const { width, height } = viewport
  const n = view.items.length
  const padX = 28

  if (view.mode === 'cells') {
    const cellGap = 8
    const maxCellW = 54
    const availW = Math.max(80, width - padX * 2)
    const cellW = n > 0 ? Math.min(maxCellW, Math.max(30, (availW - cellGap * (n - 1)) / n)) : 44
    const cellH = 40
    const totalW = n * cellW + Math.max(0, n - 1) * cellGap
    const startX = (width - totalW) / 2
    const cellY = Math.round(height / 2 - cellH / 2) - 2

    const items: ArrayItemGeometry[] = view.items.map((item, index) => {
      const x = startX + index * (cellW + cellGap)
      return {
        uid: item.uid,
        index,
        value: item.value,
        subLabel: item.subLabel,
        tone: item.tone ?? 'default',
        x,
        y: cellY,
        width: cellW,
        height: cellH,
        cx: x + cellW / 2,
      }
    })

    const pointers = computePointerGeometries(view, items, cellY - 23, cellY + cellH + 19)
    const ranges = computeRangeGeometries(view, items, cellY + cellH + 22)

    return {
      width,
      height,
      baselineY: cellY + cellH,
      items,
      pointers,
      ranges,
    }
  }

  // Bar elevation mode
  const topPad = 48
  const bottomPad = 68
  const baselineY = height - bottomPad
  const maxBarH = Math.max(40, baselineY - topPad)
  const gap = n > 14 ? 4 : 10
  const maxBarW = 56
  const availW = Math.max(100, width - padX * 2)
  const barW = n > 0 ? Math.min(maxBarW, Math.max(16, (availW - gap * (n - 1)) / n)) : 40
  const totalW = n * barW + Math.max(0, n - 1) * gap
  const startX = (width - totalW) / 2

  const numericValues = view.items.map((it) => (typeof it.value === 'number' ? Math.abs(it.value) : 1))
  const maxVal = Math.max(...numericValues, 1)

  const items: ArrayItemGeometry[] = view.items.map((item, index) => {
    const raw = typeof item.value === 'number' ? Math.abs(item.value) : 1
    const h = Math.max(24, Math.round((raw / maxVal) * maxBarH))
    const x = startX + index * (barW + gap)
    const y = baselineY - h
    return {
      uid: item.uid,
      index,
      value: item.value,
      subLabel: item.subLabel,
      tone: item.tone ?? 'default',
      x,
      y,
      width: barW,
      height: h,
      cx: x + barW / 2,
    }
  })

  const hasRanges = (view.ranges?.length ?? 0) > 0
  const pointers = computePointerGeometries(view, items, topPad - 34, hasRanges ? baselineY + 38 : baselineY + 24)
  const ranges = computeRangeGeometries(view, items, baselineY + 20)

  return {
    width,
    height,
    baselineY,
    items,
    pointers,
    ranges,
  }
}

function computePointerGeometries(
  view: ArrayViewState,
  items: ArrayItemGeometry[],
  topY: number,
  bottomY: number
): ArrayPointerGeometry[] {
  if (!view.pointers || view.pointers.length === 0 || items.length === 0) return []

  const stackCounts = new Map<string, number>()
  return view.pointers
    .filter((ptr) => ptr.index >= 0 && ptr.index < items.length)
    .map((ptr) => {
      const pos = ptr.position ?? 'top'
      const key = `${pos}:${ptr.index}`
      const level = stackCounts.get(key) ?? 0
      stackCounts.set(key, level + 1)

      const item = items[ptr.index]
      const y = pos === 'top'
        ? Math.min(topY, item.y - 26) - level * 20
        : bottomY + level * 20

      return {
        id: ptr.id,
        label: ptr.label,
        index: ptr.index,
        tone: ptr.tone ?? 'active',
        position: pos,
        x: item.cx,
        y,
      }
    })
}

function computeRangeGeometries(
  view: ArrayViewState,
  items: ArrayItemGeometry[],
  baseY: number
): ArrayRangeGeometry[] {
  if (!view.ranges || view.ranges.length === 0 || items.length === 0) return []

  return view.ranges
    .filter((r) => r.from >= 0 && r.to < items.length && r.from <= r.to)
    .map((r, idx) => ({
      id: r.id,
      label: r.label,
      tone: r.tone ?? 'aux',
      x1: items[r.from].x + 2,
      x2: items[r.to].x + items[r.to].width - 2,
      y: baseY + idx * 20,
    }))
}
