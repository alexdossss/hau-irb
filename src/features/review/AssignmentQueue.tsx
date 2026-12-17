import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
import StatusBadge from '@/features/protocols/StatusBadge'
import type { ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import { assignmentStatusOf, reviewTypeLabels, reviewTypeTones, type ReviewType, type ReviewerAssignment } from './reviewApi'

type QueueRow = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  review_type: ReviewType
  reviewer_assignments: Array<Pick<ReviewerAssignment, 'id' | 'accepted' | 'assignment_role' | 'withdrawn_at'>>
}

const basePath = `${dashboardRolePaths['irb-chairperson']}/reviewer-assignment`

function counts(row: QueueRow) {
  const primary = row.reviewer_assignments.filter((assignment) => assignment.assignment_role === 'primary_reviewer')
  const tally = { pending: 0, accepted: 0, declined: 0, withdrawn: 0 }
  primary.forEach((assignment) => {
    tally[assignmentStatusOf(assignment)] += 1
  })
  return tally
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
    key: 'reviewers',
    header: 'Primary reviewers',
    className: 'text-gray-700',
    cell: (row) => {
      const tally = counts(row)
      if (tally.pending + tally.accepted + tally.declined + tally.withdrawn === 0) return <span className="text-gray-500">None yet</span>
      return (
        <span className="text-xs">
          {tally.accepted} accepted · {tally.pending} waiting{tally.declined ? <span className="text-danger"> · {tally.declined} declined</span> : null}{tally.withdrawn ? ` · ${tally.withdrawn} withdrawn` : ''}
        </span>
      )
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
        {row.status === 'for_classification' ? 'Assign reviewers' : 'Manage'}
      </Link>
    ),
  },
]

function AssignmentQueue() {
  const [rows, setRows] = useState<QueueRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const { data, error } = await requireSupabaseClient()
        .from('protocols')
        .select('id, protocol_code, study_title, status, review_type, reviewer_assignments(id, accepted, assignment_role, withdrawn_at)')
        .in('review_type', ['expedited', 'full_board'])
        .in('status', ['for_classification', 'under_review'])
        .order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)
      setRows(data as unknown as QueueRow[])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load protocols.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const waiting = rows.filter((row) => row.status === 'for_classification')
  const inReview = rows.filter((row) => row.status === 'under_review')

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Reviewer assignment</h1>
        <p className="mt-2 text-sm text-gray-600">Assign primary reviewers to classified protocols and follow their answers. Replace anyone who declines.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 px-4 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Waiting for reviewers</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-brand hover:underline disabled:opacity-60 xl:min-h-0">
            Refresh
          </button>
        </div>
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : waiting.length === 0 ? (
          <EmptyState
            title="No classified protocols are waiting for reviewers."
            description="Protocols appear here after Expedited or Full review is recorded on the Classification page. A saved draft is not enough; click Record classification."
            action={
              <Link to={`${dashboardRolePaths['irb-chairperson']}/classification`} className="text-sm font-semibold text-brand hover:underline">
                Go to Classification
              </Link>
            }
          />
        ) : (
          <ResponsiveTable label="Protocols waiting for reviewers" className="mt-3" rows={waiting} rowKey={(row) => row.id} columns={columns} />
        )}
      </section>

      {!loading && (
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Under review</h2>
          {inReview.length === 0 ? (
            <EmptyState title="No protocols are under review." />
          ) : (
            <ResponsiveTable label="Protocols under review" className="mt-3" rows={inReview} rowKey={(row) => row.id} columns={columns} />
          )}
        </section>
      )}
    </section>
  )
}

export default AssignmentQueue
