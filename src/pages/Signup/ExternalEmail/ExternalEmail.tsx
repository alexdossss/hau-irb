import { useEffect, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { invokeFunction } from '@/features/protocols/protocolFiles'

type SubmitResult = { status: string; reapplied: boolean; emailSent: boolean; statusCode?: string }

function ExternalEmail() {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [codeMessage, setCodeMessage] = useState<string | null>(null)
  const [emailCodeRequired, setEmailCodeRequired] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)

  useEffect(() => {
    void invokeFunction<{ emailCodeRequired: boolean }>('external-application', { action: 'settings' })
      .then((settings) => setEmailCodeRequired(settings.emailCodeRequired))
      .catch(() => setEmailCodeRequired(false))
  }, [])

  const sendEmailCode = (email: string) => {
    if (!email.trim()) {
      setErrorMessage('Enter your email address first.')
      return
    }
    setErrorMessage(null)
    void invokeFunction<{ message: string }>('external-application', { action: 'send-verification', email })
      .then((response) => setCodeMessage(response.message))
      .catch((error: unknown) => setErrorMessage(error instanceof Error ? error.message : 'Unable to send the code.'))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    if (password.length < 12) {
      setErrorMessage('Password must be at least 12 characters.')
      return
    }
    if (password !== String(form.get('confirm-password') ?? '')) {
      setErrorMessage('The passwords do not match.')
      return
    }
    if (!form.get('privacy-consent')) {
      setErrorMessage('Please agree to the personal data processing notice to continue.')
      return
    }

    const body = new FormData()
    body.set('action', 'submit')
    body.set('email', String(form.get('email') ?? '').trim())
    body.set('fullName', String(form.get('full-name') ?? '').trim())
    body.set('institution', String(form.get('institution') ?? '').trim())
    body.set('contactNumber', String(form.get('contact-number') ?? '').trim())
    body.set('controlNumber', String(form.get('control-number') ?? '').trim())
    body.set('password', password)
    body.set('privacyConsent', 'true')
    body.set('emailCode', String(form.get('email-code') ?? '').trim())
    const moa = form.get('signed-moa')
    if (moa instanceof File && moa.size > 0) {
      body.set('moa', moa)
    }

    setSubmitting(true)
    setErrorMessage(null)
    try {
      setResult(await invokeFunction<SubmitResult>('external-application', body))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send your sign-up.')
    } finally {
      setSubmitting(false)
    }
  }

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
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Sign up as an External applicant
            </h1>
            <p className="mt-4 text-sm leading-normal text-white/75">
              For researchers from institutions with an approved memorandum of agreement (MOA) with Holy Angel University.
            </p>
            <ul className="mt-9 space-y-4 text-sm leading-normal text-white/80">
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>The MOA is processed with the University Research Office, outside this system.</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>The Office sends a Control Number after the MOA is approved. One Control Number is issued for each MOA.</span>
              </li>
              <li className="flex items-start gap-2">
                <Icon noobserver icon="mdi:check-bold" className="mt-0.5 shrink-0 text-base text-[#d4a31b]" />
                <span>Approval of your account and any related fee follow the arrangements of the HAU-IRB and the University Research Office. No payment is made in this system.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex justify-center bg-white px-6 py-8 md:px-12 md:py-10">
        <div className="w-full max-w-110">
          <h2 className="text-[28px] font-bold leading-9 tracking-tight">External sign-up</h2>
          <p className="mt-2 text-sm leading-5 text-slate-500">
            Enter your Control Number and upload a scanned copy of the signed MOA.
          </p>

          {result ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-800">
                <Icon noobserver icon="mdi:send-check-outline" className="mt-0.5 shrink-0 text-2xl" />
                <div className="text-sm leading-5">
                  <p className="font-bold">{result.reapplied ? 'Your updated sign-up was sent' : 'Your sign-up was sent'}</p>
                  <p className="mt-1">The System Administrator will review your MOA and Control Number.</p>
                </div>
              </div>
              {result.statusCode ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your status code</p>
                  <p className="mt-1 text-2xl font-bold tracking-widest text-slate-900">{result.statusCode}</p>
                  <p className="mt-1 text-xs text-slate-500">Email is not set up yet, so keep this code. You need it with your email to check your sign-up.</p>
                </div>
              ) : (
                <p className="text-sm text-slate-600">We emailed your status code. Use it with your email to check your sign-up.</p>
              )}
              <Link to="/signup/status" className="flex h-11 w-full items-center justify-center rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827]">
                Check sign-up status
              </Link>
            </div>
          ) : (
          <form className="mt-4" onSubmit={(event) => void handleSubmit(event)}>
            {errorMessage && (
              <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {errorMessage}
              </p>
            )}
            <label htmlFor="full-name" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
              Full name <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:account-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="full-name"
                required
                name="full-name"
                type="text"
                autoComplete="name"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="email-address" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Email address <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:email-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="email-address"
                required
                name="email"
                type="email"
                autoComplete="email"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">
              This becomes your login and receives the notifications.
            </p>
            {emailCodeRequired && (
              <>
                <label htmlFor="email-code" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
                  Email code <span className="text-[#921f32]">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="flex h-11 flex-1 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
                    <Icon noobserver icon="mdi:numeric" className="shrink-0 text-xl text-slate-500" />
                    <input id="email-code" name="email-code" type="text" inputMode="numeric" autoComplete="one-time-code" required className="h-full min-w-0 flex-1 bg-transparent text-sm tracking-[0.3em] text-slate-800 outline-none" />
                  </div>
                  <button
                    type="button"
                    onClick={(event) => sendEmailCode(String(new FormData(event.currentTarget.form ?? undefined).get('email') ?? ''))}
                    className="h-11 shrink-0 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Send code
                  </button>
                </div>
                {codeMessage && <p className="mt-1 text-xs leading-4 text-green-700">{codeMessage}</p>}
              </>
            )}

            <label htmlFor="institution" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Institution <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:domain" className="shrink-0 text-xl text-slate-500" />
              <input
                id="institution"
                required
                name="institution"
                type="text"
                autoComplete="organization"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="contact-number" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Contact number <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:phone-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="contact-number"
                name="contact-number"
                type="tel"
                autoComplete="tel"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>

            <label htmlFor="control-number" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Control Number <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-md border border-slate-300 px-3.5 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:key-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="control-number"
                required
                name="control-number"
                type="text"
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">
              Sent by the University Research Office after the MOA is approved.
            </p>

            <label htmlFor="signed-moa" className="mb-1 mt-3 block text-sm font-medium leading-5 text-slate-600">
              Scanned copy of the signed MOA <span className="text-[#921f32]">*</span>
            </label>
            <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-2 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
              <Icon noobserver icon="mdi:file-upload-outline" className="shrink-0 text-xl text-slate-500" />
              <input
                id="signed-moa"
                required
                name="signed-moa"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="min-w-0 flex-1 text-xs text-slate-700 file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
              />
            </div>
            <p className="mt-1 text-xs leading-4 text-slate-500">PDF, JPG or PNG, up to 10 MB</p>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                  Password <span className="text-[#921f32]">*</span>
                </label>
                <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-3 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
                  <Icon noobserver icon="mdi:lock-outline" className="shrink-0 text-xl text-slate-500" />
                  <input
                    id="password"
                required
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="confirm-password" className="mb-1 block text-sm font-medium leading-5 text-slate-600">
                  Confirm password <span className="text-[#921f32]">*</span>
                </label>
                <div className="flex h-11 items-center gap-2 rounded-md border border-slate-300 px-3 focus-within:border-[#921f32] focus-within:ring-2 focus-within:ring-[#921f32]/15">
                  <Icon noobserver icon="mdi:lock-check-outline" className="shrink-0 text-xl text-slate-500" />
                  <input
                    id="confirm-password"
                required
                    name="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none"
                  />
                </div>
              </div>
            </div>

            <label htmlFor="privacy-consent" className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
              <input
                id="privacy-consent"
                name="privacy-consent"
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-[#921f32]"
              />
              <span>
                I agree to the processing of my personal data under the Data Privacy Act of 2012 (Republic Act No. 10173).
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-4 h-11 w-full rounded-md bg-[#921f32] text-sm font-semibold text-white transition-colors hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? 'Sending…' : 'Submit sign-up'}
            </button>
          </form>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs leading-4 text-slate-600">
            <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-base text-blue-600" />
            <p>
              Your sign-up is sent to the System Administrator, who checks your MOA and Control Number. Already signed up? <Link to="/signup/status" className="font-semibold text-[#921f32] hover:underline">Check your status</Link>.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default ExternalEmail
