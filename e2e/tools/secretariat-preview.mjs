import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const [, , credsFile, outDir, protocolId] = process.argv
const creds = JSON.parse(readFileSync(credsFile, 'utf8')).pi
mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
for (const width of [1440, 1024, 440]) {
  const page = await (await browser.newContext({ viewport: { width, height: width === 1440 ? 1024 : 900 } })).newPage()
  const shot = (name, full = true) => page.screenshot({ path: path.join(outDir, `${name}-${width}.png`), fullPage: full })
  await page.route('**/rest/v1/user_roles*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ role_key: 'irb-secretariat' }]) }))
  await page.goto('http://localhost:5173/signin', { waitUntil: 'networkidle' })
  await page.fill('#registered-email', creds.email)
  await page.fill('#password', creds.password)
  await page.click('button[type=submit]')
  await page.waitForURL(/dashboard/)
  const go = async (route) => { await page.goto('http://localhost:5173/' + route, { waitUntil: 'networkidle' }); await page.waitForTimeout(700) }

  await go(`dashboard/irb-secretariat/applications/${protocolId}`)
  console.log(width, 'L16 overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
  await shot('l16')
  await page.getByRole('button', { name: 'Log and continue to completeness' }).click()
  await page.waitForTimeout(400)
  await shot('l16-modal', false)

  await go(`dashboard/irb-secretariat/completeness/${protocolId}`)
  console.log(width, 'L17 overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
  await shot('l17')
  await page.getByRole('button', { name: 'Confirm complete' }).first().click({ trial: true }).catch(() => {})
  await page.context().close()
}
await browser.close()
