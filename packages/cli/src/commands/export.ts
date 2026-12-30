/**
 * Playwright-free export for Trace IR v2:
 * - `--format svg`: Direct pure-Node Monograph / Cyanotype vector SVG export
 * - `--format html`: Self-contained offline single-file interactive HTML player
 */

import fs from 'node:fs'
import path from 'node:path'
import pc from 'picocolors'
import {
  resolveText,
  type ArrayViewState,
  type GraphViewState,
  type MatrixViewState,
  type SemanticTone,
  type TraceDocument,
  type TraceFrame,
} from '@algoflow/core'
import { validateTraceJson } from './validate'

export interface ExportCommandOptions {
  format: 'html' | 'svg'
  output?: string
  theme?: 'light' | 'dark'
  frame?: number
}

const PALETTES = {
  light: {
    bg: '#f8f7f3',
    surface: '#ffffff',
    surface2: '#faf9f5',
    border: '#1f2937',
    borderSubtle: '#cbd5e1',
    ink: '#111827',
    muted: '#525d6c',
    active: '#144d8a',
    activeSoft: '#e8eff7',
    compare: '#b45309',
    compareSoft: '#fef3c7',
    mutate: '#b91c1c',
    mutateSoft: '#fee2e2',
    done: '#166534',
    doneSoft: '#dcfce7',
    aux: '#4338ca',
    auxSoft: '#e0e7ff',
    onAccent: '#ffffff',
  },
  dark: {
    bg: '#0c1826',
    surface: '#112236',
    surface2: '#0e1d2e',
    border: '#496e94',
    borderSubtle: '#264361',
    ink: '#eaf3fc',
    muted: '#8fb0cf',
    active: '#60c5ff',
    activeSoft: '#15344f',
    compare: '#fbbf24',
    compareSoft: '#352c15',
    mutate: '#fb7185',
    mutateSoft: '#3d1c2b',
    done: '#4ade80',
    doneSoft: '#133529',
    aux: '#a5b4fc',
    auxSoft: '#222b52',
    onAccent: '#08121d',
  },
} as const

function esc(s: string | number): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function toneColors(tone: SemanticTone | undefined, pal: (typeof PALETTES)['light' | 'dark']) {
  switch (tone) {
    case 'active': return { stroke: pal.active, fill: pal.activeSoft, text: pal.active }
    case 'compare': return { stroke: pal.compare, fill: pal.compareSoft, text: pal.compare }
    case 'mutate': return { stroke: pal.mutate, fill: pal.mutateSoft, text: pal.mutate }
    case 'done': return { stroke: pal.done, fill: pal.doneSoft, text: pal.done }
    case 'aux': return { stroke: pal.aux, fill: pal.auxSoft, text: pal.aux }
    default: return { stroke: pal.border, fill: pal.surface2, text: pal.ink }
  }
}

