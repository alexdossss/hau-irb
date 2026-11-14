import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const [, , outDir, widthArg, ...routes] = process.argv
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const width = Number(widthArg)
const heights = { 1440: 1024, 1024: 768, 440: 900 }

mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width, height: heights[width] ?? 900 } })
const page = await context.newPage()

for (const route of routes) {
  await page.goto(base + '/' + route.replace(/^\/+/, ''), { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const name = route.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'root'
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  await page.screenshot({ path: path.join(outDir, `${name}-${width}.png`), fullPage: true })
  console.log(route, width, 'horizontal overflow px:', overflow)
}

await browser.close()
