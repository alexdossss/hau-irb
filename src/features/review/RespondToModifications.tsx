import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import FileChecklist from '@/features/protocols/FileChecklist'
import {
  formatDate,
  formatDateTime,
  listSectionFor,
  type DocumentWithVersions,
  type Protocol,
  type Requirement,
  type ScreeningCondition,
  type StatusHistoryEntry,
  protocolLoadMessage,
} from '@/features/protocols/protocolText'
import { dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import {
  letterLabels,
  recommendationLabels,
  resubmitProtocol,
  saveModificationResponses,
  type Decision,
  type ModificationRequest,
} from './reviewApi'

type MemberRole = Extract<DashboardRole, 'principal-investigator' | 'co-investigator'>

function RespondToModifications({ roleKey, protocolId }: { roleKey: MemberRole; protocolId: string }) {
  const { user } = useAuth()
  const basePath = dashboardRolePaths[roleKey]
  const listPath = `${basePath}/${listSectionFor(roleKey)}`
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [decision, setDecision] = useState<Decision | null>(null)
  const [items, setItems] = useState<ModificationRequest[]>([])
  const [responses, setResponses] = useState<Record<string, string>>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [answers, setAnswers] = useState<Partial<Record<ScreeningCondition, boolean>>>({})
  const [returnedNote, setReturnedNote] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const loadFiles = useCallback(async () => {
    const client = requireSupabaseClient()
    const [documentsResult, requirementsResult] = await Promise.all([
      client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
      client.rpc('get_protocol_requirements', { p_protocol_id: protocolId }),
    ])
    if (documentsResult.error) throw new Error(documentsResult.error.message)
    if (requirementsResult.error) throw new Error(requirementsResult.error.message)
    setDocuments(documentsResult.data)
    setRequirements(requirementsResult.data)
  }, [protocolId])

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, decisionResult, answersResult, historyResult] = await Promise.all([
        client.from('protocols').select('*').eq('id', protocolId).single(),
        client.from('decisions').select('*').eq('protocol_id', protocolId).order('decided_at', { ascending: false }).limit(1).maybeSingle(),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
        client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at', { ascending: false }).limit(1),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (decisionResult.error) throw new Error(decisionResult.error.message)
      if (answersResult.error) throw new Error(answersResult.error.message)
      if (historyResult.error) throw new Error(historyResult.error.message)
      const latest = decisionResult.data
      const itemsResult = latest
        ? await client.from('modification_requests').select('*').eq('decision_id', latest.id).order('item_number')
        : { data: [], error: null }
      if (itemsResult.error) throw new Error(itemsResult.error.message)
      await loadFiles()
      const current = (historyResult.data as StatusHistoryEntry[])[0]
      setProtocol(protocolResult.data)
      setDecision(latest)
      setItems(itemsResult.data ?? [])
      setResponses(Object.fromEntries((itemsResult.data ?? []).map((item) => [item.id, item.pi_response ?? ''])))
      setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
      setReturnedNote(current?.acting_role === 'irb-secretariat' && current.status === 'for_modification' ? current.note : null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the modification request.')
    } finally {
      setLoading(false)
    }
  }, [loadFiles, protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const payload = () =>
    items
      .filter((item) => (responses[item.id] ?? '') !== (item.pi_response ?? ''))
      .map((item) => ({ id: item.id, response: responses[item.id] ?? '' }))

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await action()
      setSuccessMessage(success)
      setConfirmOpen(false)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save your responses.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading modification request…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={listPath} className="text-sm font-semibold text-brand hover:underline">Back</Link>
      </section>
    )
  }

  const editable = protocol.status === 'for_modification'
  const isPi = protocol.pi_user_id === user?.id
  const unanswered = items.filter((item) => !(responses[item.id] ?? '').trim())
  const revisedAfter = decision?.decided_at ?? ''
  const revisedCount = documents.flatMap((document) => document.document_versions).filter((version) => version.uploaded_at > revisedAfter).length

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={listPath} className="hover:text-brand hover:underline">{roleKey === 'co-investigator' ? 'Assigned protocols' : 'My protocols'}</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <Link to={`${listPath}/${protocol.id}`} className="hover:text-brand hover:underline">{protocol.protocol_code}</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">Respond</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Respond to modification request</h1>
        <p className="mt-1 text-sm text-gray-600">
          {protocol.protocol_code} · Decision: {decision ? recommendationLabels[decision.final_decision] : '—'}, issued {formatDate(decision?.decided_at ?? null)}
        </p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}
      {returnedNote && editable && <Notice tone="warning" title="The Secretariat returned your resubmission">{returnedNote}</Notice>}

      <Notice tone="info" title="What happens after you resubmit">
        The Secretariat checks the version numbers and dates and your point-by-point response. Then the Chairperson and/or the original reviewers check whether each required modification was addressed. This compliance review is ordinarily completed within one to two weeks.
      </Notice>

      {!editable && <Notice tone="success">Resubmitted {formatDateTime(protocol.resubmitted_at)}. Your responses are locked.</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Required modifications</h2>
          <p className="mt-1 text-sm text-gray-500">Answer each item. Your answers form the point-by-point response.</p>
          {decision?.consolidated_recommendation && (
            <p className="mt-3 whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{decision.consolidated_recommendation}</p>
          )}
          <ol className="mt-4 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-px text-[11px] font-semibold text-amber-800">Item {item.item_number}</span>
                  {item.document_section && <span className="text-sm font-semibold text-gray-900">{item.document_section}</span>}
                </div>
                <p className="mt-2 text-sm text-gray-700">{item.request_details}</p>
                <label htmlFor={`response-${item.id}`} className="mt-3 mb-1.5 block text-sm font-semibold text-gray-900">
                  Your response <RequiredMark />
                </label>
                <textarea
                  id={`response-${item.id}`}
                  rows={3}
                  value={responses[item.id] ?? ''}
                  disabled={!editable}
                  onChange={(event) => setResponses((current) => ({ ...current, [item.id]: event.target.value }))}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-gray-50"
                />
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-4">
          {decision?.letter_form_code && (
            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-lg font-bold leading-6 text-gray-900">Decision letter</h2>
              <p className="mt-2 text-sm text-gray-900">{letterLabels[decision.letter_form_code] ?? decision.letter_form_code}</p>
              <p className="mt-1 text-xs text-gray-500">The Secretariat sends the signed letter.</p>
            </section>
          )}

          {editable && unanswered.length > 0 && (
            <Notice tone="warning" title={`${unanswered.length === 1 ? `Item ${unanswered[0].item_number} has` : `${unanswered.length} items have`} no response yet`}>
              Every item needs a response before you can resubmit.
            </Notice>
          )}
          {editable && revisedCount === 0 && (
            <Notice tone="warning" title="No revised file yet">Upload at least one new file version below. The version number and date in the page footer must change.</Notice>
          )}
          {editable && !isPi && <Notice tone="info">You can answer items and upload files as a Co-Investigator. Only the Principal Investigator resubmits.</Notice>}
        </aside>
      </div>

      {editable && (
        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Revised files</h2>
          <p className="mt-1 text-sm text-gray-500">Replace each file you changed with its new version. {revisedCount > 0 ? `${revisedCount} new version${revisedCount === 1 ? '' : 's'} uploaded since the decision.` : ''}</p>
          <div className="mt-4">
            <FileChecklist protocolId={protocol.id} documents={documents} requirements={requirements} answers={answers} onSaved={loadFiles} />
          </div>
        </section>
      )}

      {editable && (
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(() => saveModificationResponses(protocol.id, payload()), 'Draft saved.')}
            className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
          >
            Save draft
          </button>
          {isPi && (
            <button
              type="button"
              disabled={busy || unanswered.length > 0 || revisedCount === 0}
              onClick={() => setConfirmOpen(true)}
              className="h-10 rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
            >
              Resubmit for compliance review
            </button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Resubmit for the compliance review?"
        description="Your responses and revised files go to the Secretariat. You cannot change them while the check is in progress."
        confirmLabel="Resubmit"
        busy={busy}
        onConfirm={() =>
          void run(async () => {
            await saveModificationResponses(protocol.id, payload())
            await resubmitProtocol(protocol.id)
          }, 'Resubmitted. The Secretariat was notified.')
        }
      />
    </section>
  )
}

export default RespondToModifications
