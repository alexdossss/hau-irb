import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { dashboardRoleKeys, dashboardRoleLabels, dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { contactNumberProps, createdViaLabels, inputClass, isOutsideHau, piTypeLabels } from '@/features/accounts/accountText'
import { departments, isDepartment } from '@/lib/departments'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

type UserProfile = Database['public']['Tables']['users']['Row']
type MemberType = Database['public']['Enums']['member_type']

const memberRoles: DashboardRole[] = ['irb-reviewer', 'irb-chairperson', 'independent-consultant', 'irb-secretariat']
const memberFlags: Array<{ value: MemberType; label: string }> = [
  { value: 'non_affiliated', label: 'Non-affiliated (not employed by HAU)' },
  { value: 'alternate', label: 'Alternate member' },
  { value: 'member_secretary', label: 'Member-Secretary' },
]

const userAccountsPath = `${dashboardRolePaths['system-admin']}/user-accounts`

function AccountDetails({ publicAccountId }: { publicAccountId: string }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [roles, setRoles] = useState<DashboardRole[]>([])
  const [departmentDraft, setDepartmentDraft] = useState('')
  const [discipline, setDiscipline] = useState<'' | 'scientist' | 'non_scientist'>('')
  const [flags, setFlags] = useState<MemberType[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const loadAccount = useCallback(async () => {
    try {
      const client = requireSupabaseClient()
      const { data: account, error } = await client.from('users').select('*').eq('public_account_id', publicAccountId).maybeSingle()
      if (error) throw new Error(error.message)
      if (!account) {
        setProfile(null)
        setRoles([])
        return
      }
      const { data: assignments, error: rolesError } = await client.from('user_roles').select('role_key').eq('user_id', account.id)
      if (rolesError) throw new Error(rolesError.message)
      setProfile(account)
      setRoles(dashboardRoleKeys.filter((role) => assignments.some((assignment) => assignment.role_key === role)))
      setDepartmentDraft(account.institutional_affiliation ?? '')
      setDiscipline(account.member_types.includes('scientist') ? 'scientist' : account.member_types.includes('non_scientist') ? 'non_scientist' : '')
      setFlags(account.member_types.filter((type) => type !== 'scientist' && type !== 'non_scientist'))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load this account.')
    } finally {
      setLoading(false)
    }
  }, [publicAccountId])

  useEffect(() => {
    void Promise.resolve().then(loadAccount)
  }, [loadAccount])

  const saveDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    const formData = new FormData(event.currentTarget)
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const fullName = String(formData.get('full-name') ?? '').trim()
      const { error } = await requireSupabaseClient().rpc('update_account_details', {
        p_user_id: profile.id,
        p_full_name: fullName,
        p_contact_number: String(formData.get('contact-number') ?? ''),
        p_institution: String(formData.get('institution') ?? ''),
      })
      if (error) throw new Error(error.message)
      setSuccessMessage(`Details saved for ${fullName}.`)
      await loadAccount()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the details.')
    } finally {
      setSubmitting(false)
    }
  }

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
      if (error) throw new Error(error.message)
      setSuccessMessage(`Department saved for ${profile.full_name}.`)
      await loadAccount()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the department.')
    } finally {
      setSubmitting(false)
    }
  }

  const saveMemberTypes = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('set_member_types', {
        p_user_id: profile.id,
        p_member_types: [...(discipline ? [discipline] : []), ...flags],
      })
      if (error) throw new Error(error.message)
      setSuccessMessage(`Member type saved for ${profile.full_name}.`)
      await loadAccount()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the member type.')
    } finally {
      setSubmitting(false)
    }
  }

  const outside = profile ? isOutsideHau(profile) : false
  const isMember = roles.some((role) => memberRoles.includes(role))

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <Link to={userAccountsPath} className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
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
        <p className="text-sm text-gray-600">Loading account…</p>
      ) : !profile && errorMessage ? null : !profile ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-gray-900">Account not found</h1>
          <p className="mt-2 text-sm text-gray-600">No account uses the Public Account ID {publicAccountId}.</p>
        </div>
      ) : (
        <>
          <header>
            <h1 className="text-3xl font-bold text-gray-900">{profile.full_name}</h1>
            <p className="mt-2 text-base text-gray-600">{profile.public_account_id}</p>
          </header>

          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900">Account details</h2>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="font-medium text-gray-500">Public Account ID</dt>
                <dd className="mt-1 text-gray-900">{profile.public_account_id}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Email</dt>
                <dd className="mt-1 text-gray-900">{profile.email}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Contact number</dt>
                <dd className="mt-1 text-gray-900">{profile.contact_number ?? 'Not provided'}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Account status</dt>
                <dd className="mt-1 capitalize text-gray-900">{profile.account_status}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Created</dt>
                <dd className="mt-1 text-gray-900">{new Date(profile.created_at).toLocaleDateString('en-PH', { dateStyle: 'long' })}. {createdViaLabels[profile.created_via]}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Dashboard roles</dt>
                <dd className="mt-1 text-gray-900">{roles.map((role) => dashboardRoleLabels[role]).join(', ')}</dd>
              </div>
              {profile.pi_type && (
                <div>
                  <dt className="font-medium text-gray-500">Researcher type</dt>
                  <dd className="mt-1 text-gray-900">{piTypeLabels[profile.pi_type]}</dd>
                </div>
              )}
              {profile.control_number && (
                <div>
                  <dt className="font-medium text-gray-500">Control Number</dt>
                  <dd className="mt-1 text-gray-900">{profile.control_number}</dd>
                </div>
              )}
              {profile.must_change_password && (
                <div>
                  <dt className="font-medium text-gray-500">Password</dt>
                  <dd className="mt-1 text-gray-900">Temporary. The person must change it at the next sign-in.</dd>
                </div>
              )}
            </dl>
          </section>

          <form
            key={`${profile.full_name}|${profile.contact_number}|${profile.external_institution}`}
            onSubmit={(event) => void saveDetails(event)}
            className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold text-gray-900">Edit details</h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Full name
                <input name="full-name" required defaultValue={profile.full_name} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Contact number
                <input name="contact-number" {...contactNumberProps} defaultValue={profile.contact_number ?? ''} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-gray-700 md:col-span-2">
                Institution, only for people from outside HAU
                <input name="institution" maxLength={150} defaultValue={profile.external_institution ?? ''} className={inputClass} />
                <span className="mt-1 block text-xs font-normal text-gray-500">With an institution, a Principal Investigator becomes an External researcher and the department is removed. Leave it empty for HAU people.</span>
              </label>
            </div>
            <button type="submit" disabled={submitting} className="mt-5 h-11 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
              Save details
            </button>
          </form>

          {!outside && (
            <form onSubmit={(event) => void saveDepartment(event)} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-900">Department</h2>
              <div className="mt-5 flex items-end gap-3">
                <label className="min-w-0 flex-1 text-sm font-medium text-gray-700">
                  School or program
                  <select
                    required
                    value={departmentDraft}
                    onChange={(event) => setDepartmentDraft(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  >
                    <option value="" disabled>Select…</option>
                    {departments.map((department) => (
                      <option key={department} value={department}>{department}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  disabled={submitting || departmentDraft === (profile.institutional_affiliation ?? '')}
                  className="h-11 shrink-0 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save department
                </button>
              </div>
            </form>
          )}

          {isMember && (
            <form onSubmit={(event) => void saveMemberTypes(event)} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-900">IRB member type</h2>
              <p className="mt-1 text-sm text-gray-600">Used for reviewer assignment (a scientist and a non-scientist for Expedited and Full review) and for the full-board meeting quorum.</p>
              <fieldset className="mt-5">
                <legend className="text-sm font-medium text-gray-700">Discipline</legend>
                <div className="mt-2 flex flex-wrap gap-5">
                  {([['scientist', 'Scientist'], ['non_scientist', 'Non-scientist'], ['', 'Not set']] as const).map(([value, label]) => (
                    <label key={label} className="flex items-center gap-2 text-sm text-gray-700">
                      <input type="radio" name="discipline" checked={discipline === value} onChange={() => setDiscipline(value)} className="h-4 w-4 accent-brand" />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="mt-5">
                <legend className="text-sm font-medium text-gray-700">Also</legend>
                <div className="mt-2 space-y-2">
                  {memberFlags.map((flag) => (
                    <label key={flag.value} className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={flags.includes(flag.value)}
                        onChange={(event) => setFlags((current) => (event.target.checked ? [...current, flag.value] : current.filter((value) => value !== flag.value)))}
                        className="h-4 w-4 accent-brand"
                      />
                      {flag.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" disabled={submitting} className="mt-5 h-11 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50">
                Save member type
              </button>
            </form>
          )}
        </>
      )}
    </section>
  )
}

export default AccountDetails
