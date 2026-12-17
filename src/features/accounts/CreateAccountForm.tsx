import { useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Notice, RequiredMark } from '@/components/FormStates'
import { invokeFunction } from '@/features/protocols/protocolFiles'
import { dashboardRoleKeys, dashboardRoleLabels, type DashboardRole } from '@/lib/dashboardRoles'
import { departments } from '@/lib/departments'
import { contactNumberProps, inputClass, memberTypeLabels, type MemberType } from './accountText'

type CreatorRole = Extract<DashboardRole, 'system-admin' | 'irb-secretariat'>

const secretariatBlocked: DashboardRole[] = ['system-admin', 'irb-chairperson']
const otherTypes: MemberType[] = ['alternate', 'member_secretary']

function CreateAccountForm({ actingRole, onCreated }: { actingRole: CreatorRole; onCreated?: () => void }) {
  const [origin, setOrigin] = useState('')
  const [roles, setRoles] = useState<DashboardRole[]>([])
  const [discipline, setDiscipline] = useState('')
  const [flags, setFlags] = useState<MemberType[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const roleOptions = dashboardRoleKeys.filter((role) => role !== 'co-investigator' && (actingRole === 'system-admin' || !secretariatBlocked.includes(role)))
  const outside = origin === 'outside'
  const isMember = roles.includes('irb-reviewer')
  const isPrincipalInvestigator = roles.includes('principal-investigator')

  const roleLabel = (role: DashboardRole) => {
    if (outside && role === 'principal-investigator') return 'Principal Investigator (External researcher)'
    if (outside && role === 'irb-reviewer') return 'IRB Board Member (Non-affiliated)'
    return dashboardRoleLabels[role]
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setErrorMessage(null)
    setSuccessMessage(null)
    if (roles.length === 0) {
      setErrorMessage('Choose at least one role.')
      return
    }
    setSubmitting(true)
    const fullName = String(formData.get('full-name') ?? '').trim()
    const memberTypes = isMember ? [discipline, ...flags, ...(outside ? ['non_affiliated'] : [])].filter(Boolean) : []
    try {
      await invokeFunction('admin-create-user', {
        actingRole,
        fullName,
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
        contactNumber: String(formData.get('contact-number') ?? ''),
        department: outside ? '' : String(formData.get('department') ?? ''),
        institution: outside ? String(formData.get('institution') ?? '') : '',
        controlNumber: String(formData.get('control-number') ?? ''),
        roles,
        memberTypes,
      })
      setSuccessMessage(`The account of ${fullName} was created. Give them the temporary password. They must change it when they first sign in.`)
      form.reset()
      setOrigin('')
      setRoles([])
      setDiscipline('')
      setFlags([])
      onCreated?.()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to create the account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-gray-900">Create an account</h2>
      <p className="mt-1 text-sm text-gray-600">Fill in the person&apos;s details, then tick every role they hold. They get one dashboard tab for each role.</p>
      {(errorMessage || successMessage) && (
        <div className="mt-4">
          <Notice tone={errorMessage ? 'error' : 'success'}>{errorMessage ?? successMessage}</Notice>
        </div>
      )}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-gray-700">
          Full name<RequiredMark />
          <input name="full-name" required autoComplete="off" className={inputClass} />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Email<RequiredMark />
          <input name="email" type="email" required autoComplete="off" className={inputClass} />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Temporary password<RequiredMark />
          <input name="password" type="password" required minLength={12} autoComplete="new-password" className={inputClass} />
          <span className="mt-1 block text-xs font-normal text-gray-500">At least 12 characters</span>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Contact number
          <input name="contact-number" {...contactNumberProps} autoComplete="off" className={inputClass} />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Comes from<RequiredMark />
          <select name="origin" required value={origin} onChange={(event) => setOrigin(event.target.value)} className={inputClass}>
            <option value="" disabled>Select…</option>
            <option value="hau">Holy Angel University</option>
            <option value="outside">Outside HAU</option>
          </select>
        </label>
        {origin === 'hau' && (
          <label className="text-sm font-medium text-gray-700">
            Department<RequiredMark />
            <select name="department" required defaultValue="" className={inputClass}>
              <option value="" disabled>Select…</option>
              {departments.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
          </label>
        )}
        {outside && (
          <label className="text-sm font-medium text-gray-700">
            Institution or community<RequiredMark />
            <input name="institution" required maxLength={150} className={inputClass} />
          </label>
        )}
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-gray-700">Roles<RequiredMark /></legend>
        <div className="mt-3 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {roleOptions.map((role) => (
            <label key={role} className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={roles.includes(role)}
                onChange={(event) => setRoles((current) => (event.target.checked ? [...current, role] : current.filter((value) => value !== role)))}
                className="h-4 w-4 accent-brand"
              />
              {roleLabel(role)}
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-gray-500">The Co-Investigator role is given automatically when a Principal Investigator invites the person to a protocol.</p>
      </fieldset>

      {isMember && (
        <fieldset className="mt-5 rounded-lg border border-gray-200 p-4">
          <legend className="px-1 text-sm font-semibold text-gray-700">Board member type (SOP 1.1)</legend>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">
              Discipline<RequiredMark />
              <select required value={discipline} onChange={(event) => setDiscipline(event.target.value)} className={inputClass}>
                <option value="" disabled>Select…</option>
                <option value="scientist">Scientist</option>
                <option value="non_scientist">Non-scientist</option>
              </select>
            </label>
            <div className="space-y-2 md:pt-7">
              {otherTypes.map((type) => (
                <label key={type} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={flags.includes(type)}
                    onChange={(event) => setFlags((current) => (event.target.checked ? [...current, type] : current.filter((value) => value !== type)))}
                    className="h-4 w-4 accent-brand"
                  />
                  {memberTypeLabels[type]}
                </label>
              ))}
            </div>
          </div>
        </fieldset>
      )}

      {outside && isPrincipalInvestigator && (
        <label className="mt-5 block max-w-md text-sm font-medium text-gray-700">
          Control Number of the MOA<RequiredMark />
          <input name="control-number" required maxLength={30} className={inputClass} />
          <span className="mt-1 block text-xs font-normal text-gray-500">Check the signed MOA before you create the account.</span>
        </label>
      )}

      <button type="submit" disabled={submitting} className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70">
        <Icon noobserver icon="mdi:account-plus-outline" className="text-lg" />
        {submitting ? 'Creating…' : 'Create account'}
      </button>
    </form>
  )
}

export default CreateAccountForm
