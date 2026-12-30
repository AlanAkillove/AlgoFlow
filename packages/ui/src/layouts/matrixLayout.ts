import type { MatrixViewState, SemanticTone } from '@algoflow/core'

export interface MatrixCellGeometry {
  uid: string
  row: number
  col: number
  value: number | string
  tone: SemanticTone
  x: number
  y: number
  width: number
  height: number
  cx: number
  cy: number
}

export interface MatrixArrowGeometry {
  id: string
  path: string
  label?: string
  labelX: number
  labelY: number
  tone: SemanticTone
}

export interface MatrixSceneLayout {
  width: number
  height: number
  headerColY: number
  headerRowX: number
  colHeaders: Array<{ label: string; x: number }>
  rowHeaders: Array<{ label: string; y: number }>
  cells: MatrixCellGeometry[]
  arrows: MatrixArrowGeometry[]
}

/**
 * Deterministic 2D DP matrix layout with generous inter-row gutters
 * so Bellman state-transition arrows and labels never overlap cell numbers.
 */
export function computeMatrixLayout(
  view: MatrixViewState,
  viewport: { width: number; height: number }
): MatrixSceneLayout {
  const { width, height } = viewport
  const rows = view.cells.length
  const cols = rows > 0 ? view.cells[0].length : 0

  const rowHeaderW = view.rowHeaders && view.rowHeaders.length > 0 ? 124 : 18
  const colHeaderH = view.colHeaders && view.colHeaders.length > 0 ? 28 : 14
  const padRight = 22
  const padBottom = 18

  const colGap = 8
  const hasTransitions = (view.transitions?.length ?? 0) > 0
  const rowGap = hasTransitions ? 28 : 10

  const availW = Math.max(120, width - rowHeaderW - padRight)
  const availH = Math.max(100, height - colHeaderH - padBottom)

  const cellW = cols > 0 ? Math.min(68, Math.max(38, (availW - colGap * (cols - 1)) / cols)) : 48
  const cellH = rows > 0 ? Math.min(40, Math.max(28, (availH - rowGap * (rows - 1)) / rows)) : 34

  const gridW = cols * cellW + Math.max(0, cols - 1) * colGap
  const gridH = rows * cellH + Math.max(0, rows - 1) * rowGap

  const startX = rowHeaderW + Math.max(0, (availW - gridW) / 2)
  const startY = colHeaderH + Math.max(0, (availH - gridH) / 2)

  const cells: MatrixCellGeometry[] = []
  const cellGrid: MatrixCellGeometry[][] = []

  for (let r = 0; r < rows; r++) {
    const rowArr: MatrixCellGeometry[] = []
    for (let c = 0; c < cols; c++) {
      const cell = view.cells[r][c]
      const x = startX + c * (cellW + colGap)
      const y = startY + r * (cellH + rowGap)
      const geom: MatrixCellGeometry = {
        uid: cell.uid,
        row: r,
        col: c,
        value: cell.value,
        tone: cell.tone ?? 'default',
        x,
        y,
        width: cellW,
        height: cellH,
        cx: x + cellW / 2,
        cy: y + cellH / 2,
      }
      cells.push(geom)
      rowArr.push(geom)
    }
    cellGrid.push(rowArr)
  }

  const colHeaders = (view.colHeaders ?? []).map((label, c) => ({
    label,
    x: startX + c * (cellW + colGap) + cellW / 2,
  }))

  const rowHeaders = (view.rowHeaders ?? []).map((label, r) => ({
    label,
    y: startY + r * (cellH + rowGap) + cellH / 2 + 4,
  }))

  const arrows: MatrixArrowGeometry[] = []
  for (const [idx, tr] of (view.transitions ?? []).entries()) {
    const src = cellGrid[tr.from[0]]?.[tr.from[1]]
    const dst = cellGrid[tr.to[0]]?.[tr.to[1]]
    if (!src || !dst) continue

    const sx = src.cx
    const sy = src.y + src.height
    const ex = dst.cx + (src.col === dst.col ? 0 : -6)
    const ey = dst.y - 2

    const gutterY = (sy + ey) / 2
    const path = src.col === dst.col
      ? `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`
      : `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${sx.toFixed(1)} ${(gutterY + 6).toFixed(1)}, ${ex.toFixed(1)} ${(gutterY - 6).toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`

    arrows.push({
      id: `tr-${idx}-${tr.from.join('_')}-${tr.to.join('_')}`,
      path,
      label: tr.label,
      labelX: src.col === dst.col ? sx + 18 : (sx + ex) / 2,
      labelY: gutterY,
      tone: tr.tone ?? 'mutate',
    })
  }

  return {
    width,
    height,
    headerColY: startY - 11,
    headerRowX: startX - 12,
    colHeaders,
    rowHeaders,
    cells,
    arrows,
  }
}
