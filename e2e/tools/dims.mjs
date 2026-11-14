import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { readdirSync } from 'node:fs'
import path from 'node:path'
const dir = process.argv[2]
const browser = await chromium.launch()
const page = await (await browser.newContext()).newPage()
for (const f of readdirSync(dir).filter((n) => n.endsWith('.png')).sort((a, b) => parseInt(a) - parseInt(b))) {
  await page.goto(pathToFileURL(path.join(dir, f)).href)
  const d = await page.evaluate(() => { const i = document.querySelector('img'); return `${i.naturalWidth}x${i.naturalHeight}` })
  console.log(f, d)
}
await browser.close()
