import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import { formatDate, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import { respondToAssignment, reviewTypeLabels, type ReviewType, type ReviewerAssignment } from './reviewApi'

type AssignmentRow = ReviewerAssignment & {
  protocol: { protocol_code: string | null; study_title: string; review_type: ReviewType | null; status: ProtocolStatus } | null
  coi_declarations: Array<{ has_conflict: boolean }>
  reviews: Array<{ submitted_at: string | null }>
}

type AssessmentRow = { id: string; protocol_code: string | null; study_title: string }

type AssigneeRole = Extract<DashboardRole, 'irb-reviewer' | 'independent-consultant'>

type RowState = 'answer' | 'declare' | 'in_progress' | 'submitted' | 'declined' | 'recused' | 'withdrawn' | 'closed'

const stateLabels: Record<RowState, { label: string; tone: string }> = {
  answer: { label: 'Accept or decline', tone: 'text-amber-700' },
  declare: { label: 'Declare conflict of interest', tone: 'text-amber-700' },
  in_progress: { label: 'In progress', tone: 'text-blue-700' },
  submitted: { label: 'Submitted', tone: 'text-green-700' },
  declined: { label: 'Declined', tone: 'text-gray-500' },
  recused: { label: 'Recused (conflict of interest)', tone: 'text-gray-500' },
  withdrawn: { label: 'Withdrawn by the Chairperson', tone: 'text-gray-500' },
  closed: { label: 'Review closed', tone: 'text-gray-500' },
}

function stateOf(row: AssignmentRow): RowState {
  if (row.withdrawn_at) return 'withdrawn'
  if (row.accepted === false) return row.coi_declarations.some((declaration) => declaration.has_conflict) ? 'recused' : 'declined'
  if (row.reviews.some((review) => review.submitted_at)) return 'submitted'
  if (row.protocol?.status !== 'under_review') return 'closed'
  if (row.accepted === null) return 'answer'
  if (row.coi_declarations.length === 0) return 'declare'
  return 'in_progress'
}

function manilaMonth(value: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit' }).format(new Date(value))
}

function daysLeft(date: string | null) {
  if (!date) return null
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }))
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(`${date}T00:00:00`).getTime() - today.getTime()) / 86400000)
}

