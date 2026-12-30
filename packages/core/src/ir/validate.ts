import type {
  CodeLanguage,
  DisplayText,
  Locale,
  TraceDocument,
  TraceFrame,
  ViewState,
} from './types'

export interface ValidationIssue {
  path: string
  message: string
}

export interface ValidationResult {
  valid: boolean
  issues: ValidationIssue[]
}

const VALID_TONES = new Set([
  'default',
  'active',
  'compare',
  'mutate',
  'done',
  'aux',
  'muted',
])

const VALID_CATEGORIES = new Set([
  'sorting',
  'linear',
  'tree',
  'graph',
  'dp',
  'custom',
])

function isDisplayText(value: unknown): value is DisplayText {
  if (typeof value === 'string') return true
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>
    return typeof obj.en === 'string' && typeof obj.zh === 'string'
  }
  return false
}

export function resolveText(text: DisplayText | undefined, locale: Locale = 'en'): string {
  if (!text) return ''
  if (typeof text === 'string') return text
  return text[locale] ?? text.en
}

export function resolveActiveLines(
  doc: TraceDocument,
  frame: TraceFrame,
  language: CodeLanguage
): number[] {
  if (frame.stepLine !== undefined) {
    const snippet = doc.sources.find((s) => s.language === language) ?? doc.sources[0]
    const mapped = snippet?.lineMap?.[frame.stepLine]
    if (mapped && mapped.length > 0) {
      return mapped
    }
    return [frame.stepLine]
  }
  return frame.activeLines ?? []
}

function validateView(view: ViewState, path: string, issues: ValidationIssue[]): void {
  if (!view || typeof view !== 'object') {
    issues.push({ path, message: 'View must be an object' })
    return
  }
  if (!view.id || typeof view.id !== 'string') {
    issues.push({ path: `${path}.id`, message: 'View id must be a non-empty string' })
  }

  switch (view.kind) {
    case 'array': {
      if (view.mode !== 'bars' && view.mode !== 'cells') {
        issues.push({ path: `${path}.mode`, message: `Invalid array mode: ${String(view.mode)}` })
      }
      const seenUids = new Set<string>()
      view.items.forEach((item, idx) => {
        if (!item.uid) {
          issues.push({ path: `${path}.items[${idx}].uid`, message: 'Missing uid' })
        } else if (seenUids.has(item.uid)) {
          issues.push({ path: `${path}.items[${idx}].uid`, message: `Duplicate uid "${item.uid}"` })
        } else {
          seenUids.add(item.uid)
        }
        if (item.tone && !VALID_TONES.has(item.tone)) {
          issues.push({ path: `${path}.items[${idx}].tone`, message: `Invalid tone "${item.tone}"` })
        }
      })
      view.pointers?.forEach((ptr, idx) => {
        if (view.items.length > 0 && (ptr.index < 0 || ptr.index >= view.items.length)) {
          issues.push({
            path: `${path}.pointers[${idx}].index`,
            message: `Pointer "${ptr.label}" index ${ptr.index} out of bounds [0..${view.items.length - 1}]`,
          })
        }
      })
      view.ranges?.forEach((rng, idx) => {
        if (rng.from < 0 || rng.to < rng.from || (view.items.length > 0 && rng.to >= view.items.length)) {
          issues.push({
            path: `${path}.ranges[${idx}]`,
            message: `Invalid range [${rng.from}..${rng.to}] for length ${view.items.length}`,
          })
        }
      })
      break
    }

    case 'stack':
    case 'queue':
    case 'priority-queue': {
      const seenUids = new Set<string>()
      view.items.forEach((item, idx) => {
        if (!item.uid) {
          issues.push({ path: `${path}.items[${idx}].uid`, message: 'Missing uid' })
        } else if (seenUids.has(item.uid)) {
          issues.push({ path: `${path}.items[${idx}].uid`, message: `Duplicate uid "${item.uid}"` })
        } else {
          seenUids.add(item.uid)
        }
      })
      break
    }

    case 'tree':
    case 'bst':
    case 'heap': {
      const nodeUids = new Set<string>()
      view.nodes.forEach((node, idx) => {
        if (!node.uid) {
          issues.push({ path: `${path}.nodes[${idx}].uid`, message: 'Missing node uid' })
        } else if (nodeUids.has(node.uid)) {
          issues.push({ path: `${path}.nodes[${idx}].uid`, message: `Duplicate node uid "${node.uid}"` })
        } else {
          nodeUids.add(node.uid)
        }
      })
      view.nodes.forEach((node, idx) => {
        if (node.parentUid !== null && !nodeUids.has(node.parentUid)) {
          issues.push({
            path: `${path}.nodes[${idx}].parentUid`,
            message: `Dangling parentUid "${node.parentUid}"`,
          })
        }
      })
      break
    }

    case 'graph': {
      const nodeUids = new Set<string>()
      view.nodes.forEach((node, idx) => {
        if (!node.uid) {
          issues.push({ path: `${path}.nodes[${idx}].uid`, message: 'Missing node uid' })
        } else if (nodeUids.has(node.uid)) {
          issues.push({ path: `${path}.nodes[${idx}].uid`, message: `Duplicate node uid "${node.uid}"` })
        } else {
          nodeUids.add(node.uid)
        }
      })
      const edgeUids = new Set<string>()
      view.edges.forEach((edge, idx) => {
        if (edgeUids.has(edge.uid)) {
          issues.push({ path: `${path}.edges[${idx}].uid`, message: `Duplicate edge uid "${edge.uid}"` })
        } else {
          edgeUids.add(edge.uid)
        }
        if (!nodeUids.has(edge.from)) {
          issues.push({ path: `${path}.edges[${idx}].from`, message: `Unknown source node "${edge.from}"` })
        }
        if (!nodeUids.has(edge.to)) {
          issues.push({ path: `${path}.edges[${idx}].to`, message: `Unknown target node "${edge.to}"` })
        }
      })
      break
    }

    case 'matrix': {
      const rows = view.cells.length
      const cols = rows > 0 ? view.cells[0].length : 0
      const seenUids = new Set<string>()
      view.cells.forEach((row, r) => {
        if (row.length !== cols) {
          issues.push({
            path: `${path}.cells[${r}]`,
            message: `Matrix row ${r} length ${row.length} does not match expected ${cols}`,
          })
        }
        row.forEach((cell, c) => {
          if (seenUids.has(cell.uid)) {
            issues.push({ path: `${path}.cells[${r}][${c}].uid`, message: `Duplicate cell uid "${cell.uid}"` })
          } else {
            seenUids.add(cell.uid)
          }
        })
      })
      view.transitions?.forEach((tr, idx) => {
        const [fr, fc] = tr.from
        const [trRow, trCol] = tr.to
        if (fr < 0 || fr >= rows || fc < 0 || fc >= cols) {
          issues.push({ path: `${path}.transitions[${idx}].from`, message: `Out-of-bounds cell [${fr},${fc}]` })
        }
        if (trRow < 0 || trRow >= rows || trCol < 0 || trCol >= cols) {
          issues.push({ path: `${path}.transitions[${idx}].to`, message: `Out-of-bounds cell [${trRow},${trCol}]` })
        }
      })
      break
    }

    default:
      issues.push({ path: `${path}.kind`, message: `Unknown view kind` })
  }
}

