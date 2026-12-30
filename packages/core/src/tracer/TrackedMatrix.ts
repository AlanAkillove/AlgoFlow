import type {
  DisplayText,
  MatrixCellState,
  MatrixTransitionArrow,
  MatrixViewState,
  SemanticTone,
} from '../ir/types'
import type { TrackedViewLike } from './Tracer'

export interface TrackedMatrixOptions {
  title?: DisplayText
  rows: number
  cols: number
  initialValue?: number | string
  rowHeaders?: string[]
  colHeaders?: string[]
}

interface InternalCell {
  uid: string
  value: number | string
  persistentTone?: SemanticTone
  transientTone?: SemanticTone
}

export class TrackedMatrix implements TrackedViewLike {
  readonly id: string
  readonly rows: number
  readonly cols: number
  private readonly title?: DisplayText
  private readonly rowHeaders?: string[]
  private readonly colHeaders?: string[]
  private readonly cells: InternalCell[][]
  private transitions: MatrixTransitionArrow[] = []

  constructor(id: string, options: TrackedMatrixOptions) {
    this.id = id
    this.rows = options.rows
    this.cols = options.cols
    this.title = options.title
    this.rowHeaders = options.rowHeaders ? [...options.rowHeaders] : undefined
    this.colHeaders = options.colHeaders ? [...options.colHeaders] : undefined

    const fill = options.initialValue ?? 0
    this.cells = Array.from({ length: options.rows }, (_, r) =>
      Array.from({ length: options.cols }, (_, c) => ({
        uid: `${id}-r${r}-c${c}`,
        value: fill,
      }))
    )
  }

  get(r: number, c: number): number | string {
    this.assertBounds(r, c)
    return this.cells[r][c].value
  }

  set(r: number, c: number, value: number | string, tone?: SemanticTone): void {
    this.assertBounds(r, c)
    this.cells[r][c].value = value
    if (tone !== undefined) {
      this.cells[r][c].transientTone = tone
    }
  }

  setTone(r: number, c: number, tone: SemanticTone | undefined, persistent = false): void {
    this.assertBounds(r, c)
    if (persistent) {
      this.cells[r][c].persistentTone = tone
    } else {
      this.cells[r][c].transientTone = tone
    }
  }

  clearTransient(): void {
    for (const row of this.cells) {
      for (const cell of row) {
        cell.transientTone = undefined
      }
    }
    this.transitions = []
  }

  setTransitions(arrows: MatrixTransitionArrow[]): void {
    this.transitions = arrows.map((a) => ({
      from: [a.from[0], a.from[1]],
      to: [a.to[0], a.to[1]],
      ...(a.label ? { label: a.label } : {}),
      ...(a.tone ? { tone: a.tone } : {}),
    }))
  }

  toSnapshot(): MatrixViewState {
    const cells: MatrixCellState[][] = this.cells.map((row) =>
      row.map((cell) => {
        const tone = cell.transientTone ?? cell.persistentTone
        return {
          uid: cell.uid,
          value: cell.value,
          ...(tone && tone !== 'default' ? { tone } : {}),
        }
      })
    )

    return {
      id: this.id,
      ...(this.title ? { title: this.title } : {}),
      kind: 'matrix',
      ...(this.rowHeaders ? { rowHeaders: [...this.rowHeaders] } : {}),
      ...(this.colHeaders ? { colHeaders: [...this.colHeaders] } : {}),
      cells,
      ...(this.transitions.length > 0
        ? { transitions: this.transitions.map((t) => ({ ...t })) }
        : {}),
    }
  }

  private assertBounds(r: number, c: number): void {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) {
      throw new RangeError(
        `TrackedMatrix "${this.id}" coordinate [${r},${c}] out of bounds [${this.rows}x${this.cols}]`
      )
    }
  }
}