function MyAssignments({ roleKey }: { roleKey: AssigneeRole }) {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<AssignmentRow[]>([])
  const [assessments, setAssessments] = useState<AssessmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [declining, setDeclining] = useState<AssignmentRow | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const isReviewer = roleKey === 'irb-reviewer'
  const assignmentRole = isReviewer ? 'primary_reviewer' : 'independent_consultant'
  const listPath = `${dashboardRolePaths[roleKey]}/${isReviewer ? 'my-reviews' : 'assigned-protocols'}`

  const load = useCallback(async () => {
    if (!user) return
    const client = requireSupabaseClient()
    try {
      const [assignmentResult, assessmentResult] = await Promise.all([
        client
          .from('reviewer_assignments')
          .select('*, protocol:protocols(protocol_code, study_title, review_type, status), coi_declarations(has_conflict), reviews(submitted_at)')
          .eq('assignee_user_id', user.id)
          .eq('assignment_role', assignmentRole)
          .order('assigned_at', { ascending: false }),
        isReviewer
          ? client.from('protocols').select('id, protocol_code, study_title').eq('exempt_designee_id', user.id).eq('status', 'for_classification')
          : Promise.resolve({ data: [], error: null }),
      ])
      if (assignmentResult.error) throw new Error(assignmentResult.error.message)
      if (assessmentResult.error) throw new Error(assessmentResult.error.message)
      const asList = <T,>(value: T | T[] | null | undefined) => (Array.isArray(value) ? value : value ? [value] : [])
      setAssignments(
        (assignmentResult.data as unknown as Array<Omit<AssignmentRow, 'coi_declarations' | 'reviews'> & { coi_declarations: unknown; reviews: unknown }>).map((row) => ({
          ...row,
          coi_declarations: asList(row.coi_declarations as AssignmentRow['coi_declarations'] | AssignmentRow['coi_declarations'][number] | null),
          reviews: asList(row.reviews as AssignmentRow['reviews'] | AssignmentRow['reviews'][number] | null),
        })),
      )
      setAssessments(assessmentResult.data as AssessmentRow[])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your assignments.')
    } finally {
      setLoading(false)
    }
  }, [assignmentRole, isReviewer, user])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const respond = async (assignment: AssignmentRow, accept: boolean, declineReason?: string) => {
    setBusyId(assignment.id)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await respondToAssignment(assignment.id, accept, declineReason)
      setSuccessMessage(
        accept
          ? 'You accepted the assignment. Open it to declare any conflict of interest before reviewing.'
          : 'You declined the assignment. The Chairperson will assign a replacement.',
      )
      setDeclining(null)
      setReason('')
      await load()
    } catch (error) {
      setDeclining(null)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to answer the assignment.')
    } finally {
      setBusyId(null)
    }
  }

  const confirmDecline = () => {
    if (!declining) return
    if (!reason.trim()) {
      setReasonError('Give the reason for declining.')
      return
    }
    void respond(declining, false, reason.trim())
  }

  const thisMonth = manilaMonth(new Date().toISOString())
  const states = assignments.map((row) => stateOf(row))
  const tiles: Array<[string, number]> = [
    ['Waiting for your answer', states.filter((state) => state === 'answer').length],
    ['Conflict of interest to declare', states.filter((state) => state === 'declare').length],
    [isReviewer ? 'Reviews in progress' : 'Opinions in progress', states.filter((state) => state === 'in_progress').length],
    ['Submitted this month', assignments.filter((row) => row.reviews.some((review) => review.submitted_at && manilaMonth(review.submitted_at) === thisMonth)).length],
  ]

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">{isReviewer ? 'My reviews' : 'Assigned protocols'}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {isReviewer ? 'Protocols assigned to you. Declare any conflict of interest before the review form opens.' : 'Protocols where the Chairperson asked for your expert opinion. Declare any conflict of interest before the consultation opens.'}
        </p>
      </header>

      <Notice tone="info" title={isReviewer ? 'Review deadlines' : 'Consultation deadlines'}>
        Answer each assignment within 2 days (Expedited) or 3 days (Full review), and return your {isReviewer ? 'recommendation' : 'opinion'} by the deadline. You are reminded in the system 3 days before it is due.
      </Notice>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-600">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{loading ? '–' : value}</p>
          </div>
        ))}
      </div>

      {assessments.length > 0 && (
        <section className="rounded-xl border border-brand/30 bg-white">
          <div className="flex items-center gap-2 border-b border-brand/20 bg-brand-50 px-5 py-3">
            <Icon noobserver icon="mdi:clipboard-text-outline" className="text-lg text-brand" />
            <h2 className="text-sm font-bold text-gray-900">Exemption assessments ({assessments.length})</h2>
          </div>
          <ul className="divide-y divide-gray-100">
            {assessments.map((row) => (
              <li key={row.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{row.study_title}</p>
                  <p className="mt-1 text-xs text-gray-500">{row.protocol_code ?? '—'} · Preliminary Assessment Form for Exemption from Review (FM-AAC-IRB-2048)</p>
                </div>
                <Link to={`${dashboardRolePaths['irb-reviewer']}/classification/${row.id}`} className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark">
                  Assess
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Assigned protocols</h2>
        {loading ? (
          <LoadingState label="Loading assignments…" />
        ) : assignments.length === 0 ? (
          <EmptyState title="No protocols are assigned to you yet." />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-y border-gray-200 bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Protocol</th>
                  <th className="px-3 py-3 font-medium">Assignment</th>
                  <th className="px-3 py-3 font-medium">Assigned</th>
                  <th className="px-3 py-3 font-medium">Deadline</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3"><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {assignments.map((row) => {
                  const state = stateOf(row)
                  const left = daysLeft(row.due_date)
                  const busy = busyId === row.id
                  const type = row.protocol?.review_type ? reviewTypeLabels[row.protocol.review_type] : ''
                  return (
                    <tr key={row.id}>
                      <td className="px-4 py-3 align-top sm:px-6">
                        <p className="text-gray-900">{row.protocol?.study_title ?? 'No longer shared with you'}</p>
                        <p className="text-xs text-gray-500">{row.protocol?.protocol_code ?? '—'}</p>
                      </td>
                      <td className="px-3 py-3 align-top text-gray-700">
                        {row.review_round > 1 ? 'Compliance review of the resubmission' : `${type}${type ? ', ' : ''}${isReviewer ? 'primary reviewer' : 'Independent Consultant'}`}
                      </td>
                      <td className="px-3 py-3 align-top text-gray-700">{formatDate(row.assigned_at)}</td>
                      <td className="px-3 py-3 align-top">
                        <p className="text-gray-900">{formatDate(row.due_date)}</p>
                        {left !== null && (state === 'answer' || state === 'declare' || state === 'in_progress') && (
                          <p className={`text-xs ${left < 0 ? 'text-danger' : 'text-gray-500'}`}>{left < 0 ? `${-left} days over` : `${left} days left`}</p>
                        )}
                      </td>
                      <td className={`px-3 py-3 align-top text-xs font-semibold ${stateLabels[state].tone}`}>
                        {state === 'submitted' ? `Submitted ${formatDate(row.reviews.find((review) => review.submitted_at)?.submitted_at ?? null)}` : stateLabels[state].label}
                      </td>
                      <td className="px-3 py-3 text-right align-top">
                        {state === 'answer' ? (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setReason('')
                                setReasonError(null)
                                setDeclining(row)
                              }}
                              className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                            >
                              Decline
                            </button>
                            <button type="button" disabled={busy} onClick={() => void respond(row, true)} className="h-9 rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                              Accept
                            </button>
                          </div>
                        ) : state === 'declined' || state === 'recused' ? (
                          <span className="text-xs text-gray-400">—</span>
                        ) : (
                          <Link
                            to={`${listPath}/${row.id}`}
                            className={state === 'submitted' || state === 'closed' ? 'text-sm font-bold text-brand hover:underline' : 'inline-flex h-9 items-center rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50'}
                          >
                            {state === 'declare' ? 'Declare' : state === 'in_progress' ? 'Open' : 'View'}
                          </Link>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(declining)}
        onOpenChange={(open) => !open && setDeclining(null)}
        title="Decline this assignment?"
        description="The Chairperson and the Secretariat see your reason and assign a replacement."
        confirmLabel="Decline"
        tone="danger"
        busy={Boolean(declining && busyId === declining.id)}
        onConfirm={confirmDecline}
      >
        <div>
          <label htmlFor="decline-reason" className="mb-1.5 block text-sm text-gray-800">
            Reason <RequiredMark />
          </label>
          <textarea
            id="decline-reason"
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

export default MyAssignments
