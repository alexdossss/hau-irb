import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const [, , credsFile, key, fullName, email] = process.argv
const creds = existsSync(credsFile) ? JSON.parse(readFileSync(credsFile, 'utf8')) : {}
creds[key] = creds[key] ?? { email, password: randomBytes(12).toString('base64url') + 'Aa1!' }
writeFileSync(credsFile, JSON.stringify(creds, null, 2))

const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1100 } })).newPage()
await page.goto('http://localhost:5173/signup/registered-email', { waitUntil: 'networkidle' })
await page.fill('#full-name', fullName)
await page.fill('#registered-email', creds[key].email)
await page.fill('#contact-number', '09170000000')
await page.fill('#password', creds[key].password)
await page.fill('#confirm-password', creds[key].password)
await page.check('#privacy-consent')
await page.click('button[type=submit]')
await page.waitForTimeout(6000)
const url = page.url()
const alert = await page.locator('[role=alert], [role=status]').allInnerTexts()
const codeStep = await page.locator('#code').count()
console.log(JSON.stringify({ key, url: url.replace(/^https?:\/\/[^/]+/, ''), alert, codeStep }))
await browser.close()
