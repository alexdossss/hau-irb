import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { dashboardRoleKeys, dashboardRoleLabels, dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { departments, isDepartment } from '@/lib/departments'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

type UserProfile = Database['public']['Tables']['users']['Row']

const userAccountsPath = `${dashboardRolePaths['system-admin']}/user-accounts`

function AccountDetails({ publicAccountId }: { publicAccountId: string }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [roles, setRoles] = useState<DashboardRole[]>([])
  const [departmentDraft, setDepartmentDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const loadAccount = useCallback(async () => {
    try {
      const client = requireSupabaseClient()
      const { data: account, error } = await client.from('users').select('*').eq('public_account_id', publicAccountId).maybeSingle()
      if (error) throw error
      if (!account) {
        setProfile(null)
        setRoles([])
        return
      }
      const { data: assignments, error: rolesError } = await client.from('user_roles').select('role_key').eq('user_id', account.id)
      if (rolesError) throw rolesError
      setProfile(account)
      setRoles(dashboardRoleKeys.filter((role) => assignments.some((assignment) => assignment.role_key === role)))
      setDepartmentDraft(account.institutional_affiliation ?? '')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load this account.')
    } finally {
      setLoading(false)
    }
  }, [publicAccountId])

  useEffect(() => {
    void Promise.resolve().then(loadAccount)
  }, [loadAccount])

  const saveDepartment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile || !isDepartment(departmentDraft)) return
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('set_user_department', {
        target_user_id: profile.id,
        target_department: departmentDraft,
      })
      if (error) throw error
      setSuccessMessage(`Department saved for ${profile.full_name}.`)
      await loadAccount()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the department.')
    } finally {
      setSubmitting(false)
    }
  }

  const isExternal = roles.includes('external')

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <Link to={userAccountsPath} className="inline-flex items-center gap-2 text-sm font-semibold text-[#921f32] hover:underline">
        <Icon noobserver icon="mdi:arrow-left" className="text-lg" />
        Back to user accounts
      </Link>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      )}
      {successMessage && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{successMessage}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading account…</p>
      ) : !profile ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">Account not found</h1>
          <p className="mt-2 text-sm text-slate-600">No account uses the Public Account ID {publicAccountId}.</p>
        </div>
      ) : (
        <>
          <header>
            <h1 className="text-3xl font-bold text-slate-900">{profile.full_name}</h1>
            <p className="mt-2 text-base text-slate-600">{profile.public_account_id}</p>
          </header>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Account details</h2>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="font-medium text-slate-500">Public Account ID</dt>
                <dd className="mt-1 text-slate-900">{profile.public_account_id}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Email</dt>
                <dd className="mt-1 text-slate-900">{profile.email}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Contact number</dt>
                <dd className="mt-1 text-slate-900">{profile.contact_number ?? 'Not provided'}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Account status</dt>
                <dd className="mt-1 capitalize text-slate-900">{profile.account_status}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Created</dt>
                <dd className="mt-1 text-slate-900">{new Date(profile.created_at).toLocaleDateString('en-PH', { dateStyle: 'long' })}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Dashboard roles</dt>
                <dd className="mt-1 text-slate-900">{roles.map((role) => dashboardRoleLabels[role]).join(', ')}</dd>
              </div>
            </dl>
          </section>

          {!isExternal && (
            <form onSubmit={(event) => void saveDepartment(event)} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Department</h2>
              <div className="mt-5 flex items-end gap-3">
                <label className="min-w-0 flex-1 text-sm font-medium text-slate-700">
                  School or program
                  <select
                    required
                    value={departmentDraft}
                    onChange={(event) => setDepartmentDraft(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15"
                  >
                    <option value="" disabled>Select a department</option>
                    {departments.map((department) => (
                      <option key={department} value={department}>{department}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  disabled={submitting || departmentDraft === (profile.institutional_affiliation ?? '')}
                  className="h-11 shrink-0 rounded-md bg-[#921f32] px-5 text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save department
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  )
}

export default AccountDetails
