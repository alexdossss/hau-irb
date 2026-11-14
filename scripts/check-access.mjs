import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('='))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
)
const url = env.VITE_SUPABASE_URL
const anonKey = env.VITE_SUPABASE_ANON_KEY
const { OWNER_EMAIL, OWNER_PASSWORD, OTHER_EMAIL, OTHER_PASSWORD } = process.env

if (!OWNER_EMAIL || !OWNER_PASSWORD || !OTHER_EMAIL || !OTHER_PASSWORD) {
  console.error('Set OWNER_EMAIL, OWNER_PASSWORD, OTHER_EMAIL and OTHER_PASSWORD. Use test accounts only.')
  process.exit(2)
}

async function session(email, password) {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await response.json()
  if (!body.access_token) throw new Error(`Sign-in failed (${response.status})`)
  const headers = { apikey: anonKey, Authorization: `Bearer ${body.access_token}`, 'Content-Type': 'application/json' }
  return {
    get: (path) => fetch(`${url}/rest/v1/${path}`, { headers }),
    post: (path, payload) => fetch(`${url}/rest/v1/${path}`, { method: 'POST', headers, body: JSON.stringify(payload) }),
  }
}

let failures = 0
const check = (name, passed, detail = '') => {
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
  if (!passed) failures += 1
}

const owner = await session(OWNER_EMAIL, OWNER_PASSWORD)
const other = await session(OTHER_EMAIL, OTHER_PASSWORD)

const mine = await (await owner.get('protocols?select=id,status&order=created_at.desc&limit=1')).json()
if (!Array.isArray(mine) || mine.length === 0) {
  console.error('The owner account has no protocol to test against. Create one in the app first.')
  process.exit(2)
}
const protocolId = mine[0].id

check('owner can read own protocol', (await (await owner.get(`protocols?id=eq.${protocolId}&select=id`)).json()).length === 1)
check('other account cannot read it', (await (await other.get(`protocols?id=eq.${protocolId}&select=id`)).json()).length === 0)

const submit = await other.post('rpc/submit_protocol', { p_protocol_id: protocolId })
check('other account cannot submit it', !submit.ok, JSON.stringify(await submit.json()).slice(0, 80))

const upload = await other.post('rpc/add_document_version', {
  p_protocol_id: protocolId,
  p_document_type: 'study_protocol',
  p_file_path: `${protocolId}/x.pdf`,
  p_file_name: 'x.pdf',
})
check('other account cannot add a file version', !upload.ok, JSON.stringify(await upload.json()).slice(0, 80))

const addTeam = await other.post('protocol_co_investigators', { protocol_id: protocolId, user_id: '00000000-0000-0000-0000-000000000000' })
check('other account cannot add a Co-Investigator', !addTeam.ok)

const review = await owner.post('rpc/review_completeness', { p_protocol_id: protocolId, p_result: 'complete' })
check('a PI cannot run the Secretariat completeness check', !review.ok, JSON.stringify(await review.json()).slice(0, 80))

console.log(failures === 0 ? '\nAll access checks passed.' : `\n${failures} access check(s) failed.`)
process.exit(failures === 0 ? 0 : 1)
