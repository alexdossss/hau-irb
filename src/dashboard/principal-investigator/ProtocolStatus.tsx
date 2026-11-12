import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { ApplicantRole } from './MyProtocols'

function ProtocolStatus({ roleKey, protocolId }: { roleKey: ApplicantRole; protocolId: string }) {
  const basePath = dashboardRolePaths[roleKey]
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const client = requireSupabaseClient()
    Promise.all([
      client.from('protocols').select('*').eq('id', protocolId).single(),
      client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
      client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
      client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at'),
    ])
      .then(([protocolResult, answersResult, documentsResult, historyResult]) => {
        if (protocolResult.error) throw protocolResult.error
        if (answersResult.error) throw answersResult.error
        if (documentsResult.error) throw documentsResult.error
        if (historyResult.error) throw historyResult.error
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
      <section className="mx-auto max-w-[1400px] py-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={`${basePath}/my-protocols`} className="mt-4 inline-block text-sm font-semibold text-[#921f32] hover:underline">Back to my protocols</Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1100px] space-y-6 pb-10">
      <header className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div>
          <Link to={`${basePath}/my-protocols`} className="text-sm font-semibold text-[#921f32] hover:underline">Back to my protocols</Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{protocol.study_title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StatusBadge status={protocol.status} />
            <span className="text-sm text-slate-600">{protocol.protocol_code ? `Protocol code ${protocol.protocol_code}` : 'Not yet coded'}</span>
          </div>
        </div>
        {editableStatuses.includes(protocol.status) && (
          <Link to={`${basePath}/new-protocol/${protocol.id}`} className="shrink-0 rounded-md bg-[#921f32] px-5 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#781827]">
            Continue editing
          </Link>
        )}
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">Progress</h2>
        <div className="mt-5"><StatusTimeline status={protocol.status} history={history} /></div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">Study details</h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-2">
            <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Submitted</dt>
            <dd className="text-slate-800">{formatDate(protocol.submitted_at)}</dd>
            <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Completeness confirmed</dt>
            <dd className="text-slate-800">{formatDate(protocol.completeness_confirmed_at)}</dd>
            <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Sampling method</dt>
            <dd className="text-slate-800">{protocol.sampling_method ?? 'Not given'}</dd>
            <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Sample size</dt>
            <dd className="text-slate-800">{protocol.sample_size ?? 'Not given'}</dd>
            <dt className="mt-2 text-slate-500 first:mt-0 sm:mt-0">Funding source</dt>
            <dd className="text-slate-800">{protocol.funding_source ?? 'Not given'}</dd>
          </dl>
          <h3 className="mt-6 text-sm font-semibold text-slate-900">Screening answers</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {screeningQuestions.map(({ condition, question }) => (
              <li key={condition} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                <span className="text-slate-600">{question}</span>
                <span className="font-semibold text-slate-800">{answers[condition] === undefined ? 'Not answered' : answers[condition] ? 'Yes' : 'No'}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">Files</h2>
          <div className="mt-4"><DocumentsList documents={documents} /></div>
        </section>
      </div>
    </section>
  )
}

export default ProtocolStatus
