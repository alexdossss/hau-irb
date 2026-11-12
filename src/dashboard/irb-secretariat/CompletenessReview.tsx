import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { FieldError, LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import DocumentsList from '@/features/protocols/DocumentsList'
import RequirementsPanel from '@/features/protocols/RequirementsPanel'
import StatusBadge from '@/features/protocols/StatusBadge'
import StatusTimeline from '@/features/protocols/StatusTimeline'
import { invokeFunction } from '@/features/protocols/protocolFiles'
import {
  formatDateTime,
  screeningQuestions,
  type DocumentWithVersions,
  type Protocol,
  type Requirement,
  type StatusHistoryEntry,
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

type CompletenessCheck = Database['public']['Tables']['completeness_checks']['Row']
type Proponent = {
  full_name: string
  email: string
  institutional_affiliation: string | null
  external_institution: string | null
  control_number: string | null
  public_account_id: string
}

function CompletenessReview({ protocolId }: { protocolId: string }) {
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [proponent, setProponent] = useState<Proponent | null>(null)
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [checks, setChecks] = useState<CompletenessCheck[]>([])
  const [result, setResult] = useState<'complete' | 'incomplete'>('complete')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, answersResult, documentsResult, requirementsResult, historyResult, checksResult] = await Promise.all([
        client
          .from('protocols')
          .select('*, proponent:users!protocols_pi_user_id_fkey(full_name, email, institutional_affiliation, external_institution, control_number, public_account_id)')
          .eq('id', protocolId)
          .single(),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
        client.rpc('get_protocol_requirements', { p_protocol_id: protocolId }),
        client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at'),
        client.from('completeness_checks').select('*').eq('protocol_id', protocolId).order('created_at', { ascending: false }),
      ])
      if (protocolResult.error) throw protocolResult.error
      if (answersResult.error) throw answersResult.error
      if (documentsResult.error) throw documentsResult.error
      if (requirementsResult.error) throw requirementsResult.error
      if (historyResult.error) throw historyResult.error
      if (checksResult.error) throw checksResult.error
      const { proponent: owner, ...protocolRow } = protocolResult.data as Protocol & { proponent: Proponent | null }
      setProtocol(protocolRow)
      setProponent(owner)
      setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
      setDocuments(documentsResult.data)
      setRequirements(requirementsResult.data)
      setHistory(historyResult.data)
      setChecks(checksResult.data)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the submission.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const requestDecision = () => {
    if (result === 'incomplete' && !reason.trim()) {
      setReasonError('Give the reason the submission is incomplete. It is sent to the PI.')
      return
    }
    setReasonError(null)
    setConfirmOpen(true)
  }

  const decide = async () => {
    const justification = reason.trim()
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const { data: code, error } = await requireSupabaseClient().rpc('review_completeness', {
        p_protocol_id: protocolId,
        p_result: result,
        p_justification: justification || undefined,
      })
      if (error) throw error
      if (result === 'complete') {
        const letter = await invokeFunction<{ emailSent: boolean }>('send-acknowledgment-letter', { protocolId }).catch(() => ({ emailSent: false }))
        setSuccessMessage(
          `Logged as protocol ${code}. ${letter.emailSent ? 'The Acknowledgment Letter was emailed to the PI.' : 'The Acknowledgment Letter was not emailed because email is not set up yet; the PI sees an in-app notice.'}`,
        )
      } else {
        setSuccessMessage('The submission was returned to the PI as incomplete.')
      }
      setReason('')
      setConfirmOpen(false)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the completeness check.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <section className="mx-auto max-w-[1400px]"><LoadingState label="Loading submission…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-[1400px] py-6">
        <Notice tone="error">{errorMessage ?? 'Submission not found.'}</Notice>
      </section>
    )
  }

  const pendingCheck = checks.find((check) => check.secretariat_result === null)
  const latestCheck = checks[0]
  const isExternal = Boolean(proponent?.external_institution || proponent?.control_number)

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <Link to={`${dashboardRolePaths['irb-secretariat']}/applications`} className="text-sm font-semibold text-[#921f32] hover:underline">Back to submissions</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{protocol.study_title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusBadge status={protocol.status} />
          <span className="text-sm text-slate-600">{protocol.protocol_code ? `Protocol code ${protocol.protocol_code}` : 'Code is assigned when completeness is confirmed'}</span>
        </div>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="order-2 min-w-0 space-y-6 lg:order-1">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">Proponent and study</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-2">
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Principal Investigator</dt>
              <dd className="break-words text-slate-800">{proponent?.full_name} · <span className="break-all">{proponent?.email}</span></dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Public Account ID</dt>
              <dd className="text-slate-800">{proponent?.public_account_id}</dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">{isExternal ? 'Institution' : 'Department'}</dt>
              <dd className="text-slate-800">{(isExternal ? proponent?.external_institution : proponent?.institutional_affiliation) ?? 'Not set'}</dd>
              {isExternal && (
                <>
                  <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">MOA Control Number</dt>
                  <dd className="text-slate-800">{proponent?.control_number ?? 'Not recorded'} (MOA checked when the account was approved)</dd>
                </>
              )}
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Submitted</dt>
              <dd className="text-slate-800">{formatDateTime(protocol.submitted_at)}</dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Research objectives</dt>
              <dd className="whitespace-pre-line text-slate-800">{protocol.research_objectives ?? 'Not given'}</dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Methodology</dt>
              <dd className="whitespace-pre-line text-slate-800">{protocol.methodology_summary ?? 'Not given'}</dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Target participants</dt>
              <dd className="whitespace-pre-line text-slate-800">{protocol.target_participants ?? 'Not given'}</dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Sampling and size</dt>
              <dd className="text-slate-800">{protocol.sampling_method ?? 'Not given'} · {protocol.sample_size ?? 'Not given'}</dd>
              <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Funding source</dt>
              <dd className="text-slate-800">{protocol.funding_source ?? 'Not given'}</dd>
            </dl>
            <h3 className="mt-6 text-sm font-semibold text-slate-900">Screening answers</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {screeningQuestions.map(({ condition, question }) => (
                <li key={condition} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                  <span className="text-slate-600">{question}</span>
                  <span className="font-semibold text-slate-800">{answers[condition] ? 'Yes' : 'No'}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">Files</h2>
            <p className="mt-1 text-sm text-slate-600">Open each file to check its content, version and date. Versions typed by the PI are marked.</p>
            <div className="mt-4"><DocumentsList documents={documents} /></div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">Status history</h2>
            <div className="mt-5"><StatusTimeline status={protocol.status} history={history} /></div>
          </section>
        </div>

        <aside className="order-1 space-y-4 lg:order-2">
          <RequirementsPanel requirements={requirements} />

          {latestCheck && (
            <div className="rounded-lg border border-slate-200 p-4 text-sm">
              <h3 className="font-semibold text-slate-900">Automated check</h3>
              <p className="mt-1 flex items-center gap-2 text-slate-700">
                <Icon noobserver icon={latestCheck.automated_result === 'complete' ? 'mdi:check-circle' : 'mdi:alert-circle-outline'} className={`shrink-0 text-base ${latestCheck.automated_result === 'complete' ? 'text-green-600' : 'text-red-600'}`} />
                {latestCheck.automated_result === 'complete' ? 'Every required file is present' : 'Files are missing'}
              </p>
              {latestCheck.secretariat_result && (
                <p className="mt-2 text-slate-700">
                  Secretariat result: <span className="font-semibold capitalize">{latestCheck.secretariat_result}</span>, {formatDateTime(latestCheck.checked_at)}
                  {latestCheck.override_justification && <span className="mt-1 block text-slate-600">Reason: {latestCheck.override_justification}</span>}
                </p>
              )}
            </div>
          )}

          {protocol.status === 'submitted' && pendingCheck ? (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                requestDecision()
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <h3 className="text-base font-semibold text-slate-900">Completeness decision</h3>
              <div className="mt-3 space-y-2 text-sm">
                <label className="flex items-start gap-2">
                  <input type="radio" name="result" checked={result === 'complete'} onChange={() => setResult('complete')} className="mt-0.5 h-4 w-4 accent-[#921f32]" />
                  <span>
                    <span className="font-semibold text-slate-900">Complete</span>
                    <span className="block text-xs text-slate-500">Assigns the protocol code, writes the logbook entry with you as receiver, starts the review clock and sends the Acknowledgment Letter.</span>
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input type="radio" name="result" checked={result === 'incomplete'} onChange={() => setResult('incomplete')} className="mt-0.5 h-4 w-4 accent-[#921f32]" />
                  <span>
                    <span className="font-semibold text-slate-900">Incomplete, return to the PI</span>
                    <span className="block text-xs text-slate-500">Overrides the automated result. The reason is sent to the PI.</span>
                  </span>
                </label>
              </div>
              {result === 'incomplete' && (
                <label className="mt-3 block text-sm font-medium text-slate-700">
                  Reason<RequiredMark />
                  <textarea
                    name="justification"
                    rows={4}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    aria-invalid={Boolean(reasonError)}
                    aria-describedby="reason-error"
                    className={`mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15 ${reasonError ? 'border-red-400' : 'border-slate-300'}`}
                  />
                  <FieldError id="reason-error" message={reasonError} />
                </label>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#921f32] text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70"
              >
                <Icon noobserver icon={result === 'complete' ? 'mdi:book-check-outline' : 'mdi:undo-variant'} className="text-lg" />
                {submitting ? 'Saving…' : result === 'complete' ? 'Confirm complete and log' : 'Return as incomplete'}
              </button>
            </form>
          ) : (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              {protocol.status === 'returned_incomplete'
                ? 'Returned to the PI. It comes back here when the PI submits again.'
                : protocol.protocol_code
                  ? `Logged as ${protocol.protocol_code} on ${formatDateTime(protocol.completeness_confirmed_at)}.`
                  : 'This protocol is not waiting for a completeness check.'}
            </p>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={result === 'complete' ? 'Confirm this submission as complete?' : 'Return this submission to the PI?'}
        description={
          result === 'complete'
            ? 'This assigns the protocol code, writes the logbook entry under your name, starts the review clock and sends the Acknowledgment Letter. It cannot be undone.'
            : 'The PI is told the submission is incomplete and sees your reason. The protocol stays out of review until the PI submits again.'
        }
        confirmLabel={result === 'complete' ? 'Confirm complete and log' : 'Return as incomplete'}
        tone={result === 'complete' ? 'primary' : 'danger'}
        busy={submitting}
        onConfirm={() => void decide()}
      />
    </section>
  )
}

export default CompletenessReview
