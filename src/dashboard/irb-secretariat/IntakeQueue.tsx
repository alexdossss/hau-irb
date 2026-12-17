import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDateTime, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type QueueRow = {
  id: string
  study_title: string
  status: ProtocolStatus
  submitted_at: string | null
  proponent: { full_name: string; email: string } | null
}

type LogbookRow = {
  id: string
  entry_type: string
  received_at: string
  protocol: { id: string; protocol_code: string | null; study_title: string; proponent: { full_name: string } | null } | null
  receiver: { full_name: string } | null
}

const completenessPath = `${dashboardRolePaths['irb-secretariat']}/completeness`
const applicationsPath = `${dashboardRolePaths['irb-secretariat']}/applications`

const queueColumns = (showLogbook: boolean): TableColumn<QueueRow>[] => [
  {
    key: 'title',
    header: 'Study title',
    className: 'max-w-md font-semibold text-gray-800',
    cell: (row) => <span className="md:line-clamp-2" title={row.study_title ?? undefined}>{row.study_title}</span>,
  },
  {
    key: 'proponent',
    header: 'Proponent',
    className: 'text-gray-700',
    cell: (row) => (
      <>
        {row.proponent?.full_name ?? 'Unknown'}
        <span className="block break-all text-xs text-gray-500">{row.proponent?.email}</span>
      </>
    ),
  },
  { key: 'submitted', header: 'Submitted', className: 'text-gray-600', cell: (row) => formatDateTime(row.submitted_at) },
  { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  {
    key: 'action',
    header: 'Action',
    align: 'right',
    mobileLabel: false,
    cell: (row) => (
      <Link
        to={`${showLogbook ? applicationsPath : completenessPath}/${row.id}`}
        className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-brand px-3 py-2 text-sm font-bold text-white hover:bg-brand-dark md:w-auto xl:min-h-0"
      >
        {showLogbook ? 'Receive and log' : 'Verify completeness'}
      </Link>
    ),
  },
]

const logbookColumns: TableColumn<LogbookRow>[] = [
  {
    key: 'code',
    header: 'Code',
    className: 'whitespace-nowrap font-semibold text-gray-800',
    cell: (row) => (row.protocol ? <Link to={`${completenessPath}/${row.protocol.id}`} className="hover:underline">{row.protocol.protocol_code}</Link> : '—'),
  },
  {
    key: 'title',
    header: 'Study title',
    className: 'max-w-md text-gray-800',
    cell: (row) => <span className="md:line-clamp-2" title={row.protocol?.study_title ?? undefined}>{row.protocol?.study_title}</span>,
  },
  { key: 'proponent', header: 'Proponent', className: 'text-gray-700', cell: (row) => row.protocol?.proponent?.full_name ?? 'Unknown' },
  { key: 'received', header: 'Date of submission', className: 'text-gray-600', cell: (row) => formatDateTime(row.received_at) },
  { key: 'receiver', header: 'Received by', className: 'text-gray-700', cell: (row) => row.receiver?.full_name ?? 'Unknown' },
  { key: 'entry', header: 'Entry', className: 'text-gray-600', cell: (row) => <span className="capitalize">{row.entry_type}</span> },
]

function IntakeQueue({ showLogbook }: { showLogbook: boolean }) {
  const [queue, setQueue] = useState<QueueRow[]>([])
  const [logbook, setLogbook] = useState<LogbookRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    setLoading(true)
    setErrorMessage(null)
    try {
      const [queueResult, logbookResult] = await Promise.all([
        client
          .from('protocols')
          .select('id, study_title, status, submitted_at, proponent:users!protocols_pi_user_id_fkey(full_name, email)')
          .eq('status', 'submitted')
          .order('submitted_at'),
        showLogbook
          ? client
            .from('logbook_entries')
            .select('id, entry_type, received_at, protocol:protocols(id, protocol_code, study_title, proponent:users!protocols_pi_user_id_fkey(full_name)), receiver:users!logbook_entries_received_by_fkey(full_name)')
            .order('created_at', { ascending: false })
            .limit(50)
          : Promise.resolve({ data: [], error: null }),
      ])
      if (queueResult.error) throw new Error(queueResult.error.message)
      if (logbookResult.error) throw new Error(logbookResult.error.message)
      setQueue(queueResult.data as unknown as QueueRow[])
      setLogbook(logbookResult.data as unknown as LogbookRow[])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load submissions.')
    } finally {
      setLoading(false)
    }
  }, [showLogbook])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">{showLogbook ? 'Receive and log submissions' : 'Verify completeness'}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {showLogbook
            ? 'Submissions waiting for the completeness check, and the logbook of protocols already coded.'
            : 'Open a submission to check its files, then confirm it as complete or return it to the PI.'}
        </p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 px-4 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Waiting for completeness check</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-brand hover:underline disabled:opacity-60 xl:min-h-0">
            Refresh
          </button>
        </div>
        {loading ? (
          <LoadingState label="Loading submissions…" />
        ) : queue.length === 0 ? (
          <EmptyState title="No submissions are waiting." description="New submissions appear here as soon as a PI submits them." />
        ) : (
          <ResponsiveTable label="Submissions waiting for completeness check" className="mt-3" rows={queue} rowKey={(row) => row.id} columns={queueColumns(showLogbook)} />
        )}
      </section>

      {showLogbook && !loading && (
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="px-4 pt-5 text-lg font-semibold text-gray-900 sm:px-6 sm:text-xl">Logbook</h2>
          {logbook.length === 0 ? (
            <EmptyState title="No protocols have been logged yet." />
          ) : (
            <ResponsiveTable label="Logbook" className="mt-3" rows={logbook} rowKey={(row) => row.id} columns={logbookColumns} />
          )}
        </section>
      )}
    </section>
  )
}

export default IntakeQueue