export function renderFrameToSvg(
  doc: TraceDocument,
  frame: TraceFrame,
  theme: 'light' | 'dark' = 'light'
): string {
  const pal = PALETTES[theme]
  const W = 820
  const H = 400
  const view = frame.views[0]
  const title = resolveText(doc.meta.title, 'en')
  const callout = resolveText(frame.callout.message, 'en')
  const badge = frame.callout.badge ?? 'STEP'

  let body = ''
  if (view?.kind === 'array') {
    body = renderArraySvg(view, pal, 50, 96, 720, 240)
  } else if (view?.kind === 'graph') {
    body = renderGraphSvg(view, pal, 50, 96, 720, 240)
  } else if (view?.kind === 'matrix') {
    body = renderMatrixSvg(view, pal, 50, 96, 720, 240)
  } else {
    body = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-family="monospace" font-size="14" fill="${pal.muted}">${esc(view?.kind ?? 'view')}</text>`
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}"/>
  <rect x="20" y="18" width="${W - 40}" height="${H - 36}" rx="2" fill="${pal.surface}" stroke="${pal.border}" stroke-width="1.2"/>
  <g stroke="${pal.border}" stroke-width="1" opacity="0.55" fill="none">
    <path d="M 30 40 L 30 28 L 42 28"/><path d="M ${W - 42} 28 L ${W - 30} 28 L ${W - 30} 40"/>
    <path d="M 30 ${H - 40} L 30 ${H - 28} L 42 ${H - 28}"/><path d="M ${W - 42} ${H - 28} L ${W - 30} ${H - 28} L ${W - 30} ${H - 40}"/>
  </g>
  <text x="44" y="50" font-family="Georgia, serif" font-size="19" fill="${pal.ink}">${esc(title)}</text>
  <text x="${W - 44}" y="50" text-anchor="end" font-family="monospace" font-size="11" fill="${pal.muted}">STEP ${frame.index + 1} / ${doc.frames.length}</text>
  <rect x="44" y="62" width="${W - 88}" height="28" rx="2" fill="${pal.surface2}" stroke="${pal.borderSubtle}" stroke-width="1"/>
  <rect x="44" y="62" width="3" height="28" fill="${pal.active}"/>
  <text x="58" y="80" font-family="monospace" font-size="11.5" font-weight="700" fill="${pal.active}">[${esc(badge)}]</text>
  <text x="${68 + badge.length * 7.4}" y="80" font-family="sans-serif" font-size="12" fill="${pal.ink}">${esc(callout)}</text>
  ${body}
</svg>`
}

function renderArraySvg(
  view: ArrayViewState,
  pal: (typeof PALETTES)['light' | 'dark'],
  ox: number,
  oy: number,
  w: number,
  h: number
): string {
  const n = view.items.length
  if (n === 0) return ''
  const gap = 10
  const barW = Math.min(58, (w - gap * (n - 1)) / n)
  const totalW = n * barW + (n - 1) * gap
  const startX = ox + (w - totalW) / 2
  const baseY = oy + h - 22
  const maxVal = Math.max(...view.items.map((i) => (typeof i.value === 'number' ? Math.abs(i.value) : 1)), 1)
  const parts: string[] = [
    `<line x1="${ox}" y1="${baseY}" x2="${ox + w}" y2="${baseY}" stroke="${pal.border}" stroke-width="1.2"/>`,
  ]
  view.items.forEach((it, idx) => {
    const c = toneColors(it.tone, pal)
    const val = typeof it.value === 'number' ? Math.abs(it.value) : 1
    const bh = view.mode === 'bars' ? Math.max(24, Math.round((val / maxVal) * (h - 54))) : 42
    const x = startX + idx * (barW + gap)
    const y = view.mode === 'bars' ? baseY - bh : oy + h / 2 - 21
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh}" rx="2" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5"/>`)
    parts.push(`<text x="${(x + barW / 2).toFixed(1)}" y="${(y + (view.mode === 'bars' ? 18 : 26)).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="${c.text}">${esc(it.value)}</text>`)
    parts.push(`<text x="${(x + barW / 2).toFixed(1)}" y="${(baseY + 15).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="10" fill="${pal.muted}">${esc(it.subLabel ?? idx)}</text>`)
  })
  return parts.join('\n  ')
}

function renderGraphSvg(
  view: GraphViewState,
  pal: (typeof PALETTES)['light' | 'dark'],
  ox: number,
  oy: number,
  w: number,
  h: number
): string {
  const pos = new Map<string, { x: number; y: number }>()
  view.nodes.forEach((n, idx) => {
    const nx = n.x ?? (0.15 + (0.7 * idx) / Math.max(1, view.nodes.length - 1))
    const ny = n.y ?? (idx % 2 === 0 ? 0.35 : 0.68)
    pos.set(n.uid, { x: ox + nx * w, y: oy + ny * h })
  })
  const parts: string[] = []
  for (const e of view.edges) {
    const a = pos.get(e.from)
    const b = pos.get(e.to)
    if (!a || !b) continue
    const c = toneColors(e.tone, pal)
    parts.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${c.stroke}" stroke-width="1.8"/>`)
  }
  for (const n of view.nodes) {
    const p = pos.get(n.uid)!
    const c = toneColors(n.tone, pal)
    parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="19" fill="${pal.surface}" stroke="${c.stroke}" stroke-width="2"/>`)
    parts.push(`<text x="${p.x.toFixed(1)}" y="${(p.y + 4.5).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="${c.text}">${esc(n.label)}</text>`)
  }
  return parts.join('\n  ')
}

function renderMatrixSvg(
  view: MatrixViewState,
  pal: (typeof PALETTES)['light' | 'dark'],
  ox: number,
  oy: number,
  w: number,
  h: number
): string {
  const rows = view.cells.length
  const cols = rows > 0 ? view.cells[0].length : 0
  if (rows === 0 || cols === 0) return ''
  const cellW = Math.min(62, (w - 80) / cols)
  const cellH = Math.min(36, (h - 36) / rows)
  const sx = ox + (w - cols * (cellW + 6)) / 2
  const sy = oy + 20
  const parts: string[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = view.cells[r][c]
      const col = toneColors(cell.tone, pal)
      const x = sx + c * (cellW + 6)
      const y = sy + r * (cellH + 8)
      parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}" rx="2" fill="${col.fill}" stroke="${col.stroke}" stroke-width="1.3"/>`)
      parts.push(`<text x="${(x + cellW / 2).toFixed(1)}" y="${(y + cellH / 2 + 4).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="${col.text}">${esc(cell.value)}</text>`)
    }
  }
  return parts.join('\n  ')
}

