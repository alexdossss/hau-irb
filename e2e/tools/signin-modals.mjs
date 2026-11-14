import { chromium } from '@playwright/test'
const out = process.argv[2]
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1024 } })).newPage()
await page.route('**/auth/v1/recover**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
await page.goto('http://localhost:5173/signin', { waitUntil: 'networkidle' })
await page.fill('#registered-email', 'ana.villanueva@hau.edu.ph')
await page.click('text=Forgot password?')
await page.waitForTimeout(400)
await page.screenshot({ path: `${out}/reset-modal-1440.png` })
await page.click('button:has-text("Send reset link")')
await page.waitForTimeout(600)
await page.screenshot({ path: `${out}/reset-sent-1440.png` })
await browser.close()