export function validateTraceDocument(doc: unknown): ValidationResult {
  const issues: ValidationIssue[] = []
  if (!doc || typeof doc !== 'object') {
    return { valid: false, issues: [{ path: '$', message: 'TraceDocument must be an object' }] }
  }

  const candidate = doc as Partial<TraceDocument>
  if (candidate.version !== '2.0') {
    issues.push({ path: '$.version', message: `Expected version "2.0", got ${String(candidate.version)}` })
  }

  if (!candidate.meta || typeof candidate.meta !== 'object') {
    issues.push({ path: '$.meta', message: 'Missing meta object' })
  } else {
    if (!candidate.meta.id) issues.push({ path: '$.meta.id', message: 'Missing meta.id' })
    if (!isDisplayText(candidate.meta.title)) issues.push({ path: '$.meta.title', message: 'Invalid meta.title' })
    if (!VALID_CATEGORIES.has(candidate.meta.category)) {
      issues.push({ path: '$.meta.category', message: `Invalid category "${String(candidate.meta.category)}"` })
    }
  }

  if (!Array.isArray(candidate.sources)) {
    issues.push({ path: '$.sources', message: 'sources must be an array' })
  }

  if (!Array.isArray(candidate.frames) || candidate.frames.length === 0) {
    issues.push({ path: '$.frames', message: 'frames must be a non-empty array' })
  } else {
    candidate.frames.forEach((frame, idx) => {
      const fPath = `$.frames[${idx}]`
      if (frame.index !== idx) {
        issues.push({ path: `${fPath}.index`, message: `Expected frame index ${idx}, got ${frame.index}` })
      }
      if (!frame.callout || !isDisplayText(frame.callout.message)) {
        issues.push({ path: `${fPath}.callout.message`, message: 'Missing or invalid callout message' })
      }
      if (!Array.isArray(frame.views) || frame.views.length === 0) {
        issues.push({ path: `${fPath}.views`, message: 'Frame must include at least one view' })
      } else {
        const viewIds = new Set<string>()
        frame.views.forEach((view, vIdx) => {
          if (viewIds.has(view.id)) {
            issues.push({ path: `${fPath}.views[${vIdx}].id`, message: `Duplicate view id "${view.id}"` })
          } else {
            viewIds.add(view.id)
          }
          validateView(view, `${fPath}.views[${vIdx}]`, issues)
        })
      }
    })
  }

  return { valid: issues.length === 0, issues }
}