export function renderStandaloneHtml(
  doc: TraceDocument,
  theme: 'light' | 'dark' = 'light'
): string {
  const title = resolveText(doc.meta.title, 'en')
  const safeJson = JSON.stringify(doc).replace(/<\/script/gi, '<\\/script')
  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)} — AlgoFlow Offline Plate</title>
<style>
  :root, [data-theme="light"] {
    --bg:#f8f7f3; --surf:#fff; --surf2:#faf9f5; --bd:#1f2937; --ink:#111827; --muted:#525d6c;
    --active:#144d8a; --active-s:#e8eff7; --cmp:#b45309; --cmp-s:#fef3c7; --mut:#b91c1c; --mut-s:#fee2e2;
    --done:#166534; --done-s:#dcfce7; --aux:#4338ca; --aux-s:#e0e7ff; --on:#fff;
  }
  [data-theme="dark"] {
    --bg:#0c1826; --surf:#112236; --surf2:#0e1d2e; --bd:rgba(186,220,255,.32); --ink:#eaf3fc; --muted:#8fb0cf;
    --active:#60c5ff; --active-s:rgba(96,197,255,.16); --cmp:#fbbf24; --cmp-s:rgba(251,191,36,.16); --mut:#fb7185; --mut-s:rgba(251,113,133,.17);
    --done:#4ade80; --done-s:rgba(74,222,128,.15); --aux:#a5b4fc; --aux-s:rgba(165,180,252,.17); --on:#08121d;
  }
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,system-ui,sans-serif;background:var(--bg);color:var(--ink);padding:20px}
  .shell{max-width:1100px;margin:0 auto;border:1px solid var(--bd);background:var(--surf)}
  .top{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--bd)}
  .top h1{font-family:Georgia,serif;font-size:20px;font-weight:400}
  .btn{font-family:monospace;font-size:12px;padding:5px 10px;border:1px solid var(--bd);background:var(--surf2);color:var(--ink);cursor:pointer}
  .btn.pri{background:var(--active);border-color:var(--active);color:var(--on);font-weight:700}
  .grid{display:grid;grid-template-columns:1.5fr 1fr;min-height:420px}
  .stage{padding:16px;border-right:1px solid var(--bd);display:flex;flex-direction:column;gap:12px}
  .callout{padding:9px 12px;border:1px solid var(--bd);border-left:3px solid var(--active);background:var(--surf2);font-size:13px}
  .rail{padding:14px;background:var(--surf2);font-family:monospace;font-size:12px;line-height:1.65;overflow:auto}
  .line{padding:0 8px;border-left:3px solid transparent;white-space:pre}
  .line.on{background:var(--active-s);border-left-color:var(--active)}
  .dock{display:flex;align-items:center;gap:10px;padding:10px 16px;border-top:1px solid var(--bd)}
  input[type=range]{flex:1;accent-color:var(--active)}
  .vars{margin-top:12px;display:flex;flex-wrap:wrap;gap:6px}
  .vchip{padding:4px 8px;border:1px solid var(--bd);background:var(--surf);font-size:11px}
  @media(max-width:860px){.grid{grid-template-columns:1fr}.stage{border-right:none;border-bottom:1px solid var(--bd)}}
</style>
</head>
<body>
<div class="shell">
  <div class="top">
    <h1>${esc(title)}</h1>
    <div style="display:flex;gap:6px">
      <button class="btn" id="themeBtn">Blueprint / Monograph</button>
    </div>
  </div>
  <div class="grid">
    <div class="stage">
      <div class="callout" id="callout"></div>
      <div id="views"></div>
    </div>
    <div class="rail">
      <div id="code"></div>
      <div class="vars" id="vars"></div>
    </div>
  </div>
  <div class="dock">
    <button class="btn" id="prevBtn">◀</button>
    <button class="btn pri" id="playBtn">▶ Play</button>
    <button class="btn" id="nextBtn">▶</button>
    <input type="range" id="scrub" min="0" value="0" />
    <span id="readout" style="font-family:monospace;font-size:12px"></span>
  </div>
