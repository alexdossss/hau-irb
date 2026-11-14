import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const [, , credsFile, outDir, widthArg = '1440'] = process.argv
const creds = JSON.parse(readFileSync(credsFile, 'utf8')).pi
const width = Number(widthArg)
mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width, height: width === 1440 ? 1024 : 800 } })).newPage()
const shot = (name) => page.screenshot({ path: path.join(outDir, `${name}-${width}.png`), fullPage: true })

await page.goto('http://localhost:5173/signin', { waitUntil: 'networkidle' })
await page.fill('#registered-email', creds.email)
await page.fill('#password', creds.password)
await page.click('button[type=submit]')
await page.waitForURL(/dashboard/, { timeout: 30000 })
await page.goto('http://localhost:5173/dashboard/principal-investigator/new-protocol', { waitUntil: 'networkidle' })

await page.fill('input[name=study-title]', 'ZZ-CLOSEOUT TEST visual L06 handwashing education')
await page.fill('input[name=funding-source]', 'Self-funded')
await page.fill('textarea[name=research-objectives]', 'To determine whether a four-week peer-led program improves handwashing knowledge.')
await page.fill('textarea[name=methodology-summary]', 'Quasi-experimental pretest and posttest design with one comparison class.')
await page.fill('input[name=target-participants]', 'Grade 4 pupils aged 9 to 10')
await page.fill('input[name=sampling-method]', 'Cluster sampling of intact classes')
await page.fill('input[name=sample-size]', '120')
for (const [condition, answer] of [['human_participants', 'yes'], ['minors', 'yes'], ['personal_data', 'yes'], ['incentives', 'no'], ['vulnerable_population', 'yes']]) {
  await page.click(`label:has(input[name="screening-${condition}"][value=${answer}])`)
}
await page.click('label:has-text("Work with a group")')
await shot('l06-base')

await page.fill('#co-investigator-email', 'zz.closeout.coi@student.hau.edu.ph')
await page.click('button:has-text("Add to group")')
await page.waitForTimeout(400)
await shot('l06-modal-add-coi')
await page.click('[role=dialog] button:has-text("Add to group")')
await page.waitForTimeout(400)
await shot('l06-modal-add-coi-error')
await page.click('[role=dialog] button:has-text("Cancel")')

await page.click('button:has-text("Cancel") >> nth=-1')
await page.waitForTimeout(400)
await shot('l06-modal-discard')
await page.click('[role=dialog] button:has-text("Keep editing")')

await page.click('button:has-text("Save draft")')
await page.waitForTimeout(2500)
await shot('l06-draft-saved')
console.log('url after save:', page.url().replace(/^https?:\/\/[^/]+/, ''))
await browser.close()
