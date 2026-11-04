import { createClient } from 'npm:@supabase/supabase-js@2.118.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const roleKeys = [
  'principal-investigator',
  'co-investigator',
  'external',
  'irb-secretariat',
  'irb-reviewer',
  'independent-consultant',
  'irb-chairperson',
  'full-board-member',
  'system-admin',
]

type CreateUserInput = {
  email: unknown
  password: unknown
  fullName: unknown
  institutionalAffiliation: unknown
  contactNumber: unknown
  roles: unknown
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405)
  }

  const authorization = request.headers.get('Authorization')
  if (!authorization) {
    return json({ error: 'Missing authorization.' }, 401)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: 'The server is not configured.' }, 500)
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser()
  if (callerError || !caller) {
    return json({ error: 'Your session is not valid. Sign in again.' }, 401)
  }

  const [profileResult, adminResult] = await Promise.all([
    callerClient.from('users').select('account_status').eq('id', caller.id).maybeSingle(),
    callerClient.rpc('has_role', { _user_id: caller.id, _role_key: 'system-admin' }),
  ])
  if (profileResult.error) {
    return json({ error: profileResult.error.message }, 500)
  }
  if (adminResult.error) {
    return json({ error: adminResult.error.message }, 500)
  }
  if (profileResult.data?.account_status !== 'active' || adminResult.data !== true) {
    return json({ error: 'Only an active System Administrator may create accounts.' }, 403)
  }

  let input: Partial<CreateUserInput>
  try {
    input = await request.json()
  } catch {
    return json({ error: 'The request body is not valid.' }, 400)
  }

  const email = text(input.email).toLowerCase()
  const password = typeof input.password === 'string' ? input.password : ''
  const fullName = text(input.fullName)
  const institutionalAffiliation = text(input.institutionalAffiliation)
  const contactNumber = text(input.contactNumber)
  const roles = Array.isArray(input.roles) ? [...new Set(input.roles)] : []

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Enter a valid email address.' }, 400)
  }
  if (password.length < 12) {
    return json({ error: 'Password must be at least 12 characters.' }, 400)
  }
  if (!fullName) {
    return json({ error: 'Full name is required.' }, 400)
  }
  if (roles.length === 0) {
    return json({ error: 'Each account must have at least one dashboard role.' }, 400)
  }
  if (!roles.every((role) => typeof role === 'string' && roleKeys.includes(role))) {
    return json({ error: 'Unknown role key.' }, 400)
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      institutional_affiliation: institutionalAffiliation,
      contact_number: contactNumber,
    },
  })
  if (createError || !created.user) {
    return json({ error: createError?.message ?? 'Unable to create the account.' }, 400)
  }

  const userId = created.user.id
  const assignedRoles = roles as string[]

  const { error: assignError } = await adminClient
    .from('user_roles')
    .upsert(
      assignedRoles.map((role_key) => ({ user_id: userId, role_key, assigned_by: caller.id })),
      { onConflict: 'user_id,role_key' },
    )

  const { error: removeError } = assignError
    ? { error: assignError }
    : await adminClient
      .from('user_roles')
      .delete()
      .eq('user_id', userId)
      .not('role_key', 'in', `(${assignedRoles.map((role) => `"${role}"`).join(',')})`)

  if (removeError) {
    await adminClient.auth.admin.deleteUser(userId)
    return json({ error: removeError.message }, 500)
  }

  return json({ id: userId, email, roles: assignedRoles }, 201)
})
