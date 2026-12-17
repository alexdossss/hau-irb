import { useState, type FormEvent } from 'react'
import { useAuth } from '@/auth/useAuth'
import { Notice, RequiredMark } from '@/components/FormStates'
import { dashboardRoleLabels } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import { contactNumberProps, inputClass, isOutsideHau, memberTypeLabels, passwordProblem, piTypeLabels } from './accountText'
import ChangePasswordFields from './ChangePasswordFields'

type Message = { tone: 'error' | 'success'; text: string }

function MyAccount() {
  const { user, profile, roles, refreshProfile } = useAuth()
  const [busy, setBusy] = useState(false)
  const [detailsMessage, setDetailsMessage] = useState<Message | null>(null)
  const [passwordMessage, setPasswordMessage] = useState<Message | null>(null)

  if (!user || !profile) return null

  const saveDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const fullName = String(formData.get('full-name') ?? '').trim()
    const contactNumber = String(formData.get('contact-number') ?? '').trim()
    if (!fullName) {
      setDetailsMessage({ tone: 'error', text: 'Full name is required.' })
      return
    }
    setBusy(true)
    setDetailsMessage(null)
    try {
      const { error } = await requireSupabaseClient().from('users').update({ full_name: fullName, contact_number: contactNumber || null }).eq('id', user.id)
      if (error) throw new Error(error.message)
      await refreshProfile()
      setDetailsMessage({ tone: 'success', text: 'Your details were saved.' })
    } catch (error) {
      setDetailsMessage({ tone: 'error', text: error instanceof Error ? error.message : 'Unable to save your details.' })
    } finally {
      setBusy(false)
    }
  }

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const password = String(formData.get('new-password') ?? '')
    const problem = passwordProblem(password, String(formData.get('confirm-password') ?? ''))
    if (problem) {
      setPasswordMessage({ tone: 'error', text: problem })
      return
    }
    setBusy(true)
    setPasswordMessage(null)
    try {
      const client = requireSupabaseClient()
      const { error: currentError } = await client.auth.signInWithPassword({ email: profile.email, password: String(formData.get('current-password') ?? '') })
      if (currentError) throw new Error('Your current password is not correct.')
      const { error } = await client.auth.updateUser({ password })
      if (error) throw error
      form.reset()
      setPasswordMessage({ tone: 'success', text: 'Your password was changed.' })
    } catch (error) {
      setPasswordMessage({ tone: 'error', text: error instanceof Error ? error.message : 'Unable to change your password.' })
    } finally {
      setBusy(false)
    }
  }

  const facts: Array<{ label: string; value: string }> = [
    { label: 'Email', value: profile.email },
    { label: 'Public Account ID', value: profile.public_account_id },
    isOutsideHau(profile)
      ? { label: 'Institution', value: profile.external_institution ?? 'Not set' }
      : { label: 'Department', value: profile.institutional_affiliation ?? 'Not set' },
    { label: 'Roles', value: roles.map((role) => dashboardRoleLabels[role]).join(', ') },
  ]
  if (profile.pi_type) facts.push({ label: 'Researcher type', value: piTypeLabels[profile.pi_type] })
  if (profile.member_types.length > 0) {
    facts.push({ label: 'Board member type', value: profile.member_types.map((type) => memberTypeLabels[type]).join(', ') })
  }

  return (
    <section className="mx-auto max-w-[1000px] space-y-6 pb-10">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">My account</h1>
        <p className="mt-2 text-base text-gray-600">Keep your name and contact number up to date here. Every protocol uses these details.</p>
      </header>

      <form key={`${profile.full_name}|${profile.contact_number}`} onSubmit={(event) => void saveDetails(event)} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Your details</h2>
        {detailsMessage && (
          <div className="mt-4">
            <Notice tone={detailsMessage.tone}>{detailsMessage.text}</Notice>
          </div>
        )}
        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="font-medium text-gray-500">{label}</dt>
              <dd className="mt-1 break-words text-gray-900">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-200 pt-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">
            Full name<RequiredMark />
            <input name="full-name" required defaultValue={profile.full_name} autoComplete="name" className={inputClass} />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Contact number
            <input name="contact-number" {...contactNumberProps} defaultValue={profile.contact_number ?? ''} autoComplete="tel" className={inputClass} />
          </label>
        </div>
        <p className="mt-3 text-xs text-gray-500">To change your email, department or institution, contact the System Administrator.</p>
        <button type="submit" disabled={busy} className="mt-5 h-11 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          Save details
        </button>
      </form>

      <form onSubmit={(event) => void savePassword(event)} className="max-w-xl space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Change password</h2>
        {passwordMessage && <Notice tone={passwordMessage.tone}>{passwordMessage.text}</Notice>}
        <label className="block text-sm font-medium text-gray-700">
          Current password<RequiredMark />
          <input name="current-password" type="password" required autoComplete="current-password" className={inputClass} />
        </label>
        <ChangePasswordFields />
        <button type="submit" disabled={busy} className="h-11 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          Change password
        </button>
      </form>
    </section>
  )
}

export default MyAccount
