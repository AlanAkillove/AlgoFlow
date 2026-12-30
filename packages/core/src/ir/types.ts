/**
 * AlgoFlow v2 — Snapshot Trace IR Type Definitions
 *
 * Pure TypeScript, zero DOM dependencies.
 * Every visual entity carries a stable `uid` across frames so renderers
 * can interpolate forward, backward, and on arbitrary timeline seeks
 * with full object constancy.
 */

export type Locale = 'en' | 'zh'

export interface LocalizedText {
  en: string
  zh: string
}

export type DisplayText = string | LocalizedText

export type SemanticTone =
  | 'default'
  | 'active'
  | 'compare'
  | 'mutate'
  | 'done'
  | 'aux'
  | 'muted'

export type CodeLanguage = 'cpp' | 'python' | 'typescript' | 'pseudocode'

export type AlgorithmCategory =
  | 'sorting'
  | 'linear'
  | 'tree'
  | 'graph'
  | 'dp'
  | 'custom'

export type AlgorithmDifficulty = 'intro' | 'classic' | 'acm'

export interface SourceSnippet {
  language: CodeLanguage
  label: string
  code: string
  /** Maps logical stepLine numbers to 1-based physical lines in this language. */
  lineMap?: Record<number, number[]>
}

export interface TraceMeta {
  id: string
  title: DisplayText
  subtitle?: DisplayText
  category: AlgorithmCategory
  difficulty?: AlgorithmDifficulty
  complexity: {
    time: string
    space: string
  }
  tags: string[]
  summary?: DisplayText
}

export interface VariableEntry {
  name: string
  value: string
  changed?: boolean
}

export interface CallFrame {
  fn: string
  args: string
  depth: number
}

export type MotionKind = 'instant' | 'glide' | 'swap-arc' | 'pulse' | 'relax-edge'

export interface MotionHint {
  kind: MotionKind
  durationMs?: number
}

export interface FrameCallout {
  badge?: string
  message: DisplayText
  tone?: SemanticTone
}

// ============================================================================
// Five Fundamental Visual Primitives
// ============================================================================

export interface ArrayItemState {
  uid: string
  value: number | string
  tone?: SemanticTone
  subLabel?: string
}

export interface ArrayPointerState {
  id: string
  label: string
  index: number
  position?: 'top' | 'bottom'
  tone?: SemanticTone
}

export interface ArrayRangeState {
  id: string
  from: number
  to: number
  label?: string
  tone?: SemanticTone
}

export interface ArrayViewState {
  id: string
  title?: DisplayText
  kind: 'array'
  mode: 'bars' | 'cells'
  items: ArrayItemState[]
  pointers?: ArrayPointerState[]
  ranges?: ArrayRangeState[]
}

export interface LinearItemState {
  uid: string
  value: number | string
  subtitle?: string
  priority?: number
  tone?: SemanticTone
}

export interface LinearViewState {
  id: string
  title?: DisplayText
  kind: 'stack' | 'queue' | 'priority-queue'
  items: LinearItemState[]
  capacity?: number
}

export interface TreeNodeState {
  uid: string
  parentUid: string | null
  slot?: 'left' | 'right'
  value: number | string
  badge?: string
  tone?: SemanticTone
}

export interface TreeEdgeHighlight {
  from: string
  to: string
  tone?: SemanticTone
}

export interface TreeViewState {
  id: string
  title?: DisplayText
  kind: 'tree' | 'bst' | 'heap'
  nodes: TreeNodeState[]
  activeEdges?: TreeEdgeHighlight[]
}

export interface GraphNodeState {
  uid: string
  label: string
  /** Optional normalized coordinates in [0, 1] for deterministic preset layouts. */
  x?: number
  y?: number
  badge?: string
  tone?: SemanticTone
}

export interface GraphEdgeState {
  uid: string
  from: string
  to: string
  weight?: number | string
  tone?: SemanticTone
  curved?: boolean
}

export interface GraphViewState {
  id: string
  title?: DisplayText
  kind: 'graph'
  directed: boolean
  weighted: boolean
  layoutHint: 'preset' | 'circular' | 'layered' | 'seeded-force'
  seed?: number
  nodes: GraphNodeState[]
  edges: GraphEdgeState[]
}

export interface MatrixCellState {
  uid: string
  value: number | string
  tone?: SemanticTone
}

export interface MatrixTransitionArrow {
  from: [number, number]
  to: [number, number]
  label?: string
  tone?: SemanticTone
}

export interface MatrixViewState {
  id: string
  title?: DisplayText
  kind: 'matrix'
  rowHeaders?: string[]
  colHeaders?: string[]
  cells: MatrixCellState[][]
  transitions?: MatrixTransitionArrow[]
}

export type ViewState =
  | ArrayViewState
  | LinearViewState
  | TreeViewState
  | GraphViewState
  | MatrixViewState

// ============================================================================
// Trace Frame & Document
// ============================================================================

export interface TraceFrame {
  index: number
  stepLine?: number
  activeLines?: number[]
  callout: FrameCallout
  variables?: VariableEntry[]
  callStack?: CallFrame[]
  metrics?: Record<string, number>
  motion?: MotionHint
  views: ViewState[]
}

export interface TraceDocument {
  version: '2.0'
  meta: TraceMeta
  sources: SourceSnippet[]
  inputSummary?: string
  frames: TraceFrame[]
}

// ============================================================================
// Built-in Algorithm Runner Contract
// ============================================================================

export interface AlgorithmPreset<TInput = unknown> {
  id: string
  label: DisplayText
  description?: DisplayText
  input: TInput
}

export interface AlgorithmDefinition<TInput = unknown> {
  meta: TraceMeta
  sources: SourceSnippet[]
  presets: AlgorithmPreset<TInput>[]
  validateInput?: (input: TInput) => string | null
  run: (input: TInput) => TraceDocument
}
