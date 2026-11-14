import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { writePaddedPdf, writeTestPdf } from './test-files.mjs'

const [, , credsFile, outDir, protocolId, filesDir] = process.argv
const creds = JSON.parse(readFileSync(credsFile, 'utf8')).pi
mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1024 } })
const page = await context.newPage()
const shot = (name) => page.screenshot({ path: path.join(outDir, `${name}-1440.png`), fullPage: false })

await page.goto('http://localhost:5173/signin', { waitUntil: 'networkidle' })
await page.fill('#registered-email', creds.email)
await page.fill('#password', creds.password)
await page.click('button[type=submit]')
await page.waitForURL(/dashboard/, { timeout: 30000 })
await page.goto(`http://localhost:5173/dashboard/principal-investigator/new-protocol/${protocolId}?step=files`, { waitUntil: 'networkidle' })
await shot('l07-empty')

await page.click('button:has-text("Submit protocol") >> nth=0')
await page.waitForTimeout(400)
await shot('l07-missing-files')
await page.click('[role=dialog] button:has-text("Go to files")')

const big = writePaddedPdf(filesDir, 'Data_Collection_Tool.pdf', 10.8)
await page.locator('li:has-text("Study protocol") input[type=file]').first().setInputFiles(big)
await page.waitForTimeout(500)
await shot('l07-file-too-large')
await page.click('[role=dialog] button:has-text("Choose another file")').catch(() => {})
await page.keyboard.press('Escape')

const labels = [
  ['Registration and Application Form', 'Registration_Application.pdf'],
  ['Protocol Assessment Form', 'Protocol_Assessment.pdf'],
  ['Informed Consent Assessment Form', 'ICF_Assessment_Form.pdf'],
  ['Study protocol', 'Handwashing_Study_Protocol.pdf'],
  ['Data collection forms and research instruments', 'Observation_Checklist.pdf'],
  ['Diagrammatic workflow', 'Study_Workflow.pdf'],
  ['CV of the PI and study team members', 'Research_Team_CVs.pdf'],
  ['Informed consent form (English)', 'ICF_English.pdf'],
  ['Informed consent form (local language)', 'ICF_Filipino.pdf'],
  ['Assent form', 'Assent_Form.pdf'],
  ['Parental consent form', 'Parental_Consent.pdf'],
  ['Privacy documentation', 'Data_Privacy_Plan.pdf'],
]
let index = 0
for (const [label, fileName] of labels) {
  const file = writeTestPdf(filesDir, fileName)
  const row = page.locator('li', { hasText: label }).filter({ has: page.locator('input[type=file]') }).first()
  await row.locator('input[type=file]').first().setInputFiles(file)
  const dialog = page.locator('[role=dialog]:has-text("Upload file")')
  await dialog.waitFor({ timeout: 60000 })
  const version = dialog.locator('input[placeholder="1.0"]')
  if (!(await version.inputValue())) {
    await version.fill('1.0')
    await dialog.locator('input[type=date]').fill('2026-10-20')
  }
  if (index === 3) await shot('l07-confirm-version')
  await dialog.locator('button:has-text("Upload")').last().click()
  await dialog.waitFor({ state: 'detached', timeout: 60000 })
  index += 1
  console.log('uploaded', label)
}
await page.waitForTimeout(800)
await shot('l07-complete')
await page.screenshot({ path: path.join(outDir, 'l07-complete-full-1440.png'), fullPage: true })

const cdp = await context.newCDPSession(page)
await cdp.send('Network.enable')
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: -1, uploadThroughput: 200 * 1024 })
const slow = writePaddedPdf(filesDir, 'Caregiver_Study_Protocol_v2.pdf', 3)
await page.locator('li:has-text("Study protocol") input[type=file]').first().setInputFiles(slow)
await page.waitForTimeout(6000)
await shot('l07-uploading')
await page.click('[role=dialog] button:has-text("Cancel Upload")')
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
await page.waitForTimeout(500)

const small = writeTestPdf(filesDir, 'Caregiver_Study_Protocol_v2.pdf', 'Version 2.0 - 24 Oct 2026')
await page.locator('li:has-text("Study protocol") input[type=file]').first().setInputFiles(small)
const replace = page.locator('[role=dialog]:has-text("Replace file")')
await replace.waitFor({ timeout: 60000 })
await shot('l07-replace-file')
await replace.locator('button:has-text("Cancel")').click()

await page.click('button:has-text("Submit protocol") >> nth=0')
await page.waitForTimeout(400)
await shot('l07-confirm-submit')
await page.click('label:has-text("I confirm")')
await page.waitForTimeout(200)
await shot('l07-confirm-submit-checked')
await browser.close()
