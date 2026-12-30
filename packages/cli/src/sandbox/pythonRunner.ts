/**
 * Isolated Python subprocess runner emitting AlgoFlow Trace IR v2 JSON.
 */

import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TraceDocument } from '@algoflow/core'
import type { SandboxOptions, SandboxResult } from './jsWorkerSandbox'

const DEFAULT_TIMEOUT_MS = 5000
const DEFAULT_MAX_FRAMES = 600

const PYTHON_PRELUDE = `
import json, sys

class _TrackedArray:
    def __init__(self, tracer, vid, values, title=None, mode="bars"):
        self._tracer = tracer
        self.id = vid
        self._title = title
        self._mode = mode
        self._items = [
            {"uid": f"{vid}-item-{i}", "value": v, "p_tone": None, "t_tone": None}
            for i, v in enumerate(values)
        ]
        self._pointers = {}

    def __len__(self):
        return len(self._items)

    def get(self, i):
        return self._items[i]["value"]

    def values(self):
        return [it["value"] for it in self._items]

    def set(self, i, v, tone="mutate"):
        self._items[i]["value"] = v
        self._items[i]["t_tone"] = tone

    def mark_done(self, i):
        self._items[i]["p_tone"] = "done"

    def clear_transient(self):
        for it in self._items:
            it["t_tone"] = None

    def set_pointer(self, pid, index, label, tone="active", position="top"):
        self._pointers[pid] = {
            "id": pid, "index": index, "label": label, "tone": tone, "position": position
        }

    def remove_pointer(self, pid):
        self._pointers.pop(pid, None)

    def compare(self, i, j, line=None, message=None, variables=None):
        self._tracer.increment_metric("comparisons", 1)
        if line is not None or message is not None:
            self.clear_transient()
            self._items[i]["t_tone"] = "compare"
            self._items[j]["t_tone"] = "compare"
            msg = message or f"Compare {self._items[i]['value']} and {self._items[j]['value']}"
            self._tracer.snapshot(
                callout={"badge": "COMPARE", "message": msg, "tone": "compare"},
                line=line,
                variables=variables,
                motion={"kind": "glide", "durationMs": 360},
            )
        a, b = self._items[i]["value"], self._items[j]["value"]
        return -1 if a < b else (1 if a > b else 0)

    def swap(self, i, j, line=None, message=None, variables=None):
        self._items[i], self._items[j] = self._items[j], self._items[i]
        self._tracer.increment_metric("swaps", 1)
        if line is not None or message is not None:
            self.clear_transient()
            self._items[i]["t_tone"] = "mutate"
            self._items[j]["t_tone"] = "mutate"
            msg = message or f"Swap {self._items[i]['value']} and {self._items[j]['value']}"
            self._tracer.snapshot(
                callout={"badge": "SWAP", "message": msg, "tone": "mutate"},
                line=line,
                variables=variables,
                motion={"kind": "swap-arc", "durationMs": 480},
            )

    def to_snapshot(self):
        out_items = []
        for it in self._items:
            tone = it["t_tone"] or it["p_tone"]
            entry = {"uid": it["uid"], "value": it["value"]}
            if tone and tone != "default":
                entry["tone"] = tone
            out_items.append(entry)
        view = {"id": self.id, "kind": "array", "mode": self._mode, "items": out_items}
        if self._title:
            view["title"] = self._title
        if self._pointers:
            view["pointers"] = list(self._pointers.values())
        return view


class _AlgoFlowPythonTracer:
    def __init__(self, max_frames, source_code):
        self._max_frames = max_frames
        self._meta = {
            "id": "custom-python-script",
            "title": "Custom Python Trace",
            "category": "custom",
            "complexity": {"time": "O(?)", "space": "O(?)"},
            "tags": ["script", "python"],
        }
        self._sources = [{"language": "python", "label": "Python", "code": source_code}]
        self._views = []
        self._frames = []
        self._metrics = {}
        self._logs = []
        self._last_vars = {}

    def set_meta(self, patch):
        self._meta.update(patch)

    def array(self, vid, values, title=None, mode="bars"):
        arr = _TrackedArray(self, vid, values, title=title, mode=mode)
        self._views.append(arr)
        return arr

    def increment_metric(self, name, delta=1):
        self._metrics[name] = self._metrics.get(name, 0) + delta

    def log(self, msg):
        self._logs.append(str(msg))

    def snapshot(self, callout, badge=None, tone=None, line=None, variables=None, motion=None):
        if len(self._frames) >= self._max_frames:
            raise RuntimeError(f"Maximum frame limit ({self._max_frames}) exceeded")
        if isinstance(callout, str):
            co = {"message": callout}
            if badge: co["badge"] = badge
            if tone: co["tone"] = tone
        else:
            co = dict(callout)
        frame = {
            "index": len(self._frames),
            "callout": co,
            "views": [v.to_snapshot() for v in self._views],
        }
        if line is not None:
            frame["activeLines"] = [int(line)]
        if variables:
            var_list = []
            next_map = {}
            for k, v in variables.items():
                if v is None: continue
                sv = str(v)
                next_map[k] = sv
                entry = {"name": k, "value": sv}
                if k in self._last_vars and self._last_vars[k] != sv:
                    entry["changed"] = True
                var_list.append(entry)
            self._last_vars = next_map
            if var_list:
                frame["variables"] = var_list
        if self._metrics:
            frame["metrics"] = dict(self._metrics)
        if motion:
            frame["motion"] = dict(motion)
        self._frames.append(frame)

    def _build(self):
        return {
            "version": "2.0",
            "meta": self._meta,
            "sources": self._sources,
            "frames": self._frames,
        }
`

