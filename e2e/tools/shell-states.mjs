import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const [, , credsFile, outDir, draftId] = process.argv
const creds = JSON.parse(readFileSync(credsFile, 'utf8')).pi
mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
for (const width of [1440, 440]) {
  const page = await (await browser.newContext({ viewport: { width, height: width === 1440 ? 1024 : 900 } })).newPage()
  const shot = (name) => page.screenshot({ path: path.join(outDir, `${name}-${width}.png`) })
  await page.goto('http://localhost:5173/signin', { waitUntil: 'networkidle' })
  await page.fill('#registered-email', creds.email)
  await page.fill('#password', creds.password)
  await page.click('button[type=submit]')
  await page.waitForURL(/dashboard/)
  await page.waitForLoadState('networkidle')
  if (width === 1440) {
    await page.click('button[aria-label="Account menu"]')
    await page.waitForTimeout(300)
    await shot('menu-account')
    await page.getByRole("button", { name: "Sign out" }).last().click()
    await page.waitForTimeout(300)
    await shot('modal-sign-out')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Download' }).last().click()
    await page.waitForTimeout(300)
    await shot('toast-download-form')
  } else {
    await page.goto(`http://localhost:5173/dashboard/principal-investigator/new-protocol/${draftId}?step=files`, { waitUntil: 'networkidle' })
    await page.click('button:has-text("Submit protocol") >> nth=0')
    await page.waitForTimeout(300)
    await shot('confirm-submit')
    await page.keyboard.press('Escape')
    await page.locator('li:has-text("Study protocol") input[type=file]').first().setInputFiles({ name: 'Big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(11 * 1024 * 1024, 37) })
    await page.waitForTimeout(400)
    await shot('file-too-large')
  }
  await page.context().close()
}
await browser.close()