</div>
<script>
const DOC = ${safeJson};
let idx = 0, timer = null;
const scrub = document.getElementById('scrub');
scrub.max = Math.max(0, DOC.frames.length - 1);
function txt(t){ return typeof t === 'string' ? t : (t && t.en) || ''; }
function toneVar(t){
  const m = { active:'var(--active)', compare:'var(--cmp)', mutate:'var(--mut)', done:'var(--done)', aux:'var(--aux)' };
  return m[t] || 'var(--bd)';
}
function render(){
  const f = DOC.frames[idx];
  document.getElementById('callout').textContent = (f.callout.badge ? '['+f.callout.badge+'] ' : '') + txt(f.callout.message);
  document.getElementById('readout').textContent = (idx + 1) + ' / ' + DOC.frames.length;
  scrub.value = idx;
  const snip = DOC.sources[0];
  const lines = (snip ? snip.code : '').split('\\n');
  const active = new Set(f.activeLines || (snip && snip.lineMap && f.stepLine ? snip.lineMap[f.stepLine] : []) || []);
  document.getElementById('code').innerHTML = lines.map((l,i) => '<div class="line'+(active.has(i+1)?' on':'')+'">'+(i+1)+'  '+l.replace(/</g,'&lt;')+'</div>').join('');
  document.getElementById('vars').innerHTML = (f.variables || []).map(v => '<span class="vchip">'+v.name+' = '+v.value+'</span>').join('');
  const v = f.views[0];
  if (v && v.kind === 'array') {
    const mx = Math.max(...v.items.map(x => Math.abs(Number(x.value)||1)), 1);
    document.getElementById('views').innerHTML = '<div style="display:flex;align-items:flex-end;gap:8px;height:220px;padding:12px;border:1px solid var(--bd)">' +
      v.items.map((it,i) => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:100%;height:'+Math.max(24,Math.round((Math.abs(Number(it.value)||1)/mx)*170))+'px;border:1.5px solid '+toneVar(it.tone)+';display:flex;align-items:flex-start;justify-content:center;padding-top:4px;font-family:monospace;font-size:12px;font-weight:700">'+it.value+'</div><span style="font-family:monospace;font-size:10px;color:var(--muted)">'+(it.subLabel||i)+'</span></div>').join('') + '</div>';
  } else {
    document.getElementById('views').innerHTML = '<pre style="font-family:monospace;font-size:11px;padding:10px;border:1px solid var(--bd);overflow:auto">'+JSON.stringify(f.views,null,2).replace(/</g,'&lt;')+'</pre>';
  }
}
document.getElementById('prevBtn').onclick = () => { if (idx > 0) { idx--; render(); } };
document.getElementById('nextBtn').onclick = () => { if (idx < DOC.frames.length - 1) { idx++; render(); } };
document.getElementById('playBtn').onclick = () => {
  if (timer) { clearInterval(timer); timer = null; document.getElementById('playBtn').textContent = '▶ Play'; return; }
  document.getElementById('playBtn').textContent = '❚❚ Pause';
  timer = setInterval(() => { if (idx < DOC.frames.length - 1) { idx++; render(); } else { clearInterval(timer); timer = null; document.getElementById('playBtn').textContent = '▶ Play'; } }, 550);
};
scrub.oninput = (e) => { idx = Number(e.target.value); render(); };
document.getElementById('themeBtn').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
};
render();
</script>
</body>
</html>`
}

export function exportCommand(file: string, options: ExportCommandOptions): void {
  const filePath = path.resolve(file)
  if (!fs.existsSync(filePath)) {
    console.error(pc.red(`Error: file not found: ${filePath}`))
    process.exit(1)
  }

  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as TraceDocument
  const check = validateTraceJson(parsed)
  if (!check.valid) {
    console.error(pc.red('Error: input is not a valid Trace IR v2 document.'))
    process.exit(1)
  }

  const theme = options.theme ?? 'light'
  if (options.format === 'svg') {
    const frameIdx = Math.max(0, Math.min(parsed.frames.length - 1, options.frame ?? 0))
    const svg = renderFrameToSvg(parsed, parsed.frames[frameIdx], theme)
    const outPath = path.resolve(options.output ?? filePath.replace(/\.json$/i, `-step${frameIdx + 1}.svg`))
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, svg, 'utf-8')
    console.log(pc.green(`✓ Exported SVG frame ${frameIdx + 1} to ${outPath}`))
  } else {
    const html = renderStandaloneHtml(parsed, theme)
    const outPath = path.resolve(options.output ?? filePath.replace(/\.json$/i, '.html'))
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, html, 'utf-8')
    console.log(pc.green(`✓ Exported standalone offline HTML player to ${outPath}`))
  }
}
