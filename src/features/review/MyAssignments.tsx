import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import { formatDate, formatDateTime, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import {
  assignmentStatusLabels,
  assignmentStatusOf,
  assignmentStatusTones,
  respondToAssignment,
  reviewTypeLabels,
  reviewTypeTones,
  type ReviewType,
  type ReviewerAssignment,
} from './reviewApi'

type AssignmentRow = ReviewerAssignment & {
  protocol: { protocol_code: string | null; study_title: string; review_type: ReviewType | null; status: ProtocolStatus } | null
}

type AssessmentRow = { id: string; protocol_code: string | null; study_title: string; completeness_confirmed_at: string | null }

type AssigneeRole = Extract<DashboardRole, 'irb-reviewer' | 'independent-consultant'>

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
          .select('*, protocol:protocols(protocol_code, study_title, review_type, status)')
          .eq('assignee_user_id', user.id)
          .eq('assignment_role', assignmentRole)
          .order('assigned_at', { ascending: false }),
        isReviewer
          ? client
            .from('protocols')
            .select('id, protocol_code, study_title, completeness_confirmed_at')
            .eq('exempt_designee_id', user.id)
            .eq('status', 'for_classification')
          : Promise.resolve({ data: [], error: null }),
      ])
      if (assignmentResult.error) throw new Error(assignmentResult.error.message)
      if (assessmentResult.error) throw new Error(assessmentResult.error.message)
      setAssignments(assignmentResult.data as unknown as AssignmentRow[])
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

  const pending = assignments.filter((assignment) => assignment.accepted === null)
  const answered = assignments.filter((assignment) => assignment.accepted !== null)
  const responseDays = (assignment: AssignmentRow) => (assignment.protocol?.review_type === 'full_board' ? 3 : 2)

  const describe = (assignment: AssignmentRow) => (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-gray-900">{assignment.protocol?.study_title ?? 'Protocol no longer shared with you'}</p>
        {assignment.protocol?.review_type && (
          <span className={`inline-flex rounded-full border px-2 py-px text-[11px] font-semibold ${reviewTypeTones[assignment.protocol.review_type]}`}>
            {reviewTypeLabels[assignment.protocol.review_type]}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-gray-500">
        {assignment.protocol?.protocol_code ?? '—'} · assigned {formatDateTime(assignment.assigned_at)} · due {formatDate(assignment.due_date)}
      </p>
    </div>
  )

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">{isReviewer ? 'My reviews' : 'Assigned protocols'}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {isReviewer
            ? 'Protocols the Chairperson assigned to you as a primary reviewer. Accept or decline each assignment; you can open the protocol after you accept.'
            : 'Protocols where the Chairperson asked for your expert opinion. Accept or decline each invitation.'}
        </p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      {loading ? (
        <LoadingState label="Loading assignments…" />
      ) : (
        <>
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
                    <Link
                      to={`${dashboardRolePaths['irb-reviewer']}/classification/${row.id}`}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
                    >
                      Assess
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-xl border border-amber-200 bg-white">
            <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50 px-5 py-3">
              <Icon noobserver icon="mdi:email-outline" className="text-lg text-amber-800" />
              <h2 className="text-sm font-bold text-amber-900">Waiting for your answer ({pending.length})</h2>
            </div>
            {pending.length === 0 ? (
              <EmptyState title="No assignments are waiting for your answer." />
            ) : (
              <ul className="divide-y divide-gray-100">
                {pending.map((assignment) => (
                  <li key={assignment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      {describe(assignment)}
                      <p className="mt-1 text-xs text-amber-800">Answer within {responseDays(assignment)} days of the notice.</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={busyId === assignment.id}
                        onClick={() => {
                          setReason('')
                          setReasonError(null)
                          setDeclining(assignment)
                        }}
                        className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={busyId === assignment.id}
                        onClick={() => void respond(assignment, true)}
                        className="h-10 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                      >
                        Accept
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-gray-200 bg-white">
            <h2 className="px-5 pt-5 text-lg font-bold leading-6 text-gray-900">Answered</h2>
            {answered.length === 0 ? (
              <EmptyState title="Nothing answered yet." />
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {answered.map((assignment) => {
                  const state = assignmentStatusOf(assignment)
                  return (
                    <li key={assignment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        {describe(assignment)}
                        {assignment.decline_reason && <p className="mt-1 text-xs text-gray-500">Your reason: {assignment.decline_reason}</p>}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-center">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${assignmentStatusTones[state]}`}>
                          {assignmentStatusLabels[state]} · {formatDate(assignment.responded_at)}
                        </span>
                        {state === 'accepted' && (
                          <Link
                            to={`${listPath}/${assignment.id}`}
                            className="inline-flex h-10 items-center justify-center rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
                          >
                            {isReviewer ? 'Open review' : 'Open consultation'}
                          </Link>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}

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
