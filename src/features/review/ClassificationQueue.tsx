import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDateTime, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type QueueRow = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  completeness_confirmed_at: string | null
  exempt_designee_id: string | null
  proponent: { full_name: string } | null
  designee: { full_name: string } | null
  protocol_classifications?: Array<{ is_draft: boolean; outcome: string }>
}

type ClassifierRole = Extract<DashboardRole, 'irb-chairperson' | 'irb-secretariat' | 'irb-reviewer'>

const selectColumns =
  'id, protocol_code, study_title, status, completeness_confirmed_at, exempt_designee_id, proponent:users!protocols_pi_user_id_fkey(full_name), designee:users!protocols_exempt_designee_id_fkey(full_name)'

function ClassificationQueue({ roleKey }: { roleKey: ClassifierRole }) {
  const { user } = useAuth()
  const [waiting, setWaiting] = useState<QueueRow[]>([])
  const [returned, setReturned] = useState<QueueRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const basePath = `${dashboardRolePaths[roleKey]}/classification`
  const isDesignee = roleKey === 'irb-reviewer'

  const load = useCallback(async () => {
    if (!user) return
    const client = requireSupabaseClient()
    setLoading(true)
    setErrorMessage(null)
    try {
      let waitingQuery = client
        .from('protocols')
        .select(isDesignee ? selectColumns : `${selectColumns}, protocol_classifications(is_draft, outcome)`)
        .eq('status', 'for_classification')
        .is('review_type', null)
      if (isDesignee) waitingQuery = waitingQuery.eq('exempt_designee_id', user.id)
      const [waitingResult, returnedResult] = await Promise.all([
        waitingQuery.order('completeness_confirmed_at'),
        isDesignee
          ? Promise.resolve({ data: [], error: null })
          : client.from('protocols').select(selectColumns).eq('status', 'returned_for_clarification').order('updated_at', { ascending: false }),
      ])
      if (waitingResult.error) throw new Error(waitingResult.error.message)
      if (returnedResult.error) throw new Error(returnedResult.error.message)
      setWaiting(waitingResult.data as unknown as QueueRow[])
      setReturned(returnedResult.data as unknown as QueueRow[])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load protocols.')
    } finally {
      setLoading(false)
    }
  }, [isDesignee, user])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const columns = (action: string): TableColumn<QueueRow>[] => [
    { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-gray-800', cell: (row) => row.protocol_code ?? '—' },
    {
      key: 'title',
      header: 'Study title',
      className: 'max-w-md text-gray-800',
      cell: (row) => <span className="md:line-clamp-2" title={row.study_title ?? undefined}>{row.study_title}</span>,
    },
    { key: 'proponent', header: 'Principal Investigator', className: 'text-gray-700', cell: (row) => row.proponent?.full_name ?? '—' },
    { key: 'confirmed', header: 'Completeness confirmed', className: 'text-gray-600', cell: (row) => formatDateTime(row.completeness_confirmed_at) },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge status={row.status} />
          {row.protocol_classifications?.some((record) => record.is_draft) && (
            <span className="rounded-full border border-gray-200 bg-gray-100 px-2 py-px text-[11px] font-semibold text-gray-700">Draft saved, not recorded</span>
          )}
          {row.exempt_designee_id && !isDesignee && (
            <span className="text-xs text-gray-500">Exemption assessment: {row.designee?.full_name ?? 'assigned member'}</span>
          )}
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
          {action}
        </Link>
      ),
    },
  ]

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">{isDesignee ? 'Exemption assessments' : 'Classification'}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {isDesignee
            ? 'Protocols the IRB asked you to assess with the Preliminary Assessment Form for Exemption from Review (FM-AAC-IRB-2048).'
            : 'Logged protocols waiting for the preliminary assessment. The system does not compute or suggest a classification.'}
        </p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 px-4 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Waiting for classification</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-brand hover:underline disabled:opacity-60 xl:min-h-0">
            Refresh
          </button>
        </div>
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : waiting.length === 0 ? (
          <EmptyState
            title={isDesignee ? 'No exemption assessments are waiting for you.' : 'No protocols are waiting for classification.'}
            description={isDesignee ? undefined : 'Protocols appear here after the Secretariat confirms completeness.'}
          />
        ) : (
          <ResponsiveTable label="Protocols waiting for classification" className="mt-3" rows={waiting} rowKey={(row) => row.id} columns={columns(isDesignee ? 'Assess' : 'Classify')} />
        )}
      </section>

      {!isDesignee && !loading && (
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Waiting for the Principal Investigator's clarification</h2>
          {returned.length === 0 ? (
            <EmptyState title="No protocols are waiting for clarification." />
          ) : (
            <ResponsiveTable label="Protocols returned for clarification" className="mt-3" rows={returned} rowKey={(row) => row.id} columns={columns('View')} />
          )}
        </section>
      )}
    </section>
  )
}

export default ClassificationQueue
