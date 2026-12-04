import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { Link } from 'react-router-dom'
import { dashboardRoleKeys, dashboardRoleLabels, dashboardRolePaths, isDashboardRole, type DashboardRole } from '@/lib/dashboardRoles'
import { departments } from '@/lib/departments'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

type UserProfile = Database['public']['Tables']['users']['Row']

type UserWithRoles = {
  profile: UserProfile
  roles: DashboardRole[]
}

function UserAccounts() {
  const [accounts, setAccounts] = useState<UserWithRoles[]>([])
  const [roleDrafts, setRoleDrafts] = useState<Record<string, DashboardRole[]>>({})
  const [statusDrafts, setStatusDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [creatingExternal, setCreatingExternal] = useState(false)
  const [roleFilter, setRoleFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [accountIdSearch, setAccountIdSearch] = useState('')

  const loadAccounts = useCallback(async () => {
    try {
      const client = requireSupabaseClient()
      const [profilesResult, rolesResult] = await Promise.all([
        client.from('users').select('*').order('created_at', { ascending: false }),
        client.from('user_roles').select('*'),
      ])
      if (profilesResult.error) throw profilesResult.error
      if (rolesResult.error) throw rolesResult.error

      const rolesByUser = new Map<string, DashboardRole[]>()
      for (const assignment of rolesResult.data) {
        if (!isDashboardRole(assignment.role_key)) continue
        const assignments = rolesByUser.get(assignment.user_id) ?? []
        assignments.push(assignment.role_key)
        rolesByUser.set(assignment.user_id, assignments)
      }

      const nextAccounts = profilesResult.data.map((profile) => ({
        profile,
        roles: rolesByUser.get(profile.id) ?? [],
      }))
      setAccounts(nextAccounts)
      setRoleDrafts(Object.fromEntries(nextAccounts.map(({ profile, roles }) => [profile.id, roles])))
      setStatusDrafts(Object.fromEntries(nextAccounts.map(({ profile }) => [profile.id, profile.account_status])))
    } catch (error) {
      setSuccessMessage(null)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load user accounts.')
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshAccounts = () => {
    setLoading(true)
    setErrorMessage(null)
    void loadAccounts()
  }

  useEffect(() => {
    void Promise.resolve().then(loadAccounts)
  }, [loadAccounts])

  const toggleRole = (userId: string, role: DashboardRole, enabled: boolean) => {
    setRoleDrafts((drafts) => {
      const currentRoles = drafts[userId] ?? []
      const nextRoles = enabled
        ? [...new Set([...currentRoles, role])]
        : currentRoles.filter((currentRole) => currentRole !== role)
      return { ...drafts, [userId]: nextRoles }
    })
  }

  const saveRoles = async (account: UserWithRoles) => {
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const client = requireSupabaseClient()
      const nextRoles = roleDrafts[account.profile.id] ?? []
      if (nextRoles.length === 0) {
        throw new Error('Each account must have at least one dashboard role.')
      }
      const { error } = await client.rpc('set_account_access', {
        p_user_id: account.profile.id,
        p_roles: nextRoles,
        p_status: statusDrafts[account.profile.id] ?? account.profile.account_status,
      })
      if (error) throw new Error(error.message)
      setSuccessMessage(`Roles and account status saved for ${account.profile.full_name}.`)
      await loadAccounts()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save role assignments.')
      await loadAccounts()
    } finally {
      setSubmitting(false)
    }
  }

  const createAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    const form = event.currentTarget
    const formData = new FormData(form)
    const roles = dashboardRoleKeys.filter((role) => formData.get(`role-${role}`) === 'on')

    try {
      const client = requireSupabaseClient()
      const { error } = await client.functions.invoke('admin-create-user', {
        body: {
          email: String(formData.get('email') ?? ''),
          password: String(formData.get('password') ?? ''),
          fullName: String(formData.get('full-name') ?? ''),
          institutionalAffiliation: String(formData.get('institutional-affiliation') ?? ''),
          contactNumber: String(formData.get('contact-number') ?? ''),
          roles,
        },
      })
      if (error instanceof FunctionsHttpError) {
        const body: { error?: string } | null = await error.context.json().catch(() => null)
        throw new Error(body?.error ?? error.message)
      }
      if (error) throw error
      setSuccessMessage('Account created and dashboard roles assigned.')
      form.reset()
      setCreatingExternal(false)
      await loadAccounts()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to create the account.')
    } finally {
      setSubmitting(false)
    }
  }

  const normalizedSearch = accountIdSearch.trim().toLowerCase()
  const filteredAccounts = accounts.filter(({ profile, roles }) =>
    (!roleFilter || roles.some((role) => role === roleFilter))
    && (!departmentFilter || (profile.institutional_affiliation === departmentFilter && !roles.includes('external')))
    && (!normalizedSearch || profile.public_account_id.toLowerCase().includes(normalizedSearch)),
  )

  return (
    <section className="mx-auto max-w-[1400px] space-y-8 pb-10">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">User accounts and roles</h1>
        <p className="mt-2 text-base text-gray-600">Create accounts and manage one or more dashboard roles for each user.</p>
      </header>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      )}
      {successMessage && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{successMessage}</p>
      )}

      <form onSubmit={(event) => void createAccount(event)} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Create an account</h2>
        <div className="mt-5 grid grid-cols-2 gap-4">
          <label className="text-sm font-medium text-gray-700">
            Full name
            <input name="full-name" required autoComplete="name" className="mt-1.5 h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Email
            <input name="email" type="email" required autoComplete="email" className="mt-1.5 h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Temporary password
            <input name="password" type="password" required minLength={12} autoComplete="new-password" className="mt-1.5 h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Contact number
            <input name="contact-number" type="tel" className="mt-1.5 h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
          </label>
          <label className="col-span-2 text-sm font-medium text-gray-700">
            Department
            {creatingExternal ? (
              <p className="mt-1.5 flex h-11 items-center rounded-md border border-gray-200 bg-gray-50 px-3 text-sm font-normal text-gray-500">External accounts do not have a department</p>
            ) : (
              <select name="institutional-affiliation" required defaultValue="" className="mt-1.5 h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15">
                <option value="" disabled>Select a department</option>
                {departments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            )}
          </label>
        </div>
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold text-gray-700">Dashboard roles</legend>
          <div className="mt-3 grid grid-cols-3 gap-x-5 gap-y-3">
            {dashboardRoleKeys.map((role) => (
              <label key={role} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  name={`role-${role}`}
                  type="checkbox"
                  onChange={role === 'external' ? (event) => setCreatingExternal(event.target.checked) : undefined}
                  className="h-4 w-4 accent-brand"
                />
                {dashboardRoleLabels[role]}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={submitting} className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70">
          <Icon noobserver icon="mdi:account-plus-outline" className="text-lg" />
          Create account
        </button>
      </form>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Existing accounts</h2>
          <button type="button" onClick={refreshAccounts} disabled={loading} className="text-sm font-semibold text-brand hover:underline disabled:opacity-60">
            Refresh
          </button>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4">
          <label className="text-sm font-medium text-gray-700">
            Filter by role
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="mt-1.5 h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15">
              <option value="">All roles</option>
              {dashboardRoleKeys.map((role) => (
                <option key={role} value={role}>{dashboardRoleLabels[role]}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Filter by school
            <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="mt-1.5 h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15">
              <option value="">All schools</option>
              {departments.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Search Public Account ID
            <input type="search" value={accountIdSearch} onChange={(event) => setAccountIdSearch(event.target.value)} placeholder="HAU-2026-000001" className="mt-1.5 h-11 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 font-normal" />
          </label>
        </div>
        {loading ? (
          <p className="mt-5 text-sm text-gray-600">Loading accounts…</p>
        ) : accounts.length === 0 ? (
          <p className="mt-5 text-sm text-gray-600">No accounts are available.</p>
        ) : filteredAccounts.length === 0 ? (
          <p className="mt-5 text-sm text-gray-600">No accounts match these filters.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredAccounts.map((account) => {
              const draft = roleDrafts[account.profile.id] ?? []
              const statusDraft = statusDrafts[account.profile.id] ?? account.profile.account_status
              const hasChanges = dashboardRoleKeys.some((role) => account.roles.includes(role) !== draft.includes(role)) || statusDraft !== account.profile.account_status
              return (
                <article key={account.profile.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-6">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-gray-900">{account.profile.full_name}</h3>
                      <p className="mt-1 text-sm text-gray-600">{account.profile.email}</p>
                      <p className="mt-1 text-xs text-gray-500">Public Account ID: {account.profile.public_account_id}</p>
                      {!account.roles.includes('external') && (
                        <p className="mt-1 text-xs text-gray-500">Department: {account.profile.institutional_affiliation ?? 'Not set'}</p>
                      )}
                      <label className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                        Account status
                        <select
                          value={statusDraft}
                          onChange={(event) => setStatusDrafts((drafts) => ({ ...drafts, [account.profile.id]: event.target.value }))}
                          className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                        >
                          {account.profile.account_status !== 'active' && account.profile.account_status !== 'deactivated' && (
                            <option value={account.profile.account_status}>{account.profile.account_status}</option>
                          )}
                          <option value="active">Active</option>
                          <option value="deactivated">Deactivated</option>
                        </select>
                      </label>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <Link
                        to={`${dashboardRolePaths['system-admin']}/user-accounts/${account.profile.public_account_id}`}
                        className="rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        View account
                      </Link>
                      <button
                        type="button"
                        disabled={!hasChanges || submitting}
                        onClick={() => void saveRoles(account)}
                        className="rounded-md border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand/5 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Save roles and status
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-x-5 gap-y-3">
                    {dashboardRoleKeys.map((role) => (
                      <label key={role} className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={draft.includes(role)}
                          disabled={draft.length === 1 && draft.includes(role)}
                          onChange={(event) => toggleRole(account.profile.id, role, event.target.checked)}
                          className="h-4 w-4 accent-brand"
                        />
                        {dashboardRoleLabels[role]}
                      </label>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </section>
  )
}

export default UserAccounts
