import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const cliEntry = path.resolve(here, '../dist/index.js')
const cliBuilt = existsSync(cliEntry)

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cliEntry, ...args], { encoding: 'utf-8' })
}

describe.skipIf(!cliBuilt)('CLI entry (dist/index.js)', () => {
  it('prints usage and exits 0 for --help', () => {
    const result = runCli(['--help'])
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Usage: algoflow')
    expect(result.stderr).not.toContain('Error')
  })

  it('prints help and exits 0 when called without arguments', () => {
    const result = runCli([])
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Usage: algoflow')
    expect(result.stderr).not.toContain('Error')
  })

  it('prints version and exits 0 for --version', () => {
    const result = runCli(['--version'])
    expect(result.status).toBe(0)
    expect(result.stdout.trim()).toBe('0.1.0')
  })

  it('exits 1 on unknown options', () => {
    const result = runCli(['--definitely-not-an-option'])
    expect(result.status).toBe(1)
  })

  it('passes -o through to subcommands instead of the root -o/--open flag', () => {
    const outFile = path.join(os.tmpdir(), `algoflow-template-${Date.now()}.js`)
    const result = runCli(['exec', '--template', 'bubble', '-o', outFile])
    try {
      expect(result.status).toBe(0)
      expect(existsSync(outFile)).toBe(true)
    } finally {
      rmSync(outFile, { force: true })
    }
  })
})
