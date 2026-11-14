import { appendFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { loadAccounts, restSession, signIn } from './support/accounts'
import { pdfFile } from './support/pdf'

const accounts = loadAccounts()
const filesDir = path.join('test-results', 'gate1-files')
const createdLog = process.env.E2E_CREATED_LOG ?? path.join('test-results', 'gate1-created.log')
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')

const basicFiles = [
  ['Registration and Application Form', 'Registration_Application.pdf'],
  ['Protocol Assessment Form', 'Protocol_Assessment.pdf'],
  ['Informed Consent Assessment Form', 'ICF_Assessment_Form.pdf'],
  ['Study protocol', 'Study_Protocol.pdf'],
  ['Data collection forms and research instruments', 'Research_Instruments.pdf'],
  ['Diagrammatic workflow', 'Study_Workflow.pdf'],
  ['CV of the PI and study team members', 'Team_CVs.pdf'],
] as const
const consentFiles = [
  ['Informed consent form (English)', 'ICF_English.pdf'],
  ['Informed consent form (local language)', 'ICF_Filipino.pdf'],
] as const

function record(line: string) {
  mkdirSync(path.dirname(createdLog), { recursive: true })
  appendFileSync(createdLog, `${new Date().toISOString()} ${line}\n`)
}

async function answerScreening(page: Page) {
  const answers: Array<[string, 'yes' | 'no']> = [
    ['human_participants', 'yes'],
    ['minors', 'no'],
    ['personal_data', 'no'],
    ['incentives', 'no'],
    ['vulnerable_population', 'no'],
  ]
  for (const [condition, answer] of answers) {
    await page.click(`label:has(input[name="screening-${condition}"][value=${answer}])`)
  }
}

async function uploadRequiredFiles(page: Page, files: ReadonlyArray<readonly [string, string]>) {
  for (const [label, fileName] of files) {
    const row = page.locator('li', { hasText: label }).filter({ has: page.locator('input[type=file]') }).first()
    await row.locator('input[type=file]').first().setInputFiles(pdfFile(filesDir, fileName))
    const dialog = page.locator('[role=dialog]:has-text("Upload file")')
    await dialog.waitFor()
    const version = dialog.locator('input[placeholder="1.0"]')
    if (!(await version.inputValue())) {
      await version.fill('1.0')
      await dialog.locator('input[type=date]').fill('2026-10-20')
    }
    await dialog.locator('button:has-text("Upload")').last().click()
    await expect(dialog).toBeHidden()
  }
}

async function createAndSubmitProtocol(page: Page, title: string) {
  await page.goto('/dashboard/principal-investigator/new-protocol')
  await page.fill('input[name=study-title]', title)
  await page.fill('textarea[name=research-objectives]', 'Synthetic protocol for the Gate 1 check. Not a real study.')
  await answerScreening(page)
  await page.click('button:has-text("Continue to required files")')
  await expect(page).toHaveURL(/new-protocol\/[0-9a-f-]{36}\?step=files/)
  const protocolId = /new-protocol\/([0-9a-f-]{36})/.exec(page.url())![1]
  record(`protocol ${protocolId} "${title}"`)
  await uploadRequiredFiles(page, [...basicFiles, ...consentFiles])
  await expect(page.getByText('9 of 9 required files are present')).toBeVisible()
  await page.click('button:has-text("Submit protocol") >> nth=0')
  const confirm = page.locator('[role=dialog]:has-text("Submit protocol?")')
  await expect(confirm.getByRole('button', { name: 'Submit protocol' })).toBeDisabled()
  await confirm.locator('label:has-text("I confirm")').click()
  await confirm.getByRole('button', { name: 'Submit protocol' }).click()
  await expect(page.getByRole('heading', { name: 'Submission received' })).toBeVisible()
  return protocolId
}

test.describe.configure({ mode: 'serial' })

test.describe('Gate 1: Principal Investigator flow', () => {
  test.skip(!accounts, 'Set E2E_CREDS_FILE to a JSON file with the test accounts')
  const title = `ZZ-CLOSEOUT TEST gate1 ${stamp}`
  let protocolId = ''

  test('L05 shows my protocols and the forms toast', async ({ page }) => {
    await signIn(page, accounts!.pi)
    await expect(page).toHaveURL(/principal-investigator\/my-protocols/)
    await expect(page.getByRole('heading', { name: 'My protocols' })).toBeVisible()
    await page.getByRole('button', { name: 'Download' }).last().click()
    await expect(page.getByRole('alert').or(page.getByRole('status')).filter({ hasText: 'FM-AAC-IRB-2027' })).toBeVisible()
  })

  test('L06 details, screening and L07 required files, upload with progress', async ({ page }) => {
    await signIn(page, accounts!.pi)
    await page.goto('/dashboard/principal-investigator/new-protocol')
    await page.fill('input[name=study-title]', title)
    await page.click('button:has-text("Continue to required files")')
    await expect(page.getByText('Answer all 5 screening questions.')).toBeVisible()
    await answerScreening(page)
    await page.click('button:has-text("Continue to required files")')
    await expect(page).toHaveURL(/new-protocol\/[0-9a-f-]{36}\?step=files/)
    protocolId = /new-protocol\/([0-9a-f-]{36})/.exec(page.url())![1]
    record(`protocol ${protocolId} "${title}"`)

    await expect(page.getByText('0 of 9 required files are present')).toBeVisible()
    await page.click('button:has-text("Submit protocol") >> nth=0')
    const missing = page.locator('[role=dialog]:has-text("Required files are missing")')
    await expect(missing).toBeVisible()
    await expect(missing.getByText('Study protocol')).toBeVisible()
    await missing.getByRole('button', { name: 'Go to files' }).click()

    await page.locator('li:has-text("Study protocol") input[type=file]').first().setInputFiles(pdfFile(filesDir, 'Too_Big.pdf', { paddingMegabytes: 10.8 }))
    const tooLarge = page.locator('[role=dialog]:has-text("File could not be uploaded")')
    await expect(tooLarge).toContainText('10.8 MB')
    await page.keyboard.press('Escape')
    await expect(tooLarge).toBeHidden()

    await uploadRequiredFiles(page, [...basicFiles, ...consentFiles])
    await expect(page.getByText('9 of 9 required files are present')).toBeVisible()
  })

  test('L07 replace keeps the earlier version, then submit and L08', async ({ page }) => {
    await signIn(page, accounts!.pi)
    await page.goto(`/dashboard/principal-investigator/new-protocol/${protocolId}?step=files`)
    const row = page.locator('li:has-text("Study protocol")').first()
    await row.locator('input[type=file]').first().setInputFiles(pdfFile(filesDir, 'Study_Protocol_v2.pdf', { footer: 'Version 2.0 - 24 Oct 2026' }))
    const replace = page.locator('[role=dialog]:has-text("Replace file")')
    await expect(replace).toBeVisible()
    await replace.locator('button:has-text("Upload")').last().click()
    await expect(replace).toBeHidden()
    await expect(row).toContainText('Study_Protocol_v2.pdf')

    await page.click('button:has-text("Submit protocol") >> nth=0')
    const confirm = page.locator('[role=dialog]:has-text("Submit protocol?")')
    await confirm.locator('label:has-text("I confirm")').click()
    await confirm.getByRole('button', { name: 'Submit protocol' }).click()
    await expect(page.getByRole('heading', { name: 'Submission received' })).toBeVisible()
    await expect(page.getByText(/Protocol code \d{4}-\d{3}/)).toHaveCount(0)
  })

  test('L09 status page shows the timeline and both versions of the replaced file', async ({ page }) => {
    await signIn(page, accounts!.pi)
    await page.goto(`/dashboard/principal-investigator/my-protocols/${protocolId}`)
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await expect(page.getByText('Progress')).toBeVisible()
    await page.getByRole('button', { name: /earlier upload/ }).first().click()
    await expect(page.getByText(/Upload 1: Study_Protocol\.pdf/)).toBeVisible()
  })
})

test.describe('Gate 1: backend enforcement for a non-owner account', () => {
  test.skip(!accounts, 'Set E2E_CREDS_FILE to a JSON file with the test accounts')

  test('the Co-Investigator test account cannot read, change, submit or add itself to the PI protocol', async () => {
    const pi = await restSession(accounts!.pi)
    const mine = (await (await pi.get('protocols?select=id&study_title=like.ZZ-CLOSEOUT*&order=created_at.desc&limit=1')).json()) as Array<{ id: string }>
    expect(mine.length).toBeGreaterThan(0)
    const protocolId = mine[0].id

    const other = await restSession(accounts!.coi)
    expect(await (await other.get(`protocols?id=eq.${protocolId}&select=id`)).json()).toEqual([])

    const submit = await other.post('rpc/submit_protocol', { p_protocol_id: protocolId })
    expect(submit.ok).toBe(false)
    expect(JSON.stringify(await submit.json())).toContain('Only the Principal Investigator can submit')

    const upload = await other.post('rpc/add_document_version', {
      p_protocol_id: protocolId,
      p_document_type: 'study_protocol',
      p_file_path: `${protocolId}/x.pdf`,
      p_file_name: 'x.pdf',
    })
    expect(upload.ok).toBe(false)
    expect(JSON.stringify(await upload.json())).toContain('be changed')

    const selfAdd = await other.post('protocol_co_investigators', { protocol_id: protocolId, user_id: '00000000-0000-0000-0000-000000000000' })
    expect(selfAdd.ok).toBe(false)
  })
})

test.describe('Gate 1: Secretariat flow', () => {
  test.skip(!accounts?.secretariat, 'Add a secretariat entry to the E2E_CREDS_FILE to run this flow')

  test('L16 receive and log, then L17 confirm complete; the handler is recorded', async ({ page }) => {
    await signIn(page, accounts!.pi)
    const title = `ZZ-CLOSEOUT TEST secretariat confirm ${stamp}`
    await createAndSubmitProtocol(page, title)

    await signIn(page, accounts!.secretariat!)
    await page.goto('/dashboard/irb-secretariat/applications')
    const queueRow = page.locator('tr, li').filter({ hasText: title }).first()
    await expect(queueRow).toBeVisible()
    await queueRow.getByRole('link', { name: 'Receive and log' }).click()
    await expect(page.getByRole('heading', { name: 'Receive and log application' })).toBeVisible()
    await page.getByRole('button', { name: 'Log and continue to completeness' }).click()
    await page.locator('[role=dialog]').getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('heading', { name: 'Verify completeness' })).toBeVisible()
    await expect(page.getByText(/Automated result: Complete/)).toBeVisible()
    await page.getByRole('button', { name: 'Confirm complete' }).click()
    const confirmDialog = page.locator('[role=dialog]:has-text("Confirm completeness?")')
    await confirmDialog.locator('label:has-text("All required files")').click()
    await confirmDialog.getByRole('button', { name: 'Confirm complete' }).click()
    await expect(page.getByText(/Logged as protocol \d{4}-\d{3}/)).toBeVisible()
    await expect(page.getByText(/not emailed because email is not set up yet/)).toBeVisible()

    await page.goto('/dashboard/irb-secretariat/applications')
    await expect(page.getByRole('heading', { name: 'Logbook' })).toBeVisible()
    await expect(page.locator('tr, li').filter({ hasText: title }).first()).toContainText(/\d{4}-\d{3}/)
  })

  test('L17 override: returning as incomplete needs a justification', async ({ page }) => {
    await signIn(page, accounts!.pi)
    const title = `ZZ-CLOSEOUT TEST secretariat return ${stamp}`
    await createAndSubmitProtocol(page, title)

    await signIn(page, accounts!.secretariat!)
    await page.goto('/dashboard/irb-secretariat/applications')
    await page.locator('tr, li').filter({ hasText: title }).first().getByRole('link', { name: 'Receive and log' }).click()
    await page.getByRole('link', { name: 'Return to PI' }).click()
    await expect(page.getByRole('heading', { name: 'Verify completeness' })).toBeVisible()
    await page.getByLabel('Override: mark as incomplete').check()
    await page.getByRole('button', { name: 'Return as incomplete' }).click()
    const returnDialog = page.locator('[role=dialog]:has-text("Return to Principal Investigator")')
    await returnDialog.getByRole('button', { name: 'Return protocol' }).click()
    await expect(returnDialog.getByText('Enter what is missing.')).toBeVisible()
    await returnDialog.getByLabel(/What is missing/).fill('Synthetic override check: the informed consent form is unreadable.')
    await returnDialog.getByRole('button', { name: 'Return protocol' }).click()
    await expect(page.getByText('The submission was returned to the PI as incomplete.')).toBeVisible()
  })
})
