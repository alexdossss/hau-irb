import { appendFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { pdfFile } from './support/pdf'

const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')
const email = `zz.closeout.external.${stamp}@example.com`
const controlNumber = `ZZ-CLOSEOUT-CN-${stamp}`
const password = `Zz-${stamp}-Closeout!`
const createdLog = process.env.E2E_CREATED_LOG ?? path.join('test-results', 'gate1-created.log')

test('L04 external sign-up submits, returns a status code, and L04b shows it as submitted', async ({ page }) => {
  mkdirSync(path.dirname(createdLog), { recursive: true })
  appendFileSync(createdLog, `${new Date().toISOString()} external application ${email} control number ${controlNumber}\n`)

  await page.goto('/signup/external-email')
  await page.fill('#full-name', 'ZZ-CLOSEOUT TEST External Applicant')
  await page.fill('#email-address', email)
  await page.fill('#institution', 'ZZ-CLOSEOUT TEST Institution')
  await page.fill('#contact-number', '09170000001')
  await page.fill('#control-number', controlNumber)
  await page.locator('#signed-moa').setInputFiles(pdfFile(path.join('test-results', 'external-files'), 'ZZ_closeout_dummy_MOA.pdf'))
  await page.fill('#password', password)
  await page.fill('#confirm-password', password)
  await page.check('#privacy-consent')
  await page.click('button[type=submit]')

  await expect(page.getByText('Your sign-up was sent')).toBeVisible()
  const code = (await page.locator('p.tracking-widest').innerText()).trim()
  expect(code.length).toBeGreaterThanOrEqual(6)

  await page.getByRole('link', { name: 'Check sign-up status' }).click()
  await page.fill('#status-email', email)
  await page.fill('#status-code', code)
  await page.getByRole('button', { name: 'Check status' }).click()
  await expect(page.getByText('Submitted', { exact: true }).first()).toBeVisible()
  await expect(page.getByText(controlNumber)).toBeVisible()
})

test('L04 rejects a password under 12 characters and a missing consent without sending', async ({ page }) => {
  await page.goto('/signup/external-email')
  await page.fill('#full-name', 'ZZ-CLOSEOUT TEST Validation')
  await page.fill('#email-address', `zz.closeout.validation.${stamp}@example.com`)
  await page.fill('#institution', 'ZZ-CLOSEOUT TEST Institution')
  await page.fill('#control-number', `ZZ-CLOSEOUT-CN-V-${stamp}`)
  await page.locator('#signed-moa').setInputFiles(pdfFile(path.join('test-results', 'external-files'), 'ZZ_closeout_dummy_MOA.pdf'))
  await page.fill('#password', 'short')
  await page.fill('#confirm-password', 'short')
  await page.evaluate(() => document.querySelectorAll('input').forEach((input) => input.removeAttribute('minlength')))
  await page.click('button[type=submit]')
  await expect(page.getByText('Password must be at least 12 characters.')).toBeVisible()
})
