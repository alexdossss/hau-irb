import { chromium } from '@playwright/test'
import { writeFileSync, readFileSync } from 'node:fs'
const [, , src, outDir] = process.argv
const data = 'data:image/png;base64,' + readFileSync(src).toString('base64')
const browser = await chromium.launch()
const page = await browser.newPage()
await page.setContent('<body></body>')
const outputs = await page.evaluate(async ({ url, sizes }) => {
  const img = new Image()
  img.src = url
  await img.decode()
  const cx = 838
  const cy = 772
  const radius = 650
  const result = {}
  for (const size of sizes) {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2, 0, 0, size, size)
    result[size] = canvas.toDataURL('image/png').split(',')[1]
  }
  return result
}, { url: data, sizes: [256, 64] })
writeFileSync(`${outDir}/hau-seal.png`, Buffer.from(outputs[256], 'base64'))
writeFileSync(`${outDir}/favicon.png`, Buffer.from(outputs[64], 'base64'))
await browser.close()
