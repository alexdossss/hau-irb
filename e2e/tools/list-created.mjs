import { readFileSync } from 'node:fs'
const [, , credsFile] = process.argv
const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const creds = JSON.parse(readFileSync(credsFile, 'utf8'))
const token = await (await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(creds.pi) })).json()
const headers = { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${token.access_token}` }
const rows = await (await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/protocols?select=id,study_title,status,protocol_code,created_at&order=created_at`, { headers })).json()
for (const row of rows) {
  const docs = await (await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/documents?select=id,document_versions(id)&protocol_id=eq.${row.id}`, { headers })).json()
  const versions = docs.reduce((n, d) => n + d.document_versions.length, 0)
  console.log(`${row.id} | ${row.status} | ${row.created_at.slice(0, 16)} | docs=${docs.length} versions=${versions} | ${row.study_title}`)
}
