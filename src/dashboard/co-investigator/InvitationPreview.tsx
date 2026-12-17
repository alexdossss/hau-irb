import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { LoadingState, Notice } from '@/components/FormStates'
import { respondToInvitation } from '@/features/protocols/coInvestigators'
import StatusBadge from '@/features/protocols/StatusBadge'
import {
  documentLabels,
  editableStatuses,
  editorPath,
  formatDate,
  formatDateTime,
  progressLabel,
  screeningQuestions,
  type DocumentType,
  type ProtocolStatus,
  type ScreeningCondition,
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type Preview = {
  invite_status: 'pending' | 'accepted'
  invited_at: string
  protocol: {
    id: string
    study_title: string
    protocol_code: string | null
    status: ProtocolStatus
    draft_step: number
    research_objectives: string | null
    methodology_summary: string | null
    target_participants: string | null
    sampling_method: string | null
    sample_size: number | null
    funding_source: string | null
    updated_at: string
  }
  pi: { full_name: string; email: string; affiliation: string | null }
  screening: Array<{ condition: ScreeningCondition; answer: boolean }>
  documents: Array<{
    document_type: DocumentType
    title: string
    version_number: number
    file_name: string
    footer_version: string | null
    footer_date: string | null
    uploaded_at: string
  }>
}

const basePath = dashboardRolePaths['co-investigator']

function Field({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className={`mt-1 whitespace-pre-line text-sm ${value === null || value === '' ? 'text-gray-400' : 'text-gray-900'}`}>{value === null || value === '' ? 'Not filled in yet' : value}</dd>
    </div>
  )
}

function InvitationPreview({ protocolId }: { protocolId: string }) {
  const navigate = useNavigate()
  const { refreshProfile } = useAuth()
  const [preview, setPreview] = useState<Preview | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { data, error } = await requireSupabaseClient().rpc('get_invitation_preview', { p_protocol_id: protocolId })
      if (error) throw new Error(error.message)
      setPreview(data as unknown as Preview)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to open this invitation.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const respond = async (accept: boolean) => {
    if (!preview) return
    setBusy(true)
    setErrorMessage(null)
    try {
      await respondToInvitation(protocolId, accept)
      await refreshProfile()
      navigate(accept ? (editableStatuses.includes(preview.protocol.status) ? editorPath(basePath, preview.protocol) : `${basePath}/assigned-protocols/${preview.protocol.id}`) : `${basePath}/assigned-protocols`, {
        replace: true,
        state: { toast: accept ? `You joined "${preview.protocol.study_title}".` : 'You declined the invitation.' },
      })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to answer the invitation.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-360">
        <LoadingState label="Loading invitation…" />
      </section>
    )
  }

  if (!preview) {
    return (
      <section className="mx-auto max-w-360 space-y-4">
        <Notice tone="error">{errorMessage ?? 'This invitation is no longer open.'}</Notice>
        <Link to={`${basePath}/assigned-protocols`} className="text-sm font-semibold text-brand hover:underline">Back to assigned protocols</Link>
      </section>
    )
  }

  const { protocol, pi } = preview
  const answers = new Map(preview.screening.map((item) => [item.condition, item.answer]))
  const pending = preview.invite_status === 'pending'

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={`${basePath}/assigned-protocols`} className="hover:text-brand hover:underline">Assigned protocols</Link>
          <Icon noobserver icon="mdi:chevron-right" />
          <span className="text-gray-800">{pending ? 'Invitation' : 'Protocol'}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{protocol.study_title || 'Untitled draft'}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={protocol.status} />
          <span className="text-xs text-gray-500">{progressLabel({ status: protocol.status, draft_step: protocol.draft_step })}</span>
          <span className="text-xs text-gray-500">· {protocol.protocol_code ?? 'Code pending'} · Last updated {formatDateTime(protocol.updated_at)}</span>
        </div>
      </header>

      {pending ? (
        <Notice tone="info" title={`${pi.full_name} invited you to be a Co-Investigator`}>
          {preview.protocol.status === 'draft' ? 'This is a read-only preview of what the Principal Investigator has filled in so far. Accept to help edit the details and upload files; only the Principal Investigator submits.' : 'This is a read-only preview of the protocol. Accept to follow its status and open its files. You can edit and upload only while the IRB has returned it to the research team; only the Principal Investigator submits.'}
        </Notice>
      ) : (
        <Notice tone="success" title="You are in this group">
          {editableStatuses.includes(protocol.status) ? (
            <Link to={editorPath(basePath, protocol)} className="font-semibold underline">Open the protocol to edit it</Link>
          ) : (
            <Link to={`${basePath}/assigned-protocols/${protocol.id}`} className="font-semibold underline">Open the protocol status</Link>
          )}
        </Notice>
      )}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-4 sm:px-6 sm:pt-5">
            <h2 className="text-lg font-bold text-gray-900">Study information</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Research objectives" value={protocol.research_objectives} /></div>
              <div className="sm:col-span-2"><Field label="Methodology" value={protocol.methodology_summary} /></div>
              <div className="sm:col-span-2"><Field label="Target participants" value={protocol.target_participants} /></div>
              <Field label="Sampling method" value={protocol.sampling_method} />
              <Field label="Sample size" value={protocol.sample_size} />
              <div className="sm:col-span-2"><Field label="Funding source" value={protocol.funding_source} /></div>
            </dl>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-4 sm:px-6 sm:pt-5">
            <h2 className="text-lg font-bold text-gray-900">Screening answers</h2>
            <ul className="mt-3 divide-y divide-gray-100">
              {screeningQuestions.map(({ condition, question }) => {
                const answer = answers.get(condition)
                return (
                  <li key={condition} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                    <span className="text-gray-700">{question}</span>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${answer === undefined ? 'bg-gray-100 text-gray-500' : answer ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800'}`}>
                      {answer === undefined ? 'Not answered' : answer ? 'Yes' : 'No'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-4 sm:px-6 sm:pt-5">
            <h2 className="text-lg font-bold text-gray-900">{preview.protocol.status === 'draft' ? 'Files uploaded so far' : 'Files'}</h2>
            {preview.documents.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No files uploaded yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {preview.documents.map((document) => (
                  <li key={`${document.document_type}-${document.file_name}`} className="flex items-start gap-3 rounded-lg border border-gray-200 p-3">
                    <Icon noobserver icon="mdi:file-document-outline" className="mt-0.5 shrink-0 text-lg text-gray-500" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{documentLabels[document.document_type]}</p>
                      <p className="wrap-anywhere text-xs text-gray-500">
                        {document.file_name} · upload {document.version_number}
                        {document.footer_version ? ` · version ${document.footer_version}` : ''}
                        {document.footer_date ? `, dated ${formatDate(document.footer_date)}` : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {pending && <p className="mt-3 text-xs text-gray-500">You can open the files after you accept.</p>}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-bold text-gray-900">Principal Investigator</h2>
            <p className="mt-3 text-sm font-semibold text-gray-900">{pi.full_name}</p>
            <p className="text-sm text-gray-600">{pi.email}</p>
            {pi.affiliation && <p className="mt-1 text-xs text-gray-500">{pi.affiliation}</p>}
            <p className="mt-3 text-xs text-gray-500">Invited {formatDateTime(preview.invited_at)}</p>
          </section>
          {pending && (
            <section className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-bold text-gray-900">Your answer</h2>
              <p className="mt-1 text-sm text-gray-600">The Principal Investigator is notified either way.</p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void respond(false)}
                  className="h-11 flex-1 rounded-md border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void respond(true)}
                  className="h-11 flex-1 rounded-md bg-brand text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  Accept
                </button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </section>
  )
}

export default InvitationPreview
