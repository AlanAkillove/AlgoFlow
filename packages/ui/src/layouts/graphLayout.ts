import type { GraphViewState, SemanticTone } from '@algoflow/core'

export interface GraphNodeGeometry {
  uid: string
  label: string
  badge?: string
  tone: SemanticTone
  x: number
  y: number
  badgeAbove: boolean
}

export interface GraphEdgeGeometry {
  uid: string
  from: string
  to: string
  weight?: number | string
  tone: SemanticTone
  path: string
  labelX: number
  labelY: number
}

export interface GraphSceneLayout {
  width: number
  height: number
  nodeRadius: number
  nodes: GraphNodeGeometry[]
  edges: GraphEdgeGeometry[]
}

const layoutCache = new Map<string, Map<string, { x: number; y: number }>>()

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function getOrComputeNormalizedPositions(view: GraphViewState): Map<string, { x: number; y: number }> {
  const allPreset = view.nodes.every((n) => typeof n.x === 'number' && typeof n.y === 'number')
  if (allPreset) {
    return new Map(view.nodes.map((n) => [n.uid, { x: n.x!, y: n.y! }]))
  }

  const cacheKey = `${view.layoutHint}:${view.seed ?? 42}:${view.nodes.map((n) => n.uid).join(',')}:${view.edges.map((e) => `${e.from}>${e.to}`).join(',')}`
  const cached = layoutCache.get(cacheKey)
  if (cached) return cached

  const pos = new Map<string, { x: number; y: number }>()
  const n = view.nodes.length

  if (view.layoutHint === 'circular' || n <= 3) {
    view.nodes.forEach((node, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(1, n) - Math.PI / 2
      pos.set(node.uid, {
        x: 0.5 + 0.38 * Math.cos(angle),
        y: 0.5 + 0.36 * Math.sin(angle),
      })
    })
  } else {
    // Deterministic seeded spring-repulsion relaxation (computed ONCE and memoized!)
    const rand = mulberry32(view.seed ?? 1337)
    const pts = view.nodes.map((node, idx) => ({
      uid: node.uid,
      x: node.x ?? 0.2 + 0.6 * ((idx + 0.5) / Math.max(1, n)) + (rand() - 0.5) * 0.08,
      y: node.y ?? 0.2 + 0.6 * rand(),
      vx: 0,
      vy: 0,
    }))
    const ptMap = new Map(pts.map((p) => [p.uid, p]))

    for (let iter = 0; iter < 140; iter++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x
          const dy = pts[i].y - pts[j].y
          const distSq = dx * dx + dy * dy + 0.002
          const force = 0.0035 / distSq
          pts[i].vx += dx * force
          pts[i].vy += dy * force
          pts[j].vx -= dx * force
          pts[j].vy -= dy * force
        }
      }
      for (const e of view.edges) {
        const a = ptMap.get(e.from)
        const b = ptMap.get(e.to)
        if (!a || !b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy) || 0.001
        const spring = (d - 0.28) * 0.06
        a.vx += (dx / d) * spring
        a.vy += (dy / d) * spring
        b.vx -= (dx / d) * spring
        b.vy -= (dy / d) * spring
      }
      for (const p of pts) {
        p.vx = (p.vx + (0.5 - p.x) * 0.015) * 0.82
        p.vy = (p.vy + (0.5 - p.y) * 0.015) * 0.82
        p.x = Math.max(0.08, Math.min(0.92, p.x + p.vx))
        p.y = Math.max(0.14, Math.min(0.86, p.y + p.vy))
      }
    }
    for (const p of pts) {
      pos.set(p.uid, { x: p.x, y: p.y })
    }
  }

  layoutCache.set(cacheKey, pos)
  return pos
}

export function computeGraphLayout(
  view: GraphViewState,
  viewport: { width: number; height: number }
): GraphSceneLayout {
  const { width, height } = viewport
  const nodeRadius = 20
  const padX = 52
  const padY = 48
  const usableW = Math.max(120, width - padX * 2)
  const usableH = Math.max(100, height - padY * 2)

  const normMap = getOrComputeNormalizedPositions(view)
  const nodeMap = new Map<string, GraphNodeGeometry>()

  const nodes: GraphNodeGeometry[] = view.nodes.map((node) => {
    const norm = normMap.get(node.uid) ?? { x: 0.5, y: 0.5 }
    const x = Math.round(padX + norm.x * usableW)
    const y = Math.round(padY + norm.y * usableH)
    const geom: GraphNodeGeometry = {
      uid: node.uid,
      label: node.label,
      badge: node.badge,
      tone: node.tone ?? 'default',
      x,
      y,
      badgeAbove: norm.y < 0.45,
    }
    nodeMap.set(node.uid, geom)
    return geom
  })

  // Detect reverse pairs so bidirectional edges curve gracefully apart
  const edgePairSet = new Set(view.edges.map((e) => `${e.from}->${e.to}`))

  const edges: GraphEdgeGeometry[] = view.edges.map((edge) => {
    const src = nodeMap.get(edge.from)!
    const dst = nodeMap.get(edge.to)!
    const dx = dst.x - src.x
    const dy = dst.y - src.y
    const dist = Math.hypot(dx, dy) || 1
    const ux = dx / dist
    const uy = dy / dist
    const nx = -uy
    const ny = ux

    const hasReverse = edgePairSet.has(`${edge.to}->${edge.from}`)
    // Subtle curve on long horizontal or bidirectional edges for clean Monograph drafting lines
    const curvature = edge.curved || hasReverse ? 22 : dist > usableW * 0.52 ? -22 : 0

    const startOffset = nodeRadius + 4
    const endOffset = view.directed ? nodeRadius + 9 : nodeRadius + 4
    const sx = src.x + ux * startOffset
    const sy = src.y + uy * startOffset
    const ex = dst.x - ux * endOffset
    const ey = dst.y - uy * endOffset

    const mx = (sx + ex) / 2 + nx * curvature
    const my = (sy + ey) / 2 + ny * curvature

    const path = curvature === 0
      ? `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`
      : `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`

    // Midpoint on quadratic Bezier at t = 0.5
    const labelX = 0.25 * sx + 0.5 * mx + 0.25 * ex
    const labelY = 0.25 * sy + 0.5 * my + 0.25 * ey

    return {
      uid: edge.uid,
      from: edge.from,
      to: edge.to,
      weight: edge.weight,
      tone: edge.tone ?? 'default',
      path,
      labelX,
      labelY,
    }
  })

  return { width, height, nodeRadius, nodes, edges }
}
