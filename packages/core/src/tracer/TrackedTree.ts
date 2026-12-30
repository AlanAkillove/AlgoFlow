import type {
  DisplayText,
  SemanticTone,
  TreeEdgeHighlight,
  TreeNodeState,
  TreeViewState,
} from '../ir/types'
import type { TrackedViewLike } from './Tracer'

export interface TrackedTreeOptions {
  title?: DisplayText
}

export class TrackedTree implements TrackedViewLike {
  readonly id: string
  private readonly kind: 'tree' | 'bst' | 'heap'
  private readonly title?: DisplayText
  private readonly nodes = new Map<string, TreeNodeState>()
  private activeEdges: TreeEdgeHighlight[] = []

  constructor(id: string, kind: 'tree' | 'bst' | 'heap', options: TrackedTreeOptions = {}) {
    this.id = id
    this.kind = kind
    this.title = options.title
  }

  setNode(node: TreeNodeState): void {
    this.nodes.set(node.uid, { ...node })
  }

  removeNode(uid: string): void {
    this.nodes.delete(uid)
  }

  setTone(uid: string, tone: SemanticTone | undefined): void {
    const node = this.nodes.get(uid)
    if (node) node.tone = tone
  }

  setBadge(uid: string, badge: string | undefined): void {
    const node = this.nodes.get(uid)
    if (node) node.badge = badge
  }

  clearTones(): void {
    for (const node of this.nodes.values()) {
      node.tone = undefined
    }
    this.activeEdges = []
  }

  setActiveEdges(edges: TreeEdgeHighlight[]): void {
    this.activeEdges = edges.map((e) => ({ ...e }))
  }

  toSnapshot(): TreeViewState {
    return {
      id: this.id,
      ...(this.title ? { title: this.title } : {}),
      kind: this.kind,
      nodes: Array.from(this.nodes.values()).map((n) => ({ ...n })),
      ...(this.activeEdges.length > 0
        ? { activeEdges: this.activeEdges.map((e) => ({ ...e })) }
        : {}),
    }
  }
}
