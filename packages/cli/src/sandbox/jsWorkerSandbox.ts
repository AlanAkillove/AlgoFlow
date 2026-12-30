/**
 * Genuine isolated JavaScript sandbox using Node `worker_threads` + `vm.createContext`.
 *
 * Unlike v1's in-process AsyncFunction, synchronous infinite loops (`while (true) {}`)
 * are forcefully terminated via `worker.terminate()` when the timeout expires.
 */

import { Worker } from 'node:worker_threads'
import { readFileSync } from 'node:fs'
import type { TraceDocument } from '@algoflow/core'

export interface SandboxOptions {
  timeoutMs?: number
  maxFrames?: number
}

export interface SandboxResult {
  success: boolean
  trace?: TraceDocument
  logs: string[]
  error?: string
  durationMs: number
}

const DEFAULT_TIMEOUT_MS = 4000
const DEFAULT_MAX_FRAMES = 600

const WORKER_BOOTSTRAP = `
const { parentPort, workerData } = require('node:worker_threads');
const vm = require('node:vm');

const { code, maxFrames, sourceCode } = workerData;

function buildRuntime() {
  const meta = {
    id: 'custom-script',
    title: 'Custom JS Trace',
    category: 'custom',
    complexity: { time: 'O(?)', space: 'O(?)' },
    tags: ['script', 'js'],
  };
  const sources = [{ language: 'typescript', label: 'Script', code: sourceCode }];
  const views = [];
  const frames = [];
  const metrics = {};
  const logs = [];
  let lastVars = new Map();

  function snapshot(opts) {
    if (frames.length >= maxFrames) {
      throw new Error('Maximum frame limit (' + maxFrames + ') exceeded');
    }
    const callout = typeof opts.callout === 'string'
      ? { badge: opts.badge, message: opts.callout, tone: opts.tone }
      : {
          badge: (opts.callout && opts.callout.badge) || opts.badge,
          message: (opts.callout && opts.callout.message) || '',
          tone: (opts.callout && opts.callout.tone) || opts.tone,
        };
    let variables;
    if (opts.variables && typeof opts.variables === 'object') {
      variables = [];
      const nextMap = new Map();
      for (const [k, v] of Object.entries(opts.variables)) {
        if (v === undefined) continue;
        const s = v === null ? 'null' : String(v);
        nextMap.set(k, s);
        const prev = lastVars.get(k);
        variables.push(prev !== undefined && prev !== s ? { name: k, value: s, changed: true } : { name: k, value: s });
      }
      lastVars = nextMap;
    }
    frames.push({
      index: frames.length,
      ...(opts.line !== undefined ? { activeLines: [opts.line] } : {}),
      callout,
      ...(variables && variables.length > 0 ? { variables } : {}),
      ...(Object.keys(metrics).length > 0 ? { metrics: { ...metrics } } : {}),
      ...(opts.motion ? { motion: opts.motion } : {}),
      views: views.map((v) => v.toSnapshot()),
    });
  }

  function createArray(id, initial, options = {}) {
    let counter = 0;
    const items = initial.map((v, idx) => ({
      uid: id + '-item-' + (counter++),
      value: v,
      persistentTone: undefined,
      transientTone: undefined,
      subLabel: options.subLabels ? options.subLabels[idx] : undefined,
    }));
    const pointers = new Map();
    const ranges = new Map();

    const api = {
      id,
      get length() { return items.length; },
      get(i) { return items[i].value; },
      values() { return items.map((it) => it.value); },
      set(i, v, tone = 'mutate') { items[i].value = v; items[i].transientTone = tone; },
      markDone(i) { items[i].persistentTone = 'done'; },
      clearTransient() { for (const it of items) it.transientTone = undefined; },
      setPointer(pid, index, label, tone = 'active', position = 'top') {
        pointers.set(pid, { id: pid, index, label, tone, position });
      },
      removePointer(pid) { pointers.delete(pid); },
      setRange(rid, from, to, label, tone = 'aux') {
        ranges.set(rid, { id: rid, from, to, label, tone });
      },
      compare(i, j, opts) {
        metrics.comparisons = (metrics.comparisons || 0) + 1;
        if (opts) {
          api.clearTransient();
          items[i].transientTone = 'compare';
          items[j].transientTone = 'compare';
          snapshot({
            line: opts.line,
            callout: { badge: opts.badge || 'COMPARE', message: opts.message || ('Compare ' + items[i].value + ' and ' + items[j].value), tone: 'compare' },
            variables: opts.variables,
            motion: { kind: 'glide', durationMs: 360 },
          });
        }
        return items[i].value < items[j].value ? -1 : items[i].value > items[j].value ? 1 : 0;
      },
      swap(i, j, opts) {
        const tmp = items[i]; items[i] = items[j]; items[j] = tmp;
        metrics.swaps = (metrics.swaps || 0) + 1;
        if (opts) {
          api.clearTransient();
          items[i].transientTone = 'mutate';
          items[j].transientTone = 'mutate';
          snapshot({
            line: opts.line,
            callout: { badge: opts.badge || 'SWAP', message: opts.message || ('Swap ' + items[i].value + ' and ' + items[j].value), tone: 'mutate' },
            variables: opts.variables,
            motion: { kind: 'swap-arc', durationMs: 480 },
          });
        }
      },
      toSnapshot() {
        return {
          id,
          ...(options.title ? { title: options.title } : {}),
          kind: 'array',
          mode: options.mode || 'bars',
          items: items.map((it) => {
            const tone = it.transientTone || it.persistentTone;
            return {
              uid: it.uid,
              value: it.value,
              ...(tone && tone !== 'default' ? { tone } : {}),
              ...(it.subLabel ? { subLabel: it.subLabel } : {}),
            };
          }),
          ...(pointers.size > 0 ? { pointers: Array.from(pointers.values()) } : {}),
          ...(ranges.size > 0 ? { ranges: Array.from(ranges.values()) } : {}),
        };
      },
    };
    views.push(api);
    return api;
  }

  function createMatrix(id, opts) {
    const fill = opts.initialValue !== undefined ? opts.initialValue : 0;
    const cells = Array.from({ length: opts.rows }, (_, r) =>
      Array.from({ length: opts.cols }, (_, c) => ({
        uid: id + '-r' + r + '-c' + c,
        value: fill,
        tone: undefined,
      }))
    );
    let transitions = [];
    const api = {
      id,
      get(r, c) { return cells[r][c].value; },
      set(r, c, v, tone = 'mutate') { cells[r][c].value = v; cells[r][c].tone = tone; },
      setTone(r, c, tone) { cells[r][c].tone = tone; },
      clearTransient() {
        for (const row of cells) for (const c of row) c.tone = undefined;
        transitions = [];
      },
      setTransitions(arr) { transitions = arr; },
      toSnapshot() {
        return {
          id,
          ...(opts.title ? { title: opts.title } : {}),
          kind: 'matrix',
          ...(opts.rowHeaders ? { rowHeaders: opts.rowHeaders } : {}),
          ...(opts.colHeaders ? { colHeaders: opts.colHeaders } : {}),
          cells: cells.map((row) => row.map((c) => ({ uid: c.uid, value: c.value, ...(c.tone ? { tone: c.tone } : {}) }))),
          ...(transitions.length > 0 ? { transitions } : {}),
        };
      },
    };
    views.push(api);
    return api;
  }

  const algoflow = {
    setMeta(patch) { Object.assign(meta, patch); },
    array: createArray,
    matrix: createMatrix,
    incrementMetric(name, d = 1) { metrics[name] = (metrics[name] || 0) + d; },
    snapshot,
    log(msg) { logs.push(String(msg)); },
  };

  return {
    algoflow,
    logs,
    build() {
      return { version: '2.0', meta, sources, frames };
    },
  };
}

try {
  const runtime = buildRuntime();
  const sandbox = Object.create(null);
  sandbox.algoflow = runtime.algoflow;
  sandbox.af = runtime.algoflow;
  sandbox.Math = Math;
  sandbox.JSON = JSON;
  sandbox.console = {
    log: (...args) => runtime.algoflow.log(args.map(String).join(' ')),
  };

  const ctx = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  });
  const script = new vm.Script(code, { filename: 'user-trace.js' });
  script.runInContext(ctx);

  parentPort.postMessage({
    success: true,
    trace: runtime.build(),
    logs: runtime.logs,
  });
} catch (err) {
  parentPort.postMessage({
    success: false,
    error: err instanceof Error ? err.message : String(err),
    logs: [],
  });
}
`

