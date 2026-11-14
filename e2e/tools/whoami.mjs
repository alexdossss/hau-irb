import { readFileSync } from 'node:fs'
const [, , credsFile] = process.argv
const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split(/=(.*)/s).slice(0, 2)))
const url = env.VITE_SUPABASE_URL
const anon = env.VITE_SUPABASE_ANON_KEY
const creds = JSON.parse(readFileSync(credsFile, 'utf8'))
for (const [key, { email, password }] of Object.entries(creds)) {
  const tokenResponse = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const token = await tokenResponse.json()
  if (!token.access_token) { console.log(key, 'sign-in failed', tokenResponse.status); continue }
  const me = await (await fetch(`${url}/rest/v1/users?select=public_account_id,full_name,email,institutional_affiliation&limit=1`, {
    headers: { apikey: anon, Authorization: `Bearer ${token.access_token}` },
  })).json()
  const roles = await (await fetch(`${url}/rest/v1/user_roles?select=role_key`, {
    headers: { apikey: anon, Authorization: `Bearer ${token.access_token}` },
  })).json()
  console.log(key, JSON.stringify(me), JSON.stringify(roles))
}
