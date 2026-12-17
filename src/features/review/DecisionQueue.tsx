import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDateTime, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import { hasReviewPair, reviewTypeLabels, reviewTypeTones, type MemberType, type ReviewType } from './reviewApi'

type QueueRow = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  review_type: ReviewType
  resubmission_logged_at: string | null
  updated_at: string
  reviewer_assignments: Array<{ id: string; accepted: boolean | null; assignment_role: string; review_round: number; assignee: { member_types: MemberType[] } | null; reviews: Array<{ submitted_at: string | null }> }>
}

const basePath = `${dashboardRolePaths['irb-chairperson']}/decisions`

function progressOf(row: QueueRow) {
  const round = Math.max(1, ...row.reviewer_assignments.map((assignment) => assignment.review_round))
  const active = row.reviewer_assignments.filter((assignment) => assignment.review_round === round && assignment.assignment_role === 'primary_reviewer' && assignment.accepted !== false)
  const submitted = active.filter((assignment) => assignment.reviews.some((review) => review.submitted_at)).length
  return { submitted, total: active.length }
}

const columns: TableColumn<QueueRow>[] = [
  { key: 'code', header: 'Code', className: 'whitespace-nowrap font-semibold text-gray-800', cell: (row) => row.protocol_code ?? '—' },
  {
    key: 'title',
    header: 'Study title',
    className: 'max-w-md text-gray-800',
    cell: (row) => <span className="md:line-clamp-2" title={row.study_title ?? undefined}>{row.study_title}</span>,
  },
  {
    key: 'type',
    header: 'Review type',
    cell: (row) => <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${reviewTypeTones[row.review_type]}`}>{reviewTypeLabels[row.review_type]}</span>,
  },
  { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  {
    key: 'progress',
    header: 'Reviews',
    className: 'text-gray-700',
    cell: (row) => {
      if (row.status === 'resubmitted') return <span className="text-xs">Resubmission logged {formatDateTime(row.resubmission_logged_at)}</span>
      const { submitted, total } = progressOf(row)
      if (!hasReviewPair(row.reviewer_assignments, false)) return <span className="text-xs font-semibold text-warning">{submitted} submitted · replacement reviewer needed</span>
      return <span className={`text-xs ${total > 0 && submitted === total ? 'font-semibold text-success' : ''}`}>{submitted} of {total} submitted</span>
    },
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
        {row.status === 'resubmitted' ? 'Compliance review' : 'Open'}
      </Link>
    ),
  },
]

function DecisionQueue() {
  const [rows, setRows] = useState<QueueRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const { data, error } = await requireSupabaseClient()
        .from('protocols')
        .select('id, protocol_code, study_title, status, review_type, resubmission_logged_at, updated_at, reviewer_assignments(id, accepted, assignment_role, review_round, assignee:users!reviewer_assignments_assignee_user_id_fkey(member_types), reviews(submitted_at))')
        .eq('review_type', 'expedited')
        .in('status', ['under_review', 'resubmitted'])
        .order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)
      setRows((data as unknown as QueueRow[]).filter((row) => row.status === 'under_review' || row.resubmission_logged_at))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load protocols.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const ready = rows.filter((row) => row.status === 'resubmitted' || (progressOf(row).total > 0 && progressOf(row).submitted === progressOf(row).total && hasReviewPair(row.reviewer_assignments, true)))
  const waiting = rows.filter((row) => !ready.includes(row))

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Decisions</h1>
        <p className="mt-2 text-sm text-gray-600">Consolidate the reviewers' recommendations and issue the IRB decision for Expedited protocols. Full review decisions are recorded after the full-board meeting.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 px-4 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Ready for your decision</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-brand hover:underline disabled:opacity-60 xl:min-h-0">
            Refresh
          </button>
        </div>
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : ready.length === 0 ? (
          <EmptyState title="Nothing is ready for a decision." description="Protocols appear here when every primary reviewer has submitted, or when a resubmission has been logged." />
        ) : (
          <ResponsiveTable label="Protocols ready for a decision" className="mt-3" rows={ready} rowKey={(row) => row.id} columns={columns} />
        )}
      </section>

      {!loading && (
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Waiting for reviews</h2>
          {waiting.length === 0 ? (
            <EmptyState title="No Expedited protocols are waiting for reviews." />
          ) : (
            <ResponsiveTable label="Protocols waiting for reviews" className="mt-3" rows={waiting} rowKey={(row) => row.id} columns={columns} />
          )}
        </section>
      )}
    </section>
  )
}

export default DecisionQueue
