import type { SemanticTone, TreeNodeState, TreeViewState } from '@algoflow/core'

export interface TreeNodeGeometry {
  uid: string
  parentUid: string | null
  value: number | string
  badge?: string
  tone: SemanticTone
  x: number
  y: number
  depth: number
}

export interface TreeEdgeGeometry {
  id: string
  fromUid: string
  toUid: string
  x1: number
  y1: number
  x2: number
  y2: number
  tone: SemanticTone
  highlighted: boolean
}

export interface TreeNullSlotGeometry {
  id: string
  parentUid: string
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface TreeSceneLayout {
  width: number
  height: number
  nodeRadius: number
  nodes: TreeNodeGeometry[]
  edges: TreeEdgeGeometry[]
  nullSlots: TreeNullSlotGeometry[]
}

/**
 * Pure-TS deterministic tidy tree layout with explicit binary slot preservation
 * so a single right child in a BST/Heap angles clearly to the right.
 */
export function computeTreeLayout(
  view: TreeViewState,
  viewport: { width: number; height: number }
): TreeSceneLayout {
  const { width, height } = viewport
  const nodeRadius = 18
  if (view.nodes.length === 0) {
    return { width, height, nodeRadius, nodes: [], edges: [], nullSlots: [] }
  }

  const childrenMap = new Map<string, TreeNodeState[]>()
  let root: TreeNodeState | undefined

  for (const node of view.nodes) {
    if (node.parentUid === null) {
      root = node
    } else {
      const list = childrenMap.get(node.parentUid) ?? []
      list.push(node)
      childrenMap.set(node.parentUid, list)
    }
  }
  root = root ?? view.nodes[0]

  const isBinary = view.kind === 'bst' || view.kind === 'heap'
  const rawPos = new Map<string, { x: number; depth: number }>()
  const nullHints: Array<{ parentUid: string; x: number; depth: number }> = []

  let maxDepth = 0

  if (isBinary) {
    // Assign normalized x coordinates inside [0, 1] by recursively halving left/right slots
    const placeBinary = (node: TreeNodeState, left: number, right: number, depth: number) => {
      maxDepth = Math.max(maxDepth, depth)
      const cx = (left + right) / 2
      rawPos.set(node.uid, { x: cx, depth })

      const kids = childrenMap.get(node.uid) ?? []
      const leftChild = kids.find((k) => k.slot === 'left') ?? (kids.length >= 1 && !kids[0].slot ? kids[0] : undefined)
      const rightChild = kids.find((k) => k.slot === 'right') ?? (kids.length >= 2 && !kids[1].slot ? kids[1] : undefined)

      if (leftChild) {
        placeBinary(leftChild, left, cx, depth + 1)
      } else if (rightChild && view.kind === 'bst') {
        nullHints.push({ parentUid: node.uid, x: (left + cx) / 2, depth: depth + 1 })
      }

      if (rightChild) {
        placeBinary(rightChild, cx, right, depth + 1)
      } else if (leftChild && view.kind === 'bst') {
        nullHints.push({ parentUid: node.uid, x: (cx + right) / 2, depth: depth + 1 })
      }
    }
    placeBinary(root, 0, 1, 0)
  } else {
    // General n-ary tidy leaf counter
    let leafCursor = 0
    const placeGeneral = (node: TreeNodeState, depth: number): number => {
      maxDepth = Math.max(maxDepth, depth)
      const kids = childrenMap.get(node.uid) ?? []
      if (kids.length === 0) {
        const x = leafCursor++
        rawPos.set(node.uid, { x, depth })
        return x
      }
      const childXs = kids.map((k) => placeGeneral(k, depth + 1))
      const x = (childXs[0] + childXs[childXs.length - 1]) / 2
      rawPos.set(node.uid, { x, depth })
      return x
    }
    placeGeneral(root, 0)

    const span = Math.max(1, leafCursor - 1)
    for (const [uid, pos] of rawPos.entries()) {
      rawPos.set(uid, { x: leafCursor <= 1 ? 0.5 : pos.x / span, depth: pos.depth })
    }
  }

  const padX = 46
  const padY = 38
  const usableW = Math.max(100, width - padX * 2)
  const usableH = Math.max(60, height - padY * 2)
  const levelH = maxDepth > 0 ? Math.min(72, usableH / maxDepth) : 0
  const startY = maxDepth > 0 ? (height - levelH * maxDepth) / 2 : height / 2

  const nodeMap = new Map<string, TreeNodeGeometry>()
  const nodes: TreeNodeGeometry[] = view.nodes.map((node) => {
    const pos = rawPos.get(node.uid) ?? { x: 0.5, depth: 0 }
    const geom: TreeNodeGeometry = {
      uid: node.uid,
      parentUid: node.parentUid,
      value: node.value,
      badge: node.badge,
      tone: node.tone ?? 'default',
      x: padX + pos.x * usableW,
      y: startY + pos.depth * levelH,
      depth: pos.depth,
    }
    nodeMap.set(node.uid, geom)
    return geom
  })

  const activeEdgeMap = new Map<string, SemanticTone>()
  for (const ae of view.activeEdges ?? []) {
    activeEdgeMap.set(`${ae.from}->${ae.to}`, ae.tone ?? 'active')
  }

  const edges: TreeEdgeGeometry[] = []
  for (const node of nodes) {
    if (node.parentUid) {
      const parent = nodeMap.get(node.parentUid)
      if (parent) {
        const key = `${parent.uid}->${node.uid}`
        const hlTone = activeEdgeMap.get(key)
        edges.push({
          id: `edge-${parent.uid}-${node.uid}`,
          fromUid: parent.uid,
          toUid: node.uid,
          x1: parent.x,
          y1: parent.y,
          x2: node.x,
          y2: node.y,
          tone: hlTone ?? 'default',
          highlighted: hlTone !== undefined,
        })
      }
    }
  }

  const nullSlots: TreeNullSlotGeometry[] = nullHints.map((hint, idx) => {
    const parent = nodeMap.get(hint.parentUid)!
    return {
      id: `null-${hint.parentUid}-${idx}`,
      parentUid: hint.parentUid,
      x1: parent.x,
      y1: parent.y,
      x2: padX + hint.x * usableW,
      y2: startY + hint.depth * levelH,
    }
  })

  return { width, height, nodeRadius, nodes, edges, nullSlots }
}