export function executeJsTraceScript(
  code: string,
  options: SandboxOptions = {}
): Promise<SandboxResult> {
  const start = Date.now()
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const maxFrames = options.maxFrames ?? DEFAULT_MAX_FRAMES

  return new Promise((resolve) => {
    let settled = false
    const worker = new Worker(WORKER_BOOTSTRAP, {
      eval: true,
      workerData: { code, maxFrames, sourceCode: code },
    })

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      void worker.terminate()
      resolve({
        success: false,
        error: `Script execution timed out after ${timeoutMs}ms (worker terminated)`,
        logs: [],
        durationMs: Date.now() - start,
      })
    }, timeoutMs)

    worker.on('message', (msg: { success: boolean; trace?: TraceDocument; logs?: string[]; error?: string }) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      void worker.terminate()
      resolve({
        success: msg.success,
        trace: msg.trace,
        logs: msg.logs ?? [],
        error: msg.error,
        durationMs: Date.now() - start,
      })
    })

    worker.on('error', (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({
        success: false,
        error: err.message,
        logs: [],
        durationMs: Date.now() - start,
      })
    })
  })
}

export function executeJsTraceFile(
  filePath: string,
  options: SandboxOptions = {}
): Promise<SandboxResult> {
  const code = readFileSync(filePath, 'utf-8')
  return executeJsTraceScript(code, options)
}

export function generateJsBubbleTemplate(): string {
  return `// AlgoFlow v2 JS Trace Script — Zero Double Bookkeeping
algoflow.setMeta({
  id: 'custom-bubble-sort',
  title: 'Bubble Sort (Custom Script)',
  category: 'sorting',
  complexity: { time: 'O(n²)', space: 'O(1)' },
})

const a = algoflow.array('main', [42, 18, 27, 11, 34], {
  title: 'Array · Bar Elevation',
  mode: 'bars',
})

algoflow.snapshot({
  line: 9,
  badge: 'INIT',
  callout: 'Initial array ready for Bubble Sort.',
  variables: { n: a.length },
  motion: { kind: 'instant', durationMs: 0 },
})

for (let i = 0; i < a.length - 1; i++) {
  for (let j = 0; j < a.length - 1 - i; j++) {
    a.setPointer('j', j, 'j', 'compare', 'top')
    if (a.compare(j, j + 1, { line: 23, variables: { i, j } }) > 0) {
      a.swap(j, j + 1, { line: 24, variables: { i, j } })
    }
  }
  a.markDone(a.length - 1 - i)
}
a.markDone(0)
a.clearTransient()
a.removePointer('j')
algoflow.snapshot({
  line: 30,
  badge: 'DONE',
  tone: 'done',
  callout: 'Sorted: [' + a.values().join(', ') + ']',
})
`
}
