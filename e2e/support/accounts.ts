import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

export type Credentials = { email: string; password: string }
export type TestAccounts = { pi: Credentials; coi: Credentials; secretariat?: Credentials }

export function loadAccounts(): TestAccounts | null {
  const file = process.env.E2E_CREDS_FILE
  if (!file) return null
  return JSON.parse(readFileSync(file, 'utf8')) as TestAccounts
}

export function supabaseEnv() {
  const values = Object.fromEntries(
    readFileSync('.env.local', 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('='))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  )
  return { url: values.VITE_SUPABASE_URL as string, anonKey: values.VITE_SUPABASE_ANON_KEY as string }
}

export async function signIn(page: Page, who: Credentials) {
  await page.goto('/')
  await page.evaluate(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })
  await page.goto('/signin')
  await page.fill('#registered-email', who.email)
  await page.fill('#password', who.password)
  await page.click('button[type=submit]')
  await expect(page).toHaveURL(/\/dashboard\//)
}

export async function restSession(who: Credentials) {
  const { url, anonKey } = supabaseEnv()
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(who),
  })
  const body = (await response.json()) as { access_token?: string }
  if (!body.access_token) throw new Error(`Sign-in failed for the test account (${response.status})`)
  const headers = { apikey: anonKey, Authorization: `Bearer ${body.access_token}`, 'Content-Type': 'application/json' }
  return {
    get: (path: string) => fetch(`${url}/rest/v1/${path}`, { headers }),
    post: (path: string, payload: unknown) => fetch(`${url}/rest/v1/${path}`, { method: 'POST', headers, body: JSON.stringify(payload) }),
  }
}
