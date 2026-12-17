import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LoadingState, Notice } from '@/components/FormStates'
import DocumentsList from '@/features/protocols/DocumentsList'
import StatusBadge from '@/features/protocols/StatusBadge'
import StatusTimeline from '@/features/protocols/StatusTimeline'
import {
  editableStatuses,
  formatDate,
  screeningQuestions,
  type DocumentWithVersions,
  type Protocol,
  type StatusHistoryEntry,
  editorPath,
  listSectionFor,
  protocolLoadMessage,
} from '@/features/protocols/protocolText'
import { recommendationLabels, type Decision } from '@/features/review/reviewApi'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { ApplicantRole } from './MyProtocols'

function ProtocolStatus({ roleKey, protocolId }: { roleKey: ApplicantRole; protocolId: string }) {
  const basePath = dashboardRolePaths[roleKey]
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [latestDecision, setLatestDecision] = useState<Decision | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const [joinedMessage] = useState<string | null>((location.state as { toast?: string } | null)?.toast ?? null)

  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    const client = requireSupabaseClient()
    Promise.all([
      client.from('protocols').select('*').eq('id', protocolId).single(),
      client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
      client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
      client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at'),
      client.from('decisions').select('*').eq('protocol_id', protocolId).order('decided_at', { ascending: false }).limit(1).maybeSingle(),
    ])
      .then(([protocolResult, answersResult, documentsResult, historyResult, decisionResult]) => {
        if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
        if (answersResult.error) throw new Error(answersResult.error.message)
        if (documentsResult.error) throw new Error(documentsResult.error.message)
        if (historyResult.error) throw new Error(historyResult.error.message)
        if (decisionResult.error) throw new Error(decisionResult.error.message)
        setLatestDecision(decisionResult.data)
        setProtocol(protocolResult.data)
        setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
        setDocuments(documentsResult.data)
        setHistory(historyResult.data)
      })
      .catch((error: unknown) => setErrorMessage(error instanceof Error ? error.message : 'Unable to load the protocol.'))
      .finally(() => setLoading(false))
  }, [protocolId])

  if (loading) {
    return <section className="mx-auto max-w-[1400px]"><LoadingState label="Loading protocol…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-[1400px] pb-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={`${basePath}/${listSectionFor(roleKey)}`} className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">{roleKey === 'co-investigator' ? 'Back to assigned protocols' : 'Back to my protocols'}</Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1100px] space-y-6 pb-10">
      <header className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div>
          <Link to={`${basePath}/${listSectionFor(roleKey)}`} className="text-sm font-semibold text-brand hover:underline">{roleKey === 'co-investigator' ? 'Back to assigned protocols' : 'Back to my protocols'}</Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">{protocol.study_title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StatusBadge status={protocol.status} />
            <span className="text-sm text-gray-600">{protocol.protocol_code ? `Protocol code ${protocol.protocol_code}` : 'Not yet coded'}</span>
          </div>
        </div>
        {editableStatuses.includes(protocol.status) && (
          <Link
            to={protocol.status === 'for_modification' ? `${basePath}/respond/${protocol.id}` : editorPath(basePath, protocol)}
            className="shrink-0 rounded-md bg-brand px-5 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-dark"
          >
            {protocol.status === 'for_modification' ? 'Respond to modification request' : 'Continue editing'}
          </Link>
        )}
        {protocol.status === 'resubmitted' && (
          <Link to={`${basePath}/respond/${protocol.id}`} className="shrink-0 rounded-md border border-gray-300 bg-white px-5 py-2.5 text-center text-sm font-semibold text-brand hover:bg-gray-50">
            View your response
          </Link>
        )}
      </header>

      {joinedMessage && <Notice tone="success">{joinedMessage}</Notice>}

      {latestDecision && ['approved', 'disapproved', 'for_modification'].includes(protocol.status) && (
        <Notice
          tone={protocol.status === 'approved' ? 'success' : protocol.status === 'disapproved' ? 'error' : 'warning'}
          title={`IRB decision: ${recommendationLabels[latestDecision.final_decision]} (${formatDate(latestDecision.decided_at)})`}
        >
          <p className="whitespace-pre-line">{latestDecision.consolidated_recommendation}</p>
          {latestDecision.approval_start_date && (
            <p className="mt-2">Approved period: {formatDate(latestDecision.approval_start_date)} to {formatDate(latestDecision.approval_expiry_date)}. Data collection is allowed only within this period.</p>
          )}
          {protocol.status === 'disapproved' && <p className="mt-2">You may appeal the decision.</p>}
        </Notice>
      )}

      {protocol.status === 'returned_for_clarification' && (
        <Notice tone="warning" title="The IRB needs clarification before it can classify this protocol">
          <p className="whitespace-pre-line">{[...history].reverse().find((entry) => entry.status === 'returned_for_clarification')?.note}</p>
          <p className="mt-2">
            {roleKey === 'co-investigator'
              ? 'You can update the details and files. The Principal Investigator sends the clarification.'
              : 'Update the details or files, then click Submit in the editor to send your clarification. It goes straight back to classification with the same protocol code.'}
          </p>
        </Notice>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold leading-6 text-gray-900">Progress</h2>
        <div className="mt-5"><StatusTimeline status={protocol.status} reviewType={protocol.review_type} history={history} /></div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Study details</h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-2">
            <dt className="mt-2 text-gray-500 first:mt-0 sm:mt-0">Submitted</dt>
            <dd className="text-gray-800">{formatDate(protocol.submitted_at)}</dd>
            <dt className="mt-2 text-gray-500 first:mt-0 sm:mt-0">Completeness confirmed</dt>
            <dd className="text-gray-800">{formatDate(protocol.completeness_confirmed_at)}</dd>
            <dt className="mt-2 text-gray-500 first:mt-0 sm:mt-0">Sampling method</dt>
            <dd className="text-gray-800">{protocol.sampling_method ?? 'Not given'}</dd>
            <dt className="mt-2 text-gray-500 first:mt-0 sm:mt-0">Sample size</dt>
            <dd className="text-gray-800">{protocol.sample_size ?? 'Not given'}</dd>
            <dt className="mt-2 text-gray-500 first:mt-0 sm:mt-0">Funding source</dt>
            <dd className="text-gray-800">{protocol.funding_source ?? 'Not given'}</dd>
          </dl>
          <h3 className="mt-6 text-sm font-semibold text-gray-900">Screening answers</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {screeningQuestions.map(({ condition, question }) => (
              <li key={condition} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <span className="text-gray-600">{question}</span>
                <span className="font-semibold text-gray-800">{answers[condition] === undefined ? 'Not answered' : answers[condition] ? 'Yes' : 'No'}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Files</h2>
          <div className="mt-4"><DocumentsList documents={documents} /></div>
        </section>
      </div>
    </section>
  )
}

export default ProtocolStatus
