import { useEffect, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { requireSupabaseClient } from '@/lib/supabase'

function ResetPassword() {
  const [recoveryReady, setRecoveryReady] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    const hashParameters = new URLSearchParams(window.location.hash.slice(1))
    return hashParameters.get('error_description')?.replace(/\+/g, ' ') ?? null
  })
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const client = requireSupabaseClient()
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (active && event === 'PASSWORD_RECOVERY' && session) {
        setRecoveryReady(true)
        setErrorMessage(null)
      }
    })

    const hashParameters = new URLSearchParams(window.location.hash.slice(1))
    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setErrorMessage(error.message)
      } else if (data.session && hashParameters.has('access_token')) {
        setRecoveryReady(true)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const requestRecovery = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    const formData = new FormData(event.currentTarget)

    try {
      const email = String(formData.get('email') ?? '').trim()
      const { error } = await requireSupabaseClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      setSuccessMessage('If an account exists for that email, a password reset link has been sent.')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send a password reset email.')
    } finally {
      setSubmitting(false)
    }
  }

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    const formData = new FormData(event.currentTarget)
    const password = String(formData.get('password') ?? '')
    const confirmation = String(formData.get('confirm-password') ?? '')

    if (password.length < 12) {
      setErrorMessage('Password must be at least 12 characters.')
      setSubmitting(false)
      return
    }
    if (password !== confirmation) {
      setErrorMessage('The passwords do not match.')
      setSubmitting(false)
      return
    }

    try {
      const { error } = await requireSupabaseClient().auth.updateUser({ password })
      if (error) throw error
      setSuccessMessage('Your password has been updated. You can now sign in with your new password.')
      setRecoveryReady(false)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update your password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 md:min-w-5xl md:px-10 md:py-12 font-sans text-slate-900">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
        <Link to="/signin" className="inline-flex items-center gap-2 text-sm font-semibold text-[#921f32] hover:underline">
          <Icon noobserver icon="mdi:arrow-left" className="text-lg" />
          Back to sign in
        </Link>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">
          {recoveryReady ? 'Set a new password' : 'Reset your password'}
        </h1>
        <p className="mt-3 text-base leading-6 text-slate-600">
          {recoveryReady
            ? 'Choose a new password for your HAU-IRB account.'
            : 'Enter the email address associated with your account and we will send a reset link.'}
        </p>

        {errorMessage && (
          <p role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p role="status" className="mt-6 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {successMessage}
          </p>
        )}

        {!successMessage && (recoveryReady ? (
          <form className="mt-6 space-y-4" onSubmit={(event) => void updatePassword(event)}>
            <label className="block text-sm font-medium text-slate-700" htmlFor="password">
              New password
              <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className="mt-2 h-12 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15" />
            </label>
            <label className="block text-sm font-medium text-slate-700" htmlFor="confirm-password">
              Confirm new password
              <input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={12} required className="mt-2 h-12 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15" />
            </label>
            <button type="submit" disabled={submitting} className="h-12 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70">
              {submitting ? 'Updating password…' : 'Update password'}
            </button>
          </form>
        ) : !successMessage ? (
          <form className="mt-6 space-y-4" onSubmit={(event) => void requestRecovery(event)}>
            <label className="block text-sm font-medium text-slate-700" htmlFor="email">
              Registered email
              <input id="email" name="email" type="email" autoComplete="email" required className="mt-2 h-12 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15" />
            </label>
            <button type="submit" disabled={submitting} className="h-12 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70">
              {submitting ? 'Sending reset link…' : 'Send reset link'}
            </button>
          </form>
        ) : null)}

        {successMessage && (
          <Link to="/signin" className="mt-6 inline-flex font-semibold text-[#921f32] hover:underline">
            Continue to sign in
          </Link>
        )}
      </section>
    </main>
  )
}

export default ResetPassword
