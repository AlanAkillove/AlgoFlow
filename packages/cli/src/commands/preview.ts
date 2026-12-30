import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pc from 'picocolors'

const CLI_DIR = path.dirname(fileURLToPath(import.meta.url))

export interface PreviewCommandOptions {
  port?: string
  open?: boolean
}

export function previewCommand(options: PreviewCommandOptions): void {
  const port = options.port ?? '3000'
  const repoRoot = path.resolve(CLI_DIR, '..', '..', '..')
  console.log(pc.cyan(`Starting AlgoFlow Studio on http://localhost:${port} ...`))

  const child = spawn(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['exec', 'vite', '--port', port, ...(options.open ? ['--open'] : [])],
    { cwd: repoRoot, stdio: 'inherit' }
  )

  child.on('exit', (code) => {
    process.exit(code ?? 0)
  })
}
