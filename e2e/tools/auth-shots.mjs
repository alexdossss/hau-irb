import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const [, , credsFile, key, outDir, widthArg, ...routes] = process.argv
const creds = JSON.parse(readFileSync(credsFile, 'utf8'))[key]
const width = Number(widthArg)
const heights = { 1440: 1024, 1024: 768, 440: 900 }
mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width, height: heights[width] ?? 900 } })).newPage()
await page.goto('http://localhost:5173/signin', { waitUntil: 'networkidle' })
await page.fill('#registered-email', creds.email)
await page.fill('#password', creds.password)
await page.click('button[type=submit]')
await page.waitForURL(/dashboard/, { timeout: 30000 })
for (const route of routes) {
  await page.goto('http://localhost:5173/' + route.replace(/^\/+/, ''), { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  const name = route.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await page.screenshot({ path: path.join(outDir, `${name}-${width}.png`), fullPage: true })
  console.log(route, width, 'overflow', overflow)
}
await browser.close()
