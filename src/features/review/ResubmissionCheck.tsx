import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
import StatusBadge from '@/features/protocols/StatusBadge'
import { documentLabels, formatDate, formatDateTime, type DocumentWithVersions, type ProtocolStatus, protocolLoadMessage } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import { openProtocolFile } from '@/features/protocols/protocolFiles'
import { recommendationLabels, reviewResubmission, type Decision, type ModificationRequest } from './reviewApi'

type QueueRow = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  resubmitted_at: string | null
  resubmission_logged_at: string | null
  proponent: { full_name: string } | null
}

const basePath = `${dashboardRolePaths['irb-secretariat']}/resubmissions`

const columns: TableColumn<QueueRow>[] = [
  { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-gray-800', cell: (row) => row.protocol_code ?? '—' },
  {
    key: 'title',
    header: 'Study title',
    className: 'max-w-md text-gray-800',
    cell: (row) => <span className="md:line-clamp-2" title={row.study_title ?? undefined}>{row.study_title}</span>,
  },
  { key: 'proponent', header: 'Principal Investigator', className: 'text-gray-700', cell: (row) => row.proponent?.full_name ?? '—' },
  { key: 'resubmitted', header: 'Resubmitted', className: 'text-gray-600', cell: (row) => formatDateTime(row.resubmitted_at) },
  {
    key: 'status',
    header: 'Status',
    cell: (row) => (
      <span className="flex flex-col items-start gap-1">
        <StatusBadge status={row.status} />
        {row.resubmission_logged_at && <span className="text-xs text-gray-500">Logged {formatDateTime(row.resubmission_logged_at)}</span>}
      </span>
    ),
  },
  {
    key: 'action',
    header: 'Action',
    align: 'right',
    mobileLabel: false,
    cell: (row) => (
      <Link
        to={`${basePath}/${row.id}`}
        className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-brand px-3 py-2 text-sm font-bold text-white hover:bg-brand-dark md:w-auto xl:min-h-0"
      >
        {row.resubmission_logged_at ? 'View' : 'Check resubmission'}
      </Link>
    ),
  },
]

export function ResubmissionQueue() {
  const [rows, setRows] = useState<QueueRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const { data, error } = await requireSupabaseClient()
        .from('protocols')
        .select('id, protocol_code, study_title, status, resubmitted_at, resubmission_logged_at, proponent:users!protocols_pi_user_id_fkey(full_name)')
        .eq('status', 'resubmitted')
        .order('resubmitted_at')
      if (error) throw new Error(error.message)
      setRows(data as unknown as QueueRow[])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load resubmissions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const waiting = rows.filter((row) => !row.resubmission_logged_at)
  const logged = rows.filter((row) => row.resubmission_logged_at)

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Resubmissions</h1>
        <p className="mt-2 text-sm text-gray-600">Check the version numbers and dates and the point-by-point response, then log the resubmission for the Chairperson's compliance review (SOP 2, Resubmission).</p>
      </header>
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 px-4 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Waiting for your check</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-brand hover:underline disabled:opacity-60 xl:min-h-0">
            Refresh
          </button>
        </div>
        {loading ? (
          <LoadingState label="Loading resubmissions…" />
        ) : waiting.length === 0 ? (
          <EmptyState title="No resubmissions are waiting." />
        ) : (
          <ResponsiveTable label="Resubmissions waiting for a check" className="mt-3" rows={waiting} rowKey={(row) => row.id} columns={columns} />
        )}
      </section>
      {!loading && logged.length > 0 && (
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Logged, waiting for the Chairperson</h2>
          <ResponsiveTable label="Logged resubmissions" className="mt-3" rows={logged} rowKey={(row) => row.id} columns={columns} />
        </section>
      )}
    </section>
  )
}

