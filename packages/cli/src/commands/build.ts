import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import pc from 'picocolors'

interface BuildOptions {
  output: string
  base: string
}

const CLI_DIST_DIR = path.dirname(fileURLToPath(import.meta.url))

/**
 * Build a static presentation bundle (HTML + assets + slide Markdown)
 * from a Markdown file, reusing the AlgoFlow web app.
 */
export function buildCommand(file: string, options: BuildOptions): void {
  const filePath = path.resolve(file)
  const outputDir = path.resolve(options.output || 'dist')
  const base = options.base || './'
  
  // Check file exists
  if (!fs.existsSync(filePath)) {
    console.error(pc.red(`Error: File not found: ${filePath}`))
    process.exit(1)
  }
  
  // The app to bundle lives in the AlgoFlow repository that ships this CLI
  const projectRoot = path.resolve(CLI_DIST_DIR, '..', '..', '..')
  const viteBin = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js')
  if (!fs.existsSync(path.join(projectRoot, 'vite.config.ts')) || !fs.existsSync(viteBin)) {
    console.error(pc.red(`Error: AlgoFlow project not found at ${projectRoot}`))
    console.error(pc.dim('Run pnpm install in the AlgoFlow repository first.'))
    process.exit(1)
  }
  
  console.log(pc.green(`\n📦 Building AlgoFlow presentation...\n`))
  console.log(pc.dim(`  Input:  ${filePath}`))
  console.log(pc.dim(`  Output: ${outputDir}`))
  
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algoflow-build-'))
  
  try {
    const result = spawnSync(
      process.execPath,
      [viteBin, 'build', '--outDir', tempDir, '--emptyOutDir', '--base', base],
      {
        cwd: projectRoot,
        env: { ...process.env, ALGOFLOW_APP_BUILD: '1' },
        encoding: 'utf-8',
      }
    )
    
    if (result.error || result.status !== 0) {
      console.error(pc.red('\nError: Failed to build the static bundle'))
      if (result.error) {
        console.error(pc.red(result.error.message))
      }
      if (result.stderr) {
        console.error(result.stderr.trim())
      }
      process.exit(1)
    }
    
    // Copy the built app into the output directory
    fs.mkdirSync(outputDir, { recursive: true })
    fs.cpSync(tempDir, outputDir, { recursive: true })
    
    // Copy the slide next to index.html
    const slideFileName = path.basename(filePath)
    fs.copyFileSync(filePath, path.join(outputDir, slideFileName))
    
    // Point the bundled app at the bundled slide
    const indexPath = path.join(outputDir, 'index.html')
    const html = fs.readFileSync(indexPath, 'utf-8').replace(
      '</head>',
      `  <script>window.__ALGOFLOW_SLIDE__ = ${JSON.stringify(`./${slideFileName}`)}</script>\n  </head>`
    )
    fs.writeFileSync(indexPath, html)
    
    console.log(pc.green(`\n✅ Build complete!\n`))
    console.log(pc.dim(`  Static files written to ${outputDir}`))
    console.log(pc.dim('  Serve the directory with any static file server and open index.html.\n'))
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}
