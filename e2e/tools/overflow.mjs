import { chromium } from '@playwright/test'
const [, , widthArg, ...routes] = process.argv
const width = Number(widthArg)
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage()
for (const route of routes) {
  await page.goto('http://localhost:5173/' + route.replace(/^\/+/, ''), { waitUntil: 'networkidle' })
  const offenders = await page.evaluate((limit) => {
    const out = []
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.right > limit + 1 && r.width > 0) out.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 70)} right=${Math.round(r.right)} w=${Math.round(r.width)}`)
    }
    return out.slice(0, 8)
  }, width)
  console.log(route || '/', width, offenders)
}
await browser.close()
