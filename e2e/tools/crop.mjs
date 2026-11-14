import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
const [, , src, out, x, y, w, h] = process.argv
const html = path.join(path.dirname(out), '_crop.html')
writeFileSync(html, `<!doctype html><body style="margin:0;background:#000"><img src="${pathToFileURL(src).href}" style="display:block;width:auto;height:auto;max-width:none">`)
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage()
await page.goto(pathToFileURL(html).href)
await page.waitForFunction(() => document.querySelector('img').complete)
await page.screenshot({ path: out, fullPage: true, clip: { x: +x, y: +y, width: +w, height: +h } })
await browser.close()
