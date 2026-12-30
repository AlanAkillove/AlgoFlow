import type {
  DisplayText,
  GraphEdgeState,
  GraphNodeState,
  GraphViewState,
  SemanticTone,
} from '../ir/types'
import type { TrackedViewLike } from './Tracer'

export interface TrackedGraphOptions {
  title?: DisplayText
  directed: boolean
  weighted: boolean
  layoutHint?: 'preset' | 'circular' | 'layered' | 'seeded-force'
  seed?: number
  nodes: readonly GraphNodeState[]
  edges: readonly GraphEdgeState[]
}

export class TrackedGraph implements TrackedViewLike {
  readonly id: string
  private readonly title?: DisplayText
  private readonly directed: boolean
  private readonly weighted: boolean
  private readonly layoutHint: 'preset' | 'circular' | 'layered' | 'seeded-force'
  private readonly seed?: number
  private readonly nodes = new Map<string, GraphNodeState & { persistentTone?: SemanticTone }>()
  private readonly edges = new Map<string, GraphEdgeState & { persistentTone?: SemanticTone }>()

  constructor(id: string, options: TrackedGraphOptions) {
    this.id = id
    this.title = options.title
    this.directed = options.directed
    this.weighted = options.weighted
    this.layoutHint = options.layoutHint ?? 'preset'
    this.seed = options.seed

    for (const node of options.nodes) {
      this.nodes.set(node.uid, { ...node })
    }
    for (const edge of options.edges) {
      this.edges.set(edge.uid, { ...edge })
    }
  }

  setNodeTone(uid: string, tone: SemanticTone | undefined, persistent = false): void {
    const node = this.nodes.get(uid)
    if (!node) return
    if (persistent) {
      node.persistentTone = tone
      node.tone = tone
    } else {
      node.tone = tone
    }
  }

  setNodeBadge(uid: string, badge: string | undefined): void {
    const node = this.nodes.get(uid)
    if (node) node.badge = badge
  }

  setEdgeTone(uid: string, tone: SemanticTone | undefined, persistent = false): void {
    const edge = this.edges.get(uid)
    if (!edge) return
    if (persistent) {
      edge.persistentTone = tone
      edge.tone = tone
    } else {
      edge.tone = tone
    }
  }

  clearTransient(): void {
    for (const node of this.nodes.values()) {
      node.tone = node.persistentTone
    }
    for (const edge of this.edges.values()) {
      edge.tone = edge.persistentTone
    }
  }

  toSnapshot(): GraphViewState {
    return {
      id: this.id,
      ...(this.title ? { title: this.title } : {}),
      kind: 'graph',
      directed: this.directed,
      weighted: this.weighted,
      layoutHint: this.layoutHint,
      ...(this.seed !== undefined ? { seed: this.seed } : {}),
      nodes: Array.from(this.nodes.values()).map(({ persistentTone: _p, ...node }) => ({
        ...node,
        ...(node.tone && node.tone !== 'default' ? { tone: node.tone } : {}),
      })),
      edges: Array.from(this.edges.values()).map(({ persistentTone: _p, ...edge }) => ({
        ...edge,
        ...(edge.tone && edge.tone !== 'default' ? { tone: edge.tone } : {}),
      })),
    }
  }
}