function detectPythonCommand(): Promise<string | null> {
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python']
  return new Promise((resolve) => {
    let idx = 0
    const tryNext = () => {
      if (idx >= candidates.length) {
        resolve(null)
        return
      }
      const cmd = candidates[idx++]
      const child = spawn(cmd, ['--version'])
      child.on('error', tryNext)
      child.on('close', (code) => {
        if (code === 0) resolve(cmd)
        else tryNext()
      })
    }
    tryNext()
  })
}

export async function executePythonTraceScript(
  code: string,
  options: SandboxOptions = {}
): Promise<SandboxResult> {
  const start = Date.now()
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const maxFrames = options.maxFrames ?? DEFAULT_MAX_FRAMES

  const pythonCmd = await detectPythonCommand()
  if (!pythonCmd) {
    return {
      success: false,
      error: 'Python 3 executable not found in PATH.',
      logs: [],
      durationMs: Date.now() - start,
    }
  }

  const tempDir = mkdtempSync(join(tmpdir(), 'algoflow-v2-py-'))
  const scriptPath = join(tempDir, 'trace_run.py')

  const fullSource = [
    PYTHON_PRELUDE,
    `algoflow = _AlgoFlowPythonTracer(${maxFrames}, ${JSON.stringify(code)})`,
    `af = algoflow`,
    code,
    `print("__AF_V2_START__")`,
    `print(json.dumps({"trace": algoflow._build(), "logs": algoflow._logs}))`,
    `print("__AF_V2_END__")`,
  ].join('\n')

  writeFileSync(scriptPath, fullSource, 'utf-8')

  try {
    return await new Promise<SandboxResult>((resolve) => {
      const child = spawn(pythonCmd, [scriptPath])
      let stdout = ''
      let stderr = ''
      let timedOut = false

      const timer = setTimeout(() => {
        timedOut = true
        child.kill()
        resolve({
          success: false,
          error: `Python script timed out after ${timeoutMs}ms`,
          logs: [],
          durationMs: Date.now() - start,
        })
      }, timeoutMs)

      child.stdout.on('data', (d) => {
        stdout += d.toString()
      })
      child.stderr.on('data', (d) => {
        stderr += d.toString()
      })

      child.on('close', (exitCode) => {
        clearTimeout(timer)
        if (timedOut) return
        if (exitCode !== 0) {
          resolve({
            success: false,
            error: stderr.trim() || `Python exited with status ${exitCode}`,
            logs: [],
            durationMs: Date.now() - start,
          })
          return
        }

        const match = stdout.match(/__AF_V2_START__\r?\n([\s\S]*?)\r?\n__AF_V2_END__/)
        if (!match) {
          resolve({
            success: false,
            error: 'No valid AlgoFlow v2 trace payload emitted by Python script.',
            logs: [stdout, stderr].filter(Boolean),
            durationMs: Date.now() - start,
          })
          return
        }

        try {
          const parsed = JSON.parse(match[1]) as { trace: TraceDocument; logs: string[] }
          resolve({
            success: true,
            trace: parsed.trace,
            logs: parsed.logs ?? [],
            durationMs: Date.now() - start,
          })
        } catch (err) {
          resolve({
            success: false,
            error: `Failed to parse Python trace JSON: ${(err as Error).message}`,
            logs: [],
            durationMs: Date.now() - start,
          })
        }
      })
    })
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
}

export function executePythonTraceFile(
  filePath: string,
  options: SandboxOptions = {}
): Promise<SandboxResult> {
  const code = readFileSync(filePath, 'utf-8')
  return executePythonTraceScript(code, options)
}

export function generatePythonBubbleTemplate(): string {
  return `# AlgoFlow v2 Python Trace Script — Zero Double Bookkeeping
algoflow.set_meta({
    "id": "custom-py-bubble",
    "title": "Bubble Sort (Python)",
    "category": "sorting",
    "complexity": {"time": "O(n²)", "space": "O(1)"},
})

a = algoflow.array("main", [42, 18, 27, 11, 34], title="Array · Bar Elevation", mode="bars")

algoflow.snapshot("Initial array ready for Bubble Sort.", badge="INIT", tone="active", line=9)

n = len(a)
for i in range(n - 1):
    for j in range(n - 1 - i):
        a.set_pointer("j", j, "j", tone="compare", position="top")
        if a.compare(j, j + 1, line=16, variables={"i": i, "j": j}) > 0:
            a.swap(j, j + 1, line=17, variables={"i": i, "j": j})
    a.mark_done(n - 1 - i)

a.mark_done(0)
a.clear_transient()
a.remove_pointer("j")
algoflow.snapshot(f"Sorted: {a.values()}", badge="DONE", tone="done", line=22)
`
}