function ResubmissionCheck({ protocolId }: { protocolId: string }) {
  const [protocol, setProtocol] = useState<QueueRow | null>(null)
  const [decision, setDecision] = useState<Decision | null>(null)
  const [items, setItems] = useState<ModificationRequest[]>([])
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [checked, setChecked] = useState(false)
  const [note, setNote] = useState('')
  const [noteError, setNoteError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, decisionResult, documentsResult] = await Promise.all([
        client
          .from('protocols')
          .select('id, protocol_code, study_title, status, resubmitted_at, resubmission_logged_at, proponent:users!protocols_pi_user_id_fkey(full_name)')
          .eq('id', protocolId)
          .single(),
        client.from('decisions').select('*').eq('protocol_id', protocolId).order('decided_at', { ascending: false }).limit(1).maybeSingle(),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (decisionResult.error) throw new Error(decisionResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      const latest = decisionResult.data
      const itemsResult = latest
        ? await client.from('modification_requests').select('*').eq('decision_id', latest.id).order('item_number')
        : { data: [], error: null }
      if (itemsResult.error) throw new Error(itemsResult.error.message)
      setProtocol(protocolResult.data as unknown as QueueRow)
      setDecision(latest)
      setItems(itemsResult.data ?? [])
      setDocuments(documentsResult.data)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the resubmission.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const decide = async (complete: boolean) => {
    if (!complete && !note.trim()) {
      setNoteError('Enter what the Principal Investigator needs to fix.')
      return
    }
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await reviewResubmission(protocolId, complete, note.trim())
      setSuccessMessage(complete ? 'Resubmission logged. The Chairperson was notified for the compliance review.' : 'Returned to the Principal Investigator.')
      setConfirmOpen(false)
      setReturnOpen(false)
      setNote('')
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setReturnOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the check.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading resubmission…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={basePath} className="text-sm font-semibold text-brand hover:underline">Back to resubmissions</Link>
      </section>
    )
  }

  const revised = documents
    .flatMap((document) => document.document_versions.map((version) => ({ document, version })))
    .filter(({ version }) => decision && version.uploaded_at > decision.decided_at)
    .sort((left, right) => left.version.uploaded_at.localeCompare(right.version.uploaded_at))
  const canCheck = protocol.status === 'resubmitted' && !protocol.resubmission_logged_at

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={basePath} className="hover:text-brand hover:underline">Resubmissions</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">{protocol.protocol_code}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Check resubmission</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={protocol.status} />
          <span className="text-xs text-gray-600">Resubmitted {formatDateTime(protocol.resubmitted_at)} by {protocol.proponent?.full_name}</span>
        </div>
        <p className="mt-2 text-sm text-gray-700">{protocol.study_title}</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Point-by-point response</h2>
          <p className="mt-1 text-sm text-gray-500">
            {decision ? `${recommendationLabels[decision.final_decision]} issued ${formatDate(decision.decided_at)}` : 'No decision found'}
          </p>
          <ol className="mt-4 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="rounded-lg border border-gray-200 p-3 text-sm">
                <p className="font-semibold text-gray-900">Item {item.item_number}{item.document_section ? ` · ${item.document_section}` : ''}</p>
                <p className="mt-1 text-gray-700">{item.request_details}</p>
                <p className="mt-2 text-xs text-gray-500">PI's response</p>
                <p className="whitespace-pre-line text-gray-900">{item.pi_response ?? 'No response'}</p>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Revised files</h2>
            <p className="mt-1 text-sm text-gray-500">Check that the version number and date in each footer changed</p>
            {revised.length === 0 ? (
              <p className="mt-3 text-sm text-danger">No files were uploaded after the decision.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {revised.map(({ document, version }) => (
                  <li key={version.id} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-gray-900">{documentLabels[document.document_type]}</p>
                      <p className="wrap-anywhere text-xs text-gray-500">
                        {version.file_name} · {version.footer_version ? `Version ${version.footer_version}` : 'Version not stated'}
                        {version.footer_date ? `, ${formatDate(version.footer_date)}` : ''}
                        {version.version_source === 'typed' ? ' (typed by the PI)' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openProtocolFile(version.file_path).catch((error: unknown) => setErrorMessage(error instanceof Error ? error.message : 'Unable to open the file.'))}
                      className="inline-flex min-h-10 shrink-0 items-center text-sm font-bold text-brand hover:underline xl:min-h-0"
                    >
                      View
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {canCheck ? (
            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-lg font-bold leading-6 text-gray-900">Your check</h2>
              <div className="mt-4 flex flex-col gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setChecked(false)
                    setConfirmOpen(true)
                  }}
                  className="h-11 rounded-md bg-brand text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  Confirm and log resubmission
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setNoteError(null)
                    setReturnOpen(true)
                  }}
                  className="h-11 rounded-md border border-danger bg-white text-sm font-semibold text-danger hover:bg-gray-50 disabled:opacity-60"
                >
                  Return to the PI
                </button>
              </div>
            </section>
          ) : (
            <Notice tone="info">{protocol.resubmission_logged_at ? `Logged ${formatDateTime(protocol.resubmission_logged_at)}. The Chairperson does the compliance review.` : 'This protocol is not waiting for a resubmission check.'}</Notice>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm and log the resubmission?"
        description="A resubmission entry is added to the logbook with you as receiver, and the Chairperson is notified."
        confirmLabel="Confirm and log"
        confirmDisabled={!checked}
        busy={busy}
        onConfirm={() => void decide(true)}
      >
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-gray-800">
          <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand" />
          The version numbers and dates changed, and every item has a response that matches the Board's recommendation.
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={returnOpen}
        onOpenChange={setReturnOpen}
        title="Return to the Principal Investigator"
        description="The PI is told what to fix and can resubmit."
        confirmLabel="Return"
        tone="danger"
        busy={busy}
        onConfirm={() => void decide(false)}
      >
        <label htmlFor="return-note" className="mb-1.5 block text-sm text-gray-800">What needs to be fixed <RequiredMark /></label>
        <textarea
          id="return-note"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={`w-full rounded-md border bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand/15 ${noteError ? 'border-danger' : 'border-gray-300 focus:border-brand'}`}
        />
        {noteError && <p role="alert" className="mt-1.5 text-sm text-danger">{noteError}</p>}
      </ConfirmDialog>
    </section>
  )
}

export default ResubmissionCheck
