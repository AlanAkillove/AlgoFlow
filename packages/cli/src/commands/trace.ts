import fs from 'node:fs'
import path from 'node:path'
import pc from 'picocolors'
import { validateTraceDocument } from '@algoflow/core'
import { executeJsTraceFile, generateJsBubbleTemplate } from '../sandbox/jsWorkerSandbox'
import { executePythonTraceFile, generatePythonBubbleTemplate } from '../sandbox/pythonRunner'

export interface TraceCommandOptions {
  output?: string
  timeout?: number
  template?: string
}

export async function traceCommand(file: string | undefined, options: TraceCommandOptions): Promise<void> {
  if (options.template) {
    const tpl = options.template.toLowerCase()
    const isPy = tpl === 'py' || tpl === 'py-bubble' || tpl === 'python'
    const code = isPy ? generatePythonBubbleTemplate() : generateJsBubbleTemplate()
    const outPath = path.resolve(options.output ?? (isPy ? 'trace-bubble.py' : 'trace-bubble.js'))
    fs.writeFileSync(outPath, code, 'utf-8')
    console.log(pc.green(`Created template script: ${outPath}`))
    return
  }

  if (!file) {
    console.error(pc.red('Error: provide a .js or .py script path, or pass --template js|py'))
    process.exit(1)
  }

  const filePath = path.resolve(file)
  if (!fs.existsSync(filePath)) {
    console.error(pc.red(`Error: file not found: ${filePath}`))
    process.exit(1)
  }

  const ext = path.extname(filePath).toLowerCase()
  const timeoutMs = options.timeout ?? 4000
  const result = ext === '.py'
    ? await executePythonTraceFile(filePath, { timeoutMs })
    : await executeJsTraceFile(filePath, { timeoutMs })

  if (!result.success || !result.trace) {
    console.error(pc.red(`Trace execution failed: ${result.error ?? 'unknown error'}`))
    process.exit(1)
  }

  const check = validateTraceDocument(result.trace)
  if (!check.valid) {
    console.error(pc.red('Generated trace failed Trace IR v2 validation:'))
    for (const issue of check.issues) {
      console.error(pc.yellow(`  ${issue.path}: ${issue.message}`))
    }
    process.exit(1)
  }

  const defaultOut = filePath.replace(/\.[^.]+$/, '.trace.json')
  const outPath = path.resolve(options.output ?? defaultOut)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(result.trace, null, 2), 'utf-8')

  console.log(
    pc.green(
      `✓ Trace IR v2 written to ${outPath} (${result.trace.frames.length} frames, ${result.durationMs}ms)`
    )
  )
}
