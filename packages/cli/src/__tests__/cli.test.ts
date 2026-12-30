import { describe, it, expect } from 'vitest'
import { dijkstraAlgorithm, runDijkstra, type ArrayViewState } from '@algoflow/core'
import {
  executeJsTraceScript,
  generateJsBubbleTemplate,
} from '../sandbox/jsWorkerSandbox'
import {
  executePythonTraceScript,
  generatePythonBubbleTemplate,
} from '../sandbox/pythonRunner'
import { validateTraceJson } from '../commands/validate'
import { renderFrameToSvg, renderStandaloneHtml } from '../commands/export'

describe('@algoflow/cli — Worker Sandbox, Python v2 Tracer & Playwright-Free Exporters', () => {
  it('executes the JS bubble-sort template in worker_threads and produces valid sorted Trace IR v2', async () => {
    const res = await executeJsTraceScript(generateJsBubbleTemplate(), { timeoutMs: 4000 })
    expect(res.success).toBe(true)
    expect(res.trace).toBeDefined()

    const validation = validateTraceJson(res.trace)
    expect(validation.errors).toEqual([])
    expect(validation.valid).toBe(true)

    const lastFrame = res.trace!.frames[res.trace!.frames.length - 1]
    const view = lastFrame.views[0] as ArrayViewState
    expect(view.items.map((it) => it.value)).toEqual([11, 18, 27, 34, 42])
  })

  it('forcefully terminates synchronous infinite loops in JS worker sandbox', async () => {
    const res = await executeJsTraceScript('while (true) {}', { timeoutMs: 250 })
    expect(res.success).toBe(false)
    expect(res.error).toContain('timed out')
    expect(res.durationMs).toBeLessThan(2000)
  })

  it('isolates host globals (process / require unavailable) inside JS sandbox', async () => {
    const res = await executeJsTraceScript(
      `
      const a = algoflow.array('a', [1]);
      algoflow.snapshot({
        callout: typeof process + ':' + typeof require,
      });
      `,
      { timeoutMs: 2000 }
    )
    expect(res.success).toBe(true)
    expect(res.trace?.frames[0].callout.message).toBe('undefined:undefined')
  })

  it('executes the Python v2 bubble-sort template and emits valid sorted Trace IR v2', async () => {
    const res = await executePythonTraceScript(generatePythonBubbleTemplate(), { timeoutMs: 5000 })
    if (!res.success && res.error?.includes('not found')) {
      // Skip cleanly in environments without Python installed
      return
    }
    expect(res.success).toBe(true)
    expect(res.trace).toBeDefined()

    const validation = validateTraceJson(res.trace)
    expect(validation.errors).toEqual([])
    expect(validation.valid).toBe(true)

    const lastFrame = res.trace!.frames[res.trace!.frames.length - 1]
    const view = lastFrame.views[0] as ArrayViewState
    expect(view.items.map((it) => it.value)).toEqual([11, 18, 27, 34, 42])
  })

  it('exports Monograph Light & Cyanotype Dark SVG and standalone offline HTML without Playwright', () => {
    const doc = runDijkstra(dijkstraAlgorithm.presets[0].input)
    const svgLight = renderFrameToSvg(doc, doc.frames[0], 'light')
    const svgDark = renderFrameToSvg(doc, doc.frames[0], 'dark')
    expect(svgLight).toContain('<svg xmlns="http://www.w3.org/2000/svg"')
    expect(svgLight).toContain('#f8f7f3')
    expect(svgDark).toContain('#0c1826')

    const html = renderStandaloneHtml(doc, 'dark')
    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('data-theme="dark"')
    expect(html).toContain('"version":"2.0"')
  })
})
