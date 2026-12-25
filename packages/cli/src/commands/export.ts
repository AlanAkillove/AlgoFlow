import fs from 'node:fs'
import path from 'node:path'
import pc from 'picocolors'
import { chromium, type Browser, type Page } from 'playwright'

interface ExportOptions {
  output: string
  format: 'pdf' | 'png'
  port: number
}

const MAX_PRESSES_PER_SLIDE = 60

/**
 * Parse the total slide count from the `.page-indicator` text (e.g. "1 / 12").
 */
export function parseTotalSlides(indicatorText: string | null | undefined, fallback = 1): number {
  const match = indicatorText?.match(/(\d+)\s*\/\s*(\d+)/)
  if (match) {
    const total = parseInt(match[2], 10)
    if (total > 0) return total
  }
  return fallback
}

/**
 * Read the current slide number from the `.page-indicator` element.
 */
async function getCurrentSlideNumber(page: Page): Promise<number> {
  const text = await page.evaluate(() => {
    return document.querySelector('.page-indicator')?.textContent ?? ''
  })
  const match = text.match(/(\d+)\s*\/\s*(\d+)/)
  return match ? parseInt(match[1], 10) : 1
}

/**
 * Advance to the target slide, pressing ArrowRight past any v-click steps.
 */
async function goToSlide(page: Page, target: number): Promise<void> {
  for (let press = 0; press < MAX_PRESSES_PER_SLIDE; press++) {
    if ((await getCurrentSlideNumber(page)) >= target) return
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
  }
}

/**
 * Export presentation to PDF or PNG.
 */
export async function exportCommand(file: string, options: ExportOptions): Promise<void> {
  const filePath = path.resolve(file)
  const outputDir = path.resolve(options.output || 'export')
  const format = options.format || 'pdf'
  
  // Check file exists
  if (!fs.existsSync(filePath)) {
    console.error(pc.red(`Error: File not found: ${filePath}`))
    process.exit(1)
  }
  
  console.log(pc.green(`\n📤 Exporting AlgoFlow presentation...\n`))
  console.log(pc.dim(`  Input:  ${filePath}`))
  console.log(pc.dim(`  Output: ${outputDir}`))
  console.log(pc.dim(`  Format: ${format.toUpperCase()}`))
  
  // Find project root
  let projectRoot = path.dirname(filePath)
  while (projectRoot !== path.dirname(projectRoot)) {
    if (fs.existsSync(path.join(projectRoot, 'package.json'))) {
      break
    }
    projectRoot = path.dirname(projectRoot)
  }
  
  // Create output directory
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }
  
  let browser: Browser | null = null
  
  try {
    // Launch browser
    console.log(pc.dim('\n  Launching browser...'))
    browser = await chromium.launch()
    
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    })
    
    const page = await context.newPage()
    
    // Start dev server or use existing
    const port = options.port || 3000
    const relativePath = path.relative(projectRoot, filePath).replace(/\\/g, '/')
    const url = `http://localhost:${port}?file=${encodeURIComponent(relativePath)}&export=${format}`
    
    console.log(pc.dim(`  Opening ${url}...`))
    
    // Navigate to the presentation
    await page.goto(url, { waitUntil: 'networkidle' })
    
    // Wait for slides to load
    await page.waitForSelector('.slide-renderer', { timeout: 30000 })
    await page.waitForTimeout(1000) // Additional wait for animations
    
    // Get total slides from the page indicator, falling back to rendered slide count
    const slideInfo = await page.evaluate(() => {
      const indicator = document.querySelector('.page-indicator')
      return {
        indicatorText: indicator?.textContent ?? null,
        rendererCount: document.querySelectorAll('.slide-renderer').length,
      }
    })
    const totalSlides = parseTotalSlides(slideInfo.indicatorText, slideInfo.rendererCount || 1)
    
    console.log(pc.dim(`  Found ${totalSlides} slide(s)`))
    
    // Export each slide
    for (let i = 0; i < totalSlides; i++) {
      console.log(pc.dim(`  Exporting slide ${i + 1}/${totalSlides}...`))
      
      // Navigate to slide
      if (i > 0) {
        await goToSlide(page, i + 1)
        await page.waitForTimeout(500) // Wait for transition
      }
      
      // Hide navigation for cleaner export
      await page.evaluate(() => {
        const nav = document.querySelector<HTMLElement>('.slide-nav')
        if (nav) nav.style.display = 'none'
      })
      
      const outputPath = path.join(outputDir, `slide-${String(i + 1).padStart(2, '0')}`)
      
      if (format === 'pdf') {
        await page.pdf({
          path: `${outputPath}.pdf`,
          width: '1920px',
          height: '1080px',
          printBackground: true
        })
      } else {
        await page.screenshot({
          path: `${outputPath}.png`,
          fullPage: false
        })
      }
      
      // Restore navigation
      await page.evaluate(() => {
        const nav = document.querySelector<HTMLElement>('.slide-nav')
        if (nav) nav.style.display = ''
      })
    }
    
    console.log(pc.green(`\n✅ Export complete!\n`))
    console.log(pc.dim(`  Files saved to: ${outputDir}\n`))
    
  } catch (err) {
    const message = (err as Error).message
    console.error(pc.red(`\nError during export: ${message}`))
    
    if (message.includes('net::ERR_CONNECTION_REFUSED')) {
      console.log(pc.yellow('\n  Tip: Make sure the dev server is running:'))
      console.log(pc.dim(`    algoflow dev ${file} -p ${options.port || 3000}`))
    }
    if (message.includes("Executable doesn't exist") || message.includes('browserType.launch')) {
      console.log(pc.yellow('\n  Tip: Install the Playwright Chromium browser first:'))
      console.log(pc.dim('    pnpm exec playwright install chromium'))
    }
    
    process.exit(1)
  } finally {
    if (browser) {
      await browser.close()
    }
  }
}
