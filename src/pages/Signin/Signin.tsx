import { Icon } from '@iconify-icon/react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Notice } from '@/components/FormStates'
import { requireSupabaseClient } from '@/lib/supabase'

const fieldClass =
  'h-11 w-full rounded-md border border-gray-300 bg-white px-3.5 text-sm text-gray-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

function Signin() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSentTo, setResetSentTo] = useState<string | null>(null)
  const [resetBusy, setResetBusy] = useState(false)
  const [resetError, setResetError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    const formData = new FormData(event.currentTarget)

    try {
      await signIn(String(formData.get('email') ?? ''), String(formData.get('password') ?? ''))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  const openReset = () => {
    setResetEmail(email)
    setResetError(null)
    setResetOpen(true)
  }

  const sendResetLink = async () => {
    const target = resetEmail.trim()
    if (!target) {
      setResetError('Enter your registered email.')
      return
    }
    setResetBusy(true)
    setResetError(null)
    try {
      const { error } = await requireSupabaseClient().auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      setResetOpen(false)
      setResetSentTo(target)
    } catch (error) {
      setResetError(error instanceof Error ? error.message : 'Unable to send a password reset email.')
    } finally {
      setResetBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen grid-cols-1 md:grid-cols-[minmax(380px,35%)_1fr] xl:grid-cols-[560px_1fr] font-sans text-gray-900">
      <section className="flex flex-col items-center bg-sidebar px-6 py-5 text-left text-white md:px-12 md:pb-0 md:pt-10.5 xl:items-start xl:px-16 xl:pt-14">
        <div className="w-full max-w-81 xl:max-w-108">
          <a href="/" className="flex w-fit items-center gap-3" aria-label="HAU-IRB home">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold text-sidebar">
              <Icon noobserver icon="mdi:shield-check" className="text-xl" />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold leading-5">HAU-IRB</span>
              <span className="text-xs leading-4 text-white/65">Ethics Review System</span>
            </span>
          </a>

          <div className="mt-13.5 hidden md:block xl:mt-17">
            <h1 className="text-3xl font-bold leading-tight tracking-tight xl:text-[32px] xl:leading-10">
              One login for every role you hold
            </h1>
            <p className="mt-4 text-sm leading-normal text-white/75 xl:mt-5 xl:text-base xl:leading-6">
              If you hold more than one role, your dashboard shows a separate tab for each one.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80 xl:mt-12 xl:space-y-3 xl:text-[15px] xl:leading-[21px]">
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-gold" />
                <span>Submit protocols by uploading the required HAU-IRB files</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-gold" />
                <span>Follow the status of each protocol and its deadlines</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-gold" />
                <span>Submit post-approval reports and receive clearance reminders</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex min-w-0 items-center justify-center bg-white px-6 py-8 md:px-12 md:py-10">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">Sign in</h2>
          <p className="mt-4 text-sm leading-5.5 text-gray-500 xl:mt-6 xl:text-[15px]">
            Use your registered email. An HAU email is accepted.
          </p>

          <form className="mt-5 xl:mt-6" onSubmit={(event) => void handleSubmit(event)}>
            {errorMessage && (
              <div className="mb-4">
                <Notice tone="error">{errorMessage}</Notice>
              </div>
            )}
            <label htmlFor="registered-email" className="mb-1.5 block text-sm leading-5 text-gray-600">
              Registered email
            </label>
            <input
              id="registered-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
            />

            <label htmlFor="password" className="mb-1.5 mt-5 block text-sm leading-5 text-gray-600">
              Password
            </label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className={fieldClass} />

            <div className="mt-6 flex items-center justify-between">
              <label htmlFor="keep-signed-in" className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600">
                <input id="keep-signed-in" name="keep-signed-in" type="checkbox" defaultChecked className="h-4.5 w-4.5 accent-brand" />
                Keep me signed in
              </label>
              <button type="button" onClick={openReset} className="text-sm font-bold text-brand hover:underline">
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 h-10 w-full rounded-md bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 border-t border-gray-200 pt-6">
            <p className="text-sm font-bold leading-5">New here?</p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <Link to="/signup/registered-email" className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
                Create an applicant account
                <Icon noobserver icon="mdi:chevron-right" className="text-base" />
              </Link>
              <Link to="/signup/external-email" className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
                From outside HAU? Sign up with your Control Number
                <Icon noobserver icon="mdi:chevron-right" className="text-base" />
              </Link>
              <Link to="/signup/status" className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
                Already signed up from outside HAU? Check your status
                <Icon noobserver icon="mdi:chevron-right" className="text-base" />
              </Link>
            </div>
            <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-gray-100 px-4 py-3.5 text-sm leading-normal text-gray-500">
              <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-lg" />
              <p>Roles for IRB members and staff are assigned by the System Administrator.</p>
            </div>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset your password"
        description="Enter your registered email. We will send a link to set a new password."
        confirmLabel="Send reset link"
        busy={resetBusy}
        onConfirm={() => void sendResetLink()}
      >
        <div>
          <label htmlFor="reset-email" className="mb-1.5 block text-sm leading-5 text-gray-800">
            Registered email <span className="text-brand" aria-hidden="true">*</span>
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            autoFocus
            value={resetEmail}
            onChange={(event) => setResetEmail(event.target.value)}
            aria-invalid={Boolean(resetError)}
            className={fieldClass}
          />
          {resetError && <p role="alert" className="mt-2 text-sm text-danger">{resetError}</p>}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={resetSentTo !== null}
        onOpenChange={(open) => { if (!open) setResetSentTo(null) }}
        title="Check your email"
        description={`If an account exists for ${resetSentTo ?? ''}, a link to set a new password has been sent. The link expires in 60 minutes.`}
        confirmLabel="Back to sign in"
        hideCancel
        onConfirm={() => setResetSentTo(null)}
      />
    </main>
  )
}

export default Signin
