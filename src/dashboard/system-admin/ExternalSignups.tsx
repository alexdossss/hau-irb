import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import { inputClass } from '@/features/accounts/accountText'
import { invokeFunction } from '@/features/protocols/protocolFiles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

type SignupStatus = Database['public']['Enums']['external_application_status']
type Action = 'mark-in-review' | 'accept' | 'reject'

const statusLabels: Record<SignupStatus, { label: string; tone: string }> = {
  submitted: { label: 'New', tone: 'bg-blue-50 text-blue-800' },
  in_review: { label: 'In review', tone: 'bg-amber-50 text-amber-900' },
  accepted: { label: 'Accepted', tone: 'bg-green-50 text-green-800' },
  rejected: { label: 'Rejected', tone: 'bg-red-50 text-red-800' },
}

const doneMessages: Record<Action, string> = {
  'mark-in-review': 'The sign-up is now in review. The researcher can no longer edit it.',
  accept: 'The account was created. The researcher signs in with their email and registered password.',
  reject: 'The sign-up was rejected. The researcher can read your message and send it again.',
}

async function fetchSignups() {
  const { data, error } = await requireSupabaseClient()
    .from('external_applications')
    .select('id, email, full_name, institution, contact_number, control_number, moa_file_path, status, attempt_number, rejection_message, updated_at')
    .order('updated_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

type Signup = Awaited<ReturnType<typeof fetchSignups>>[number]

function ExternalSignups() {
  const [signups, setSignups] = useState<Signup[]>([])
  const [filter, setFilter] = useState('open')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [pending, setPending] = useState<{ signup: Signup; action: 'accept' | 'reject' } | null>(null)
  const [rejection, setRejection] = useState('')

  const load = useCallback(async () => {
    try {
      setSignups(await fetchSignups())
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the sign-ups.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const run = async (signup: Signup, action: Action, message?: string) => {
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await invokeFunction('review-external-application', { action, applicationId: signup.id, message })
      setSuccessMessage(doneMessages[action])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update this sign-up.')
    } finally {
      setPending(null)
      setRejection('')
      await load()
      setBusy(false)
    }
  }

  const openMoa = async (path: string) => {
    setErrorMessage(null)
    const { data, error } = await requireSupabaseClient().storage.from('moa-scans').createSignedUrl(path, 120)
    if (error) {
      setErrorMessage('The MOA scan could not be opened.')
      return
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  const shown = signups.filter((signup) => filter === 'all' || (filter === 'open' ? signup.status === 'submitted' || signup.status === 'in_review' : signup.status === filter))

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">External researcher sign-ups</h1>
          <p className="mt-2 text-base text-gray-600">Check the signed MOA and the Control Number, then accept or reject each sign-up.</p>
        </div>
        <label className="w-full text-sm font-medium text-gray-700 sm:w-56">
          Show
          <select value={filter} onChange={(event) => setFilter(event.target.value)} className={inputClass}>
            <option value="open">Waiting for you</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="all">All sign-ups</option>
          </select>
        </label>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <LoadingState label="Loading sign-ups…" />
        ) : shown.length === 0 ? (
          <EmptyState title="No sign-ups to show." description="New sign-ups from researchers outside HAU appear here." />
        ) : (
          <ul className="divide-y divide-gray-200">
            {shown.map((signup) => {
              const facts = [
                { label: 'Institution', value: signup.institution },
                { label: 'Control Number', value: signup.control_number },
                { label: 'Contact number', value: signup.contact_number ?? 'Not given' },
                { label: 'Last updated', value: `${new Date(signup.updated_at).toLocaleDateString('en-PH', { dateStyle: 'medium' })} (attempt ${signup.attempt_number})` },
              ]
              return (
                <li key={signup.id} className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words text-base font-semibold text-gray-900">{signup.full_name}</h2>
                      <p className="mt-1 break-words text-sm text-gray-600">{signup.email}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusLabels[signup.status].tone}`}>{statusLabels[signup.status].label}</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    {facts.map(({ label, value }) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-xs text-gray-500">{label}</dt>
                        <dd className="mt-1 break-words text-gray-900">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {signup.status === 'rejected' && signup.rejection_message && (
                    <p className="mt-3 whitespace-pre-line text-sm text-gray-700">
                      <span className="font-semibold">Your message:</span> {signup.rejection_message}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => void openMoa(signup.moa_file_path)} className="inline-flex h-10 items-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                      <Icon noobserver icon="mdi:file-document-outline" className="text-lg" />
                      Open the signed MOA
                    </button>
                    {signup.status === 'submitted' && (
                      <button type="button" disabled={busy} onClick={() => void run(signup, 'mark-in-review')} className="h-10 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                        Start review
                      </button>
                    )}
                    {signup.status === 'in_review' && (
                      <>
                        <button type="button" disabled={busy} onClick={() => setPending({ signup, action: 'accept' })} className="h-10 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                          Accept
                        </button>
                        <button type="button" disabled={busy} onClick={() => setPending({ signup, action: 'reject' })} className="h-10 rounded-md border border-red-300 px-4 text-sm font-semibold text-danger hover:bg-red-50 disabled:opacity-60">
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => { if (!open) setPending(null) }}
        title={pending?.action === 'reject' ? 'Reject this sign-up?' : 'Accept this sign-up?'}
        description={pending?.action === 'reject'
          ? `${pending.signup.full_name} can read this message, correct the sign-up and send it again.`
          : `This creates a Principal Investigator account for ${pending?.signup.full_name ?? ''} as an External researcher.`}
        confirmLabel={pending?.action === 'reject' ? 'Reject sign-up' : 'Accept and create account'}
        tone={pending?.action === 'reject' ? 'danger' : 'primary'}
        confirmDisabled={pending?.action === 'reject' && !rejection.trim()}
        busy={busy}
        onConfirm={() => { if (pending) void run(pending.signup, pending.action, rejection.trim()) }}
      >
        {pending?.action === 'reject' && (
          <label className="block text-sm font-medium text-gray-700">
            Message to the researcher
            <textarea value={rejection} onChange={(event) => setRejection(event.target.value)} rows={4} className="mt-1.5 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
          </label>
        )}
      </ConfirmDialog>
    </section>
  )
}

export default ExternalSignups
