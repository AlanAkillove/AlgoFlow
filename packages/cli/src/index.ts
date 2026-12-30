#!/usr/bin/env node

import { Command } from 'commander'
import pc from 'picocolors'
import { traceCommand } from './commands/trace'
import { validateCommand } from './commands/validate'
import { exportCommand } from './commands/export'
import { previewCommand } from './commands/preview'

const program = new Command()

program
  .name('algoflow')
  .description('AlgoFlow v2 CLI — isolated JS/Python tracing, Trace IR v2 validation, and Playwright-free export')
  .version('2.0.0-alpha.1')
  .enablePositionalOptions()

program
  .command('trace [file]')
  .description('Run a JS or Python algorithm script in an isolated sandbox to emit Trace IR v2 JSON')
  .option('-o, --output <path>', 'Output trace JSON path (or template destination)')
  .option('-t, --timeout <ms>', 'Execution timeout in milliseconds', '4000')
  .option('--template <lang>', 'Generate a starter trace script (js or py)')
  .action(async (file: string | undefined, opts: { output?: string; timeout?: string; template?: string }) => {
    await traceCommand(file, {
      output: opts.output,
      timeout: Number(opts.timeout) || 4000,
      template: opts.template,
    })
  })

program
  .command('validate <file>')
  .description('Validate a Trace IR v2 JSON file against JSON Schema Draft-07 and semantic invariants')
  .action((file: string) => {
    validateCommand(file)
  })

program
  .command('export <file>')
  .description('Export a Trace IR v2 JSON file to standalone offline HTML or vector SVG (Playwright-free)')
  .option('-f, --format <format>', 'Output format: html or svg', 'html')
  .option('-o, --output <path>', 'Output file path')
  .option('--theme <theme>', 'Theme: light (Monograph) or dark (Cyanotype)', 'light')
  .option('--frame <index>', '0-based frame index for SVG export', '0')
  .action((file: string, opts: { format: 'html' | 'svg'; output?: string; theme?: 'light' | 'dark'; frame?: string }) => {
    exportCommand(file, {
      format: opts.format,
      output: opts.output,
      theme: opts.theme,
      frame: Number(opts.frame) || 0,
    })
  })

program
  .command('preview')
  .description('Start the local AlgoFlow v2 Monograph & Cyanotype Studio')
  .option('-p, --port <port>', 'Dev server port', '3000')
  .option('--open', 'Open browser automatically', false)
  .action((opts: { port?: string; open?: boolean }) => {
    previewCommand(opts)
  })

program.exitOverride((err) => {
  if (
    err.exitCode === 0 ||
    err.code === 'commander.helpDisplayed' ||
    err.code === 'commander.version' ||
    err.code === 'commander.help'
  ) {
    process.exit(0)
  }
  console.error(pc.red(`Error: ${err.message}`))
  process.exit(1)
})

program.parse()
