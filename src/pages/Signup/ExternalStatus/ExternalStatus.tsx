import { useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { Link } from 'react-router-dom'
import { requireSupabaseClient } from '@/lib/supabase'

type ApplicationStatus = 'submitted' | 'in_review' | 'accepted' | 'rejected'

type ApplicationView = {
  email: string
  status: ApplicationStatus
  fullName: string
  institution: string
  contactNumber: string | null
  controlNumber: string
  moaFileName: string | null
  attemptNumber: number
  rejectionMessage: string | null
  updatedAt: string
  canEdit: boolean
}

const statusDetails: Record<ApplicationStatus, { label: string; icon: string; tone: string; text: string }> = {
  submitted: {
    label: 'Submitted',
    icon: 'mdi:send-check-outline',
    tone: 'border-blue-200 bg-blue-50 text-blue-800',
    text: 'Your application is waiting for the System Administrator. You can still edit it until the review starts.',
  },
  in_review: {
    label: 'In review',
    icon: 'mdi:file-search-outline',
    tone: 'border-amber-200 bg-amber-50 text-amber-800',
    text: 'The System Administrator is reviewing your MOA and Control Number. Your application can no longer be edited.',
  },
  accepted: {
    label: 'Accepted',
    icon: 'mdi:check-decagram-outline',
    tone: 'border-green-200 bg-green-50 text-green-800',
    text: 'Your application was accepted. You can now sign in with your email and your registered password, or the password the System Administrator emailed to you.',
  },
  rejected: {
    label: 'Rejected',
    icon: 'mdi:close-octagon-outline',
    tone: 'border-red-200 bg-red-50 text-red-800',
    text: 'Your application was not approved. Read the message below, then update your application and send it again.',
  },
}

const fieldClass = 'flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15'
const inputClass = 'h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none'
const labelClass = 'mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600'

async function callExternalApplication<T>(body: FormData | Record<string, unknown>) {
  const client = requireSupabaseClient()
  const { data, error } = await client.functions.invoke('external-application', { body })
  if (error instanceof FunctionsHttpError) {
    const response: { error?: string } | null = await error.context.json().catch(() => null)
    throw new Error(response?.error ?? error.message)
  }
  if (error) throw error
  return data as T
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(new Date(value))
}

function ExternalStatus() {
  const [application, setApplication] = useState<ApplicationView | null>(null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const run = async (task: () => Promise<void>) => {
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await task()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void run(async () => {
      const result = await callExternalApplication<ApplicationView>({ action: 'status', email, code })
      setApplication(result)
      setEditing(false)
    })
  }

  const handleResend = () => {
    if (!email.trim()) {
      setErrorMessage('Enter the email you used for the External sign-up.')
      return
    }
    void run(async () => {
      const result = await callExternalApplication<{ message: string }>({ action: 'resend-code', email })
      setSuccessMessage(result.message)
    })
  }

  const handleUpdate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    if (password && password !== String(form.get('confirm-password') ?? '')) {
      setErrorMessage('The passwords do not match.')
      return
    }
    form.delete('confirm-password')
    form.set('action', 'update')
    form.set('email', email)
    form.set('code', code)
    void run(async () => {
      const result = await callExternalApplication<ApplicationView>(form)
      const wasRejected = application?.status === 'rejected'
      setApplication(result)
      setEditing(false)
      setSuccessMessage(wasRejected ? 'Your application was sent again for review.' : 'Your changes were saved.')
    })
  }

  const details = application ? statusDetails[application.status] : null

  return (
    <main className="grid min-h-screen grid-cols-1 md:min-w-5xl md:grid-cols-[minmax(380px,35%)_1fr] font-sans text-slate-900">
      <section className="flex flex-col items-center bg-[#4A0F1B] px-6 py-5 text-left text-white md:px-12 md:pb-0 md:pt-10.5">
        <div className="w-full max-w-81">
          <a href="/" className="flex w-fit items-center gap-3" aria-label="HAU-IRB home">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d4a31b] text-[#4d101c]">
              <Icon noobserver icon="mdi:shield-check" className="text-xl" />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold leading-5">HAU-IRB</span>
              <span className="text-sm leading-5 text-white/65">Ethics Review System</span>
            </span>
          </a>

          <div className="mt-13.5 hidden md:block">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">Check your External sign-up</h1>
            <p className="mt-4 text-sm leading-normal text-white/75">
              Use the email you signed up with and the status code we emailed to you.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80">
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Your status code stays the same. Use "Email my code again" if you lost it.</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>You can edit your application while it is submitted, and update it after a rejection.</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Once the review starts, your application can no longer be edited.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex justify-center bg-white px-6 py-8 md:px-12 md:py-10">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">Sign-up status</h2>
          <p className="mt-2 text-sm leading-5 text-slate-500">
            Enter your email and status code to see where your application is.
          </p>

          {errorMessage && (
            <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p role="status" className="mt-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
              {successMessage}
            </p>
          )}

          {!application && (
            <form className="mt-4" onSubmit={handleLookup}>
              <label htmlFor="status-email" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                Email address <span className="text-[#921f32]">*</span>
              </label>
              <div className={fieldClass}>
                <Icon noobserver icon="mdi:email-outline" className="shrink-0 text-xl text-slate-500" />
                <input
                  id="status-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClass}
                />
              </div>

              <label htmlFor="status-code" className={labelClass}>
                Status code <span className="text-[#921f32]">*</span>
              </label>
              <div className={fieldClass}>
                <Icon noobserver icon="mdi:key-outline" className="shrink-0 text-xl text-slate-500" />
                <input
                  id="status-code"
                  type="text"
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="XXXXX-XXXXX"
                  className={`${inputClass} uppercase tracking-widest`}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-4 h-11 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70"
              >
                {submitting ? 'Checking…' : 'Check status'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleResend}
                className="mt-2 h-11 w-full rounded-md border border-slate-300 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-wait disabled:opacity-70"
              >
                Email my code again
              </button>
            </form>
          )}

          {application && details && (
            <div className="mt-4">
              <div className={`flex items-start gap-3 rounded-lg border px-4 py-3 ${details.tone}`}>
                <Icon noobserver icon={details.icon} className="mt-0.5 shrink-0 text-2xl" />
                <div>
                  <p className="text-sm font-bold">{details.label}</p>
                  <p className="mt-1 text-sm leading-5">{details.text}</p>
                </div>
              </div>

              {application.status === 'rejected' && application.rejectionMessage && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Message from the System Administrator</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-5 text-slate-800">{application.rejectionMessage}</p>
                </div>
              )}

              {!editing && (
                <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-2">
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Name</dt>
                  <dd className="text-slate-800">{application.fullName}</dd>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Institution</dt>
                  <dd className="text-slate-800">{application.institution}</dd>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Contact number</dt>
                  <dd className="text-slate-800">{application.contactNumber ?? 'Not given'}</dd>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Control Number</dt>
                  <dd className="text-slate-800">{application.controlNumber}</dd>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">MOA scan</dt>
                  <dd className="text-slate-800">{application.moaFileName ?? 'Not uploaded'}</dd>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Attempt</dt>
                  <dd className="text-slate-800">{application.attemptNumber}</dd>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Last updated</dt>
                  <dd className="text-slate-800">{formatDateTime(application.updatedAt)}</dd>
                </dl>
              )}

              {editing && (
                <form className="mt-2" onSubmit={handleUpdate}>
                  <label htmlFor="edit-full-name" className={labelClass}>
                    Full name <span className="text-[#921f32]">*</span>
                  </label>
                  <div className={fieldClass}>
                    <Icon noobserver icon="mdi:account-outline" className="shrink-0 text-xl text-slate-500" />
                    <input id="edit-full-name" name="fullName" type="text" required defaultValue={application.fullName} className={inputClass} />
                  </div>

                  <label htmlFor="edit-institution" className={labelClass}>
                    Institution <span className="text-[#921f32]">*</span>
                  </label>
                  <div className={fieldClass}>
                    <Icon noobserver icon="mdi:domain" className="shrink-0 text-xl text-slate-500" />
                    <input id="edit-institution" name="institution" type="text" required defaultValue={application.institution} className={inputClass} />
                  </div>

                  <label htmlFor="edit-contact-number" className={labelClass}>
                    Contact number
                  </label>
                  <div className={fieldClass}>
                    <Icon noobserver icon="mdi:phone-outline" className="shrink-0 text-xl text-slate-500" />
                    <input id="edit-contact-number" name="contactNumber" type="tel" defaultValue={application.contactNumber ?? ''} className={inputClass} />
                  </div>

                  <label htmlFor="edit-control-number" className={labelClass}>
                    Control Number <span className="text-[#921f32]">*</span>
                  </label>
                  <div className={fieldClass}>
                    <Icon noobserver icon="mdi:key-outline" className="shrink-0 text-xl text-slate-500" />
                    <input id="edit-control-number" name="controlNumber" type="text" required defaultValue={application.controlNumber} className={inputClass} />
                  </div>

                  <label htmlFor="edit-moa" className={labelClass}>
                    Scanned copy of the signed MOA {application.status === 'rejected' && <span className="text-[#921f32]">*</span>}
                  </label>
                  <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-2 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
                    <Icon noobserver icon="mdi:file-upload-outline" className="shrink-0 text-xl text-slate-500" />
                    <input
                      id="edit-moa"
                      name="moa"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      required={application.status === 'rejected'}
                      className="min-w-0 flex-1 text-xs text-slate-700 file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                    />
                  </div>
                  <p className="mt-1 text-xs leading-4 text-slate-500">
                    {application.status === 'rejected'
                      ? 'Upload the MOA again. PDF, JPG or PNG, up to 10 MB. Your earlier upload is kept as history.'
                      : 'Leave empty to keep your current upload. PDF, JPG or PNG, up to 10 MB.'}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="edit-password" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                        New password
                      </label>
                      <div className={fieldClass}>
                        <Icon noobserver icon="mdi:lock-outline" className="shrink-0 text-xl text-slate-500" />
                        <input id="edit-password" name="password" type="password" autoComplete="new-password" minLength={12} className={inputClass} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="edit-confirm-password" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                        Confirm new password
                      </label>
                      <div className={fieldClass}>
                        <Icon noobserver icon="mdi:lock-check-outline" className="shrink-0 text-xl text-slate-500" />
                        <input id="edit-confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={12} className={inputClass} />
                      </div>
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-4 text-slate-500">Leave empty to keep your password. At least 12 characters.</p>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-4 h-11 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70"
                  >
                    {submitting ? 'Saving…' : application.status === 'rejected' ? 'Send application again' : 'Save changes'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setEditing(false)}
                    className="mt-2 h-11 w-full rounded-md border border-slate-300 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {!editing && (
                <div className="mt-5 flex flex-col gap-2">
                  {application.canEdit && (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="h-11 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827]"
                    >
                      {application.status === 'rejected' ? 'Update and send again' : 'Edit application'}
                    </button>
                  )}
                  {application.status === 'accepted' && (
                    <Link
                      to="/signin"
                      className="flex h-11 w-full items-center justify-center rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827]"
                    >
                      Sign in
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setApplication(null)
                      setSuccessMessage(null)
                      setErrorMessage(null)
                    }}
                    className="h-11 w-full rounded-md border border-slate-300 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Check another application
                  </button>
                </div>
              )}
            </div>
          )}

          <p className="mt-4 text-center text-sm font-semibold text-[#921f32]">
            No application yet?{' '}
            <a href="/signup/external-email" className="hover:underline">
              External sign-up
            </a>
          </p>
        </div>
      </section>
    </main>
  )
}

export default ExternalStatus
