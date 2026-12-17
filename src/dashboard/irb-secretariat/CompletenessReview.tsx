import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice } from '@/components/FormStates'
import StatusBadge from '@/features/protocols/StatusBadge'
import { invokeFunction, openProtocolFile } from '@/features/protocols/protocolFiles'
import {
  documentLabels,
  formatDateTime,
  latestVersion,
  screeningQuestions,
  statusLabels,
  type DocumentType,
  type DocumentWithVersions,
  type Protocol,
  type Requirement,
  type StatusHistoryEntry,
  protocolLoadMessage,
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

const basicTypes: DocumentType[] = [
  'application_form',
  'protocol_assessment_pi',
  'icf_assessment_pi',
  'study_protocol',
  'research_instruments',
  'workflow_diagram',
  'team_cvs',
  'proof_of_payment',
]

const studyReasons: Array<{ types: DocumentType[]; label: string; condition: string; key: string }> = [
  { types: ['informed_consent_english'], label: 'Informed consent form, English', condition: 'human participants', key: 'human_participants' },
  { types: ['informed_consent_local'], label: 'Informed consent form, local language', condition: 'human participants', key: 'human_participants' },
  { types: ['privacy_documentation'], label: 'Privacy documentation', condition: 'personal data', key: 'personal_data' },
  { types: ['incentive_documentation'], label: 'Incentive documentation', condition: 'incentives', key: 'incentives' },
  { types: ['assent_form', 'parental_consent'], label: 'Assent and parental consent forms', condition: 'minors', key: 'minors' },
]

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function CompletenessReview({ protocolId }: { protocolId: string }) {
  const { profile } = useAuth()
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
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [verified, setVerified] = useState<Set<string>>(new Set())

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
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (answersResult.error) throw new Error(answersResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      if (requirementsResult.error) throw new Error(requirementsResult.error.message)
      if (historyResult.error) throw new Error(historyResult.error.message)
      if (checksResult.error) throw new Error(checksResult.error.message)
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

  const itemsToVerify = [
    'basic',
    ...studyReasons
      .filter((item) => item.types.some((type) => requirements.some((entry) => entry.document_type === type && entry.is_required)))
      .map((item) => item.label),
  ]

  const requestDecision = () => {
    if (result === 'incomplete') {
      setReasonError(null)
      setReturnOpen(true)
      return
    }
    const remaining = itemsToVerify.filter((key) => !verified.has(key)).length
    if (remaining > 0) {
      setErrorMessage(`Verify every item before you confirm completeness. Not yet verified: ${remaining}. If something is wrong, return the submission as incomplete.`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setErrorMessage(null)
    setConfirmChecked(false)
    setConfirmOpen(true)
  }

  const decide = async (decision: 'complete' | 'incomplete', justification: string) => {
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const { data: code, error } = await requireSupabaseClient().rpc('review_completeness', {
        p_protocol_id: protocolId,
        p_result: decision,
        p_justification: justification || undefined,
      })
      if (error) throw new Error(error.message)
      if (decision === 'complete') {
        const letter = await invokeFunction<{ emailSent: boolean }>('send-acknowledgment-letter', { protocolId }).catch(() => ({ emailSent: false }))
        setSuccessMessage(
          `Logged as protocol ${code}. ${letter.emailSent ? 'The Acknowledgment Letter was emailed to the PI.' : 'The Acknowledgment Letter was not emailed because email is not set up yet; the PI sees an in-app notice.'}`,
        )
      } else {
        setSuccessMessage('The submission was returned to the PI as incomplete.')
      }
      setReason('')
      setConfirmOpen(false)
      setReturnOpen(false)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setReturnOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the completeness check.')
    } finally {
      setSubmitting(false)
    }
  }

  const returnToPi = () => {
    if (!reason.trim()) {
      setReasonError('Enter what is missing.')
      return
    }
    void decide('incomplete', reason.trim())
  }

  const openFile = (document: DocumentWithVersions | undefined) => {
    const latest = document ? latestVersion(document) : null
    if (latest) {
      void openProtocolFile(latest.file_path).catch((error: unknown) => setErrorMessage(error instanceof Error ? error.message : 'Unable to open the file.'))
    }
  }

  const toggleVerified = (key: string) =>
    setVerified((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading submission…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 pb-6">
        <Notice tone="error">{errorMessage ?? 'Submission not found.'}</Notice>
      </section>
    )
  }

  const pendingCheck = checks.find((check) => check.secretariat_result === null)
  const latestCheck = checks[0]
  const isExternal = Boolean(proponent?.external_institution || proponent?.control_number)
  const requiredCount = requirements.filter((item) => item.is_required).length
  const presentCount = requirements.filter((item) => item.is_required && item.is_present).length
  const documentOf = (type: DocumentType) => documents.find((document) => document.document_type === type && document.document_versions.length > 0)
  const basicRequired = basicTypes.filter((type) => requirements.some((item) => item.document_type === type && item.is_required))
  const basicPresent = basicRequired.filter((type) => documentOf(type)).length
  const footerOf = (document: DocumentWithVersions | undefined) => {
    const latest = document ? latestVersion(document) : null
    if (!latest) return ''
    return `${latest.file_name}${latest.footer_version ? ` · footer: Version ${latest.footer_version}` : ''}${latest.version_source === 'typed' ? ' (typed by the PI)' : ''}`
  }
  const canDecide = protocol.status === 'submitted' && Boolean(pendingCheck)
  const automatedComplete = latestCheck?.automated_result === 'complete'
  const proofDocument = documentOf('proof_of_payment')

  const checkbox = (key: string) => (
    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-gray-800">
      <input type="checkbox" checked={verified.has(key)} onChange={() => toggleVerified(key)} className="h-4.5 w-4.5 accent-brand" />
      Verified
    </label>
  )

  const statusIcon = (ok: boolean) => (
    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-success-bg text-success' : 'bg-gray-100 text-gray-300'}`}>
      {ok && <Icon noobserver icon="mdi:check" className="text-base" />}
    </span>
  )

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={`${dashboardRolePaths['irb-secretariat']}/completeness`} className="hover:text-brand hover:underline">Completeness</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">{protocol.protocol_code ?? 'Not yet coded'}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Verify completeness</h1>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {latestCheck && (
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${automatedComplete ? 'border-success/30 bg-success-bg text-success' : 'border-red-200 bg-danger-bg text-danger'}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              Automated result: {automatedComplete ? 'Complete' : 'Missing files'}
            </span>
          )}
          <StatusBadge status={protocol.status} />
        </div>
        <p className="mt-2 text-sm text-gray-700">{protocol.study_title}</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card
            title="Smart Completeness Verification"
            aside={
              <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${presentCount === requiredCount ? 'border-success/30 bg-success-bg text-success' : 'border-amber-200 bg-warning-bg text-warning'}`}>
                {presentCount} of {requiredCount} present
              </span>
            }
          >
            {latestCheck && <p className="mt-1 text-sm text-gray-500">Run automatically at submission on {formatDateTime(latestCheck.created_at)}</p>}
            <ul className="mt-4 divide-y divide-gray-100">
              <li className="flex items-start gap-3 py-3">
                {statusIcon(basicPresent === basicRequired.length)}
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-900">Basic documents ({basicPresent} of {basicRequired.length})</p>
                  <p className="text-sm text-gray-500">{basicRequired.map((type) => documentLabels[type].replace(/ \(FM.*\)$/, '')).join(', ')}</p>
                </div>
                {canDecide && checkbox('basic')}
              </li>
              {studyReasons.map((item) => {
                const required = item.types.some((type) => requirements.some((entry) => entry.document_type === type && entry.is_required))
                const found = item.types.map(documentOf).filter((entry): entry is DocumentWithVersions => Boolean(entry))
                const present = required && found.length === item.types.length
                const answered = answers[item.key] ? 'Yes' : 'No'
                return (
                  <li key={item.label} className="flex items-start gap-3 py-3">
                    {statusIcon(present)}
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm ${required ? 'text-gray-900' : 'text-gray-500'}`}>{item.label}</p>
                      <p className="break-words text-sm text-gray-500">
                        {!required
                          ? `Not required: ${item.condition} = ${answered}`
                          : present
                            ? `Required: ${item.condition} = ${answered} · ${footerOf(found[0])}`
                            : `Required: ${item.condition} = ${answered} · missing`}
                      </p>
                    </div>
                    {required && (
                      <div className="flex shrink-0 items-center gap-4">
                        {found[0] && (
                          <button type="button" onClick={() => openFile(found[0])} className="inline-flex min-h-10 items-center text-sm font-bold text-brand hover:underline xl:min-h-0">View</button>
                        )}
                        {canDecide && checkbox(item.label)}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card title="Your decision">
            {canDecide ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  requestDecision()
                }}
                className="mt-4"
              >
                <div className="space-y-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="radio" name="result" checked={result === 'complete'} onChange={() => setResult('complete')} className="mt-0.5 h-4.5 w-4.5 accent-brand" />
                    <span>
                      <span className="block text-sm text-gray-900">Confirm complete</span>
                      <span className="block text-sm text-gray-500">The review period starts today. The protocol code is assigned, the logbook entry is written and the Acknowledgment Letter is sent.</span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="radio" name="result" checked={result === 'incomplete'} onChange={() => setResult('incomplete')} className="mt-0.5 h-4.5 w-4.5 accent-brand" />
                    <span>
                      <span className="block text-sm text-gray-900">Override: mark as incomplete</span>
                      <span className="block text-sm text-gray-500">The application is returned to the PI with your justification.</span>
                    </span>
                  </label>
                </div>
                <p className="mt-4 rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-600">
                  Recorded as {profile?.full_name ?? 'you'}, IRB Secretariat, with the date and time of the decision.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-md bg-brand text-sm font-bold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
                >
                  {submitting ? 'Saving…' : result === 'complete' ? 'Confirm complete' : 'Return as incomplete'}
                </button>
              </form>
            ) : (
              <p className="mt-3 rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-600">
                {protocol.status === 'returned_incomplete'
                  ? 'Returned to the PI. It comes back here when the PI submits again.'
                  : protocol.protocol_code
                    ? `Logged as ${protocol.protocol_code} on ${formatDateTime(protocol.completeness_confirmed_at)}.`
                    : 'This protocol is not waiting for a completeness check.'}
                {latestCheck?.secretariat_result && ` Secretariat result: ${latestCheck.secretariat_result}.`}
                {latestCheck?.override_justification && ` Reason: ${latestCheck.override_justification}`}
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Protocol">
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-gray-500">Protocol code</dt>
                <dd className="mt-1 text-gray-900">{protocol.protocol_code ?? 'Assigned when completeness is confirmed'}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Principal Investigator</dt>
                <dd className="mt-1 break-words text-gray-900">{proponent?.full_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">{isExternal ? 'Institution' : 'Department'}</dt>
                <dd className="mt-1 break-words text-gray-900">{(isExternal ? proponent?.external_institution : proponent?.institutional_affiliation) ?? 'Not set'}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Submitted</dt>
                <dd className="mt-1 text-gray-900">{formatDateTime(protocol.submitted_at)}</dd>
              </div>
              {isExternal && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-gray-500">MOA Control Number</dt>
                  <dd className="mt-1 text-gray-900">{proponent?.control_number ?? 'Not recorded'}</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 text-xs text-gray-500">Screening answers</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {screeningQuestions.map(({ condition }) => {
                const yes = answers[condition]
                return (
                  <li key={condition} className={`rounded-full border px-3 py-0.5 text-xs ${yes ? 'border-amber-200 bg-warning-bg text-warning' : 'border-gray-200 bg-gray-100 text-gray-600'}`}>
                    {condition.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())}: {yes ? 'Yes' : 'No'}
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card title="Proof of payment or waiver">
            <p className="mt-1 text-sm text-gray-500">Required before the protocol is assigned for review</p>
            {proofDocument ? (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="break-all text-sm text-gray-900">{latestVersion(proofDocument)?.file_name}</p>
                  <p className="text-xs text-gray-500">Uploaded by the PI · {formatDateTime(latestVersion(proofDocument)?.uploaded_at ?? null)}</p>
                </div>
                <button type="button" onClick={() => openFile(proofDocument)} className="inline-flex min-h-10 shrink-0 items-center text-sm font-bold text-brand hover:underline xl:min-h-0">View</button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-danger">No proof of payment or waiver has been uploaded.</p>
            )}
            <p className="mt-3 text-xs text-gray-500">Payment is not processed in the system. Check the receipt or waiver against the University records yourself.</p>
          </Card>

          <Card title="Status history">
            <ol className="mt-4 space-y-3">
              {history.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-900">{statusLabels[entry.status]}</p>
                    <p className="text-xs text-gray-500">{formatDateTime(entry.entered_at)}{entry.note ? ` · ${entry.note}` : ''}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm completeness?"
        description="The protocol moves to classification and the review period starts today."
        confirmLabel="Confirm complete"
        confirmDisabled={!confirmChecked}
        busy={submitting}
        onConfirm={() => void decide('complete', '')}
      >
        <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-800">
          <input type="checkbox" checked={confirmChecked} onChange={(event) => setConfirmChecked(event.target.checked)} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand" />
          All required files are present and the proof of payment or waiver is verified.
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={returnOpen}
        onOpenChange={setReturnOpen}
        title="Return to Principal Investigator"
        description="The Principal Investigator will be told which files are missing."
        confirmLabel="Return protocol"
        tone="danger"
        busy={submitting}
        onConfirm={returnToPi}
      >
        <div>
          <label htmlFor="return-reason" className="mb-1.5 block text-sm text-gray-800">
            What is missing <span className="text-brand" aria-hidden="true">*</span>
          </label>
          <textarea
            id="return-reason"
            rows={3}
            autoFocus
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-invalid={Boolean(reasonError)}
            className={`w-full rounded-md border bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-brand/15 ${reasonError ? 'border-danger' : 'border-gray-300 focus:border-brand'}`}
          />
          {reasonError && <p role="alert" className="mt-1.5 text-sm text-danger">{reasonError}</p>}
        </div>
      </ConfirmDialog>
    </section>
  )
}

export default CompletenessReview
