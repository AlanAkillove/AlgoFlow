/**
 * Zero-Playwright vector SVG exporter.
 * Resolves all Monograph / Cyanotype CSS custom properties (`var(--af-*)`) inline
 * so exported `.svg` plates open with 100% fidelity in browsers, Figma, and GitHub.
 */

export function serializeThemedSvg(svgEl: SVGSVGElement, themeRoot: Element): string {
  const computed = getComputedStyle(themeRoot)
  const clone = svgEl.cloneNode(true) as SVGSVGElement

  // Ensure XML namespaces and clean monograph background rect
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const viewBox = clone.getAttribute('viewBox') ?? '0 0 640 260'
  const [, , vbW, vbH] = viewBox.split(/\s+/).map(Number)
  const bg = computed.getPropertyValue('--af-surface').trim() || '#ffffff'

  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  bgRect.setAttribute('x', '0')
  bgRect.setAttribute('y', '0')
  bgRect.setAttribute('width', String(vbW || 640))
  bgRect.setAttribute('height', String(vbH || 260))
  bgRect.setAttribute('fill', bg)
  clone.insertBefore(bgRect, clone.firstChild)

  let raw = new XMLSerializer().serializeToString(clone)

  // Replace var(--af-*) tokens with exact resolved theme colors/fonts
  raw = raw.replace(/var\((--af-[a-zA-Z0-9-]+)\)/g, (_, varName: string) => {
    const val = computed.getPropertyValue(varName).trim()
    return val || '#111827'
  })

  return `<?xml version="1.0" encoding="UTF-8"?>\n${raw}`
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
