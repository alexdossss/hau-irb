import { readFileSync } from 'node:fs'
const [, , credsFile, protocolId] = process.argv
const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const creds = JSON.parse(readFileSync(credsFile, 'utf8')).pi
const token = await (await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(creds) })).json()
const headers = { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${token.access_token}`, Prefer: 'return=representation' }
const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/protocols?id=eq.${protocolId}`, { method: 'DELETE', headers })
console.log('DELETE protocol', response.status, (await response.text()).slice(0, 200))
const object = await fetch(`${env.VITE_SUPABASE_URL}/storage/v1/object/protocol-files/${protocolId}/does-not-exist.pdf`, { method: 'DELETE', headers })
console.log('DELETE storage', object.status, (await object.text()).slice(0, 160))
