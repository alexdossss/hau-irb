import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDate, formatDateTime, type ProtocolStatus, protocolLoadMessage } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import {
  assignmentStatusLabels,
  assignmentStatusOf,
  assignmentStatusTones,
  assignReviewers,
  defaultDueDate,
  disciplineOf,
  getReviewerPool,
  latestReviewDeadline,
  reviewDeadlineProblem,
  memberTypeLabels,
  reviewTypeLabels,
  reviewTypeTones,
  roleLabels,
  type PoolMember,
  type ReviewType,
  type ReviewerAssignment,
  withdrawAssignment,
} from './reviewApi'

type ProtocolRow = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  review_type: ReviewType | null
}

type AssignmentRow = ReviewerAssignment & { assignee: { full_name: string; member_types: PoolMember['member_types'] } | null; reviews: Array<{ submitted_at: string | null }> }

const basePath = `${dashboardRolePaths['irb-chairperson']}/reviewer-assignment`

const initialsOf = (fullName: string) =>
  fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

function describeRoles(member: PoolMember) {
  const roles = member.role_keys.filter((role) => role !== 'principal-investigator' && role !== 'co-investigator').map((role) => roleLabels[role] ?? role)
  const extras = member.member_types.filter((type) => type !== 'scientist' && type !== 'non_scientist').map((type) => memberTypeLabels[type])
  return [...roles, ...extras].join(', ')
}

function AssignReviewers({ protocolId }: { protocolId: string }) {
  const [protocol, setProtocol] = useState<ProtocolRow | null>(null)
  const [pool, setPool] = useState<PoolMember[]>([])
  const [assignments, setAssignments] = useState<AssignmentRow[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [dueDate, setDueDate] = useState(defaultDueDate)
  const [consultantId, setConsultantId] = useState('')
  const [consultantQuestion, setConsultantQuestion] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [withdrawing, setWithdrawing] = useState<AssignmentRow | null>(null)
  const [withdrawReason, setWithdrawReason] = useState('')
  const [withdrawError, setWithdrawError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, assignmentResult, poolResult] = await Promise.all([
        client.from('protocols').select('id, protocol_code, study_title, status, review_type').eq('id', protocolId).single(),
        client
          .from('reviewer_assignments')
          .select('*, assignee:users!reviewer_assignments_assignee_user_id_fkey(full_name, member_types), reviews(submitted_at)')
          .eq('protocol_id', protocolId)
          .order('assigned_at'),
        getReviewerPool(protocolId),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (assignmentResult.error) throw new Error(assignmentResult.error.message)
      setProtocol(protocolResult.data as ProtocolRow)
      setAssignments(assignmentResult.data as unknown as AssignmentRow[])
      setPool(poolResult)
      setSelected(new Set())
      setConsultantId('')
      setConsultantQuestion('')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the protocol.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const reviewers = useMemo(() => pool.filter((member) => member.role_keys.includes('irb-reviewer')), [pool])
  const round = Math.max(1, ...assignments.map((assignment) => assignment.review_round))
  const roundAssignments = assignments.filter((assignment) => assignment.review_round === round)
  const roundStatusOf = (userId: string) => {
    const current = roundAssignments.find((assignment) => assignment.assignee_user_id === userId)
    return current ? assignmentStatusOf(current) : null
  }
  const consultants = pool.filter((member) => member.role_keys.includes('independent-consultant') && roundStatusOf(member.user_id) === null)
  const maxActive = Math.max(4, ...reviewers.map((member) => member.active_reviews))
  const activePrimary = roundAssignments.filter((assignment) => assignment.assignment_role === 'primary_reviewer' && assignment.accepted !== false)
  const chosen = [
    ...activePrimary.map((assignment) => ({ name: assignment.assignee?.full_name ?? 'Reviewer', discipline: disciplineOf(assignment.assignee?.member_types) })),
    ...reviewers.filter((member) => selected.has(member.user_id)).map((member) => ({ name: member.full_name, discipline: disciplineOf(member.member_types) })),
  ]
  const scientist = chosen.find((item) => item.discipline === 'scientist')
  const nonScientist = chosen.find((item) => item.discipline === 'non_scientist')
  const ruleMet = chosen.length >= 2 && Boolean(scientist) && Boolean(nonScientist)
  const canAssign = protocol !== null && (protocol.status === 'for_classification' || protocol.status === 'under_review') && (protocol.review_type === 'expedited' || protocol.review_type === 'full_board')

  const toggle = (userId: string) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })

  const requestAssign = () => {
    setFormError(null)
    if (selected.size === 0 && !consultantId) {
      setFormError('Choose at least one reviewer or a consultant.')
      return
    }
    if (!ruleMet) {
      setFormError('Choose at least two primary reviewers: a scientist and a non-scientist (SOP 4.1 and 4.2).')
      return
    }
    const deadlineProblem = reviewDeadlineProblem(dueDate)
    if (deadlineProblem) {
      setFormError(deadlineProblem)
      return
    }
    if (consultantId && !consultantQuestion.trim()) {
      setFormError('Enter the question for the Independent Consultant.')
      return
    }
    setConfirmOpen(true)
  }

  const assign = async () => {
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await assignReviewers(protocolId, [...selected], dueDate, consultantId || undefined, consultantQuestion.trim())
      setSuccessMessage(selected.size === 0 ? 'Independent Consultant invited. They were notified and asked to accept or decline.' : 'Reviewers assigned. They were notified and asked to accept or decline.')
      setConfirmOpen(false)
      setLoading(true)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to assign reviewers.')
    } finally {
      setBusy(false)
    }
  }

  const openWithdraw = (assignment: AssignmentRow) => {
    setWithdrawReason('')
    setWithdrawError(null)
    setWithdrawing(assignment)
  }

  const withdraw = async () => {
    if (!withdrawing) return
    if (!withdrawReason.trim()) {
      setWithdrawError('Enter the reason for withdrawing this assignment.')
      return
    }
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await withdrawAssignment(withdrawing.id, withdrawReason.trim())
      setSuccessMessage(`The assignment of ${withdrawing.assignee?.full_name ?? 'the reviewer'} was withdrawn. ${withdrawing.assignment_role === 'primary_reviewer' ? 'Assign a replacement below.' : ''}`.trim())
      setWithdrawing(null)
      await load()
    } catch (error) {
      setWithdrawing(null)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to withdraw the assignment.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading reviewers…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={basePath} className="text-sm font-semibold text-brand hover:underline">Back to reviewer assignment</Link>
      </section>
    )
  }

  const responseDays = protocol.review_type === 'full_board' ? 3 : 2

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={basePath} className="hover:text-brand hover:underline">Reviewer assignment</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">{protocol.protocol_code ?? 'Not yet coded'}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Assign reviewers</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {protocol.review_type && (
            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${reviewTypeTones[protocol.review_type]}`}>{reviewTypeLabels[protocol.review_type]}</span>
          )}
          <StatusBadge status={protocol.status} />
        </div>
        <p className="mt-2 text-sm text-gray-700">{protocol.study_title} · {protocol.protocol_code}</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <Notice tone="info" title="Assignment rule">
        Expedited and Full review each need at least two primary reviewers: a scientist and a non-scientist (SOP 4.1 and 4.2). Reviewers answer within {responseDays} days. A reviewer without a member type cannot count toward the rule; the System Administrator sets it on the account.
      </Notice>

      {!canAssign && <Notice tone="warning">This protocol is not waiting for reviewers.</Notice>}

      {protocol.status === 'for_classification' && assignments.length === 0 && (
        <p className="text-sm text-gray-600">
          Wrong review type?{' '}
          <Link to={`${dashboardRolePaths['irb-chairperson']}/classification/${protocol.id}`} className="font-semibold text-brand hover:underline">
            Reopen the classification
          </Link>{' '}
          before assigning reviewers.
        </p>
      )}

      {assignments.length > 0 && (
        <section className="rounded-xl border border-gray-200 bg-white">
          <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Current assignments</h2>
          <ul className="mt-3 divide-y divide-gray-100">
            {assignments.map((assignment) => {
              const state = assignmentStatusOf(assignment)
              const discipline = disciplineOf(assignment.assignee?.member_types)
              const canWithdraw =
                protocol.status === 'under_review' &&
                assignment.review_round === round &&
                assignment.accepted !== false &&
                !assignment.reviews.some((review) => review.submitted_at)
              return (
                <li key={assignment.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{assignment.assignee?.full_name ?? 'Reviewer'}</p>
                    <p className="text-xs text-gray-500">
                      {assignment.assignment_role === 'independent_consultant' ? 'Independent Consultant' : `Primary reviewer${discipline ? ` · ${memberTypeLabels[discipline]}` : ''}`}
                      {assignment.review_round > 1 ? ` · round ${assignment.review_round}` : ''}
                      {' · '}assigned {formatDateTime(assignment.assigned_at)} · due {formatDate(assignment.due_date)}
                    </p>
                    {assignment.decline_reason && <p className="mt-1 text-xs text-danger">Reason: {assignment.decline_reason}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-3 self-start sm:self-center">
                    <span className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${assignmentStatusTones[state]}`}>
                      {assignmentStatusLabels[state]}
                      {assignment.responded_at ? ` · ${formatDate(assignment.responded_at)}` : ''}
                    </span>
                    {canWithdraw && (
                      <button type="button" disabled={busy} onClick={() => openWithdraw(assignment)} className="inline-flex min-h-10 items-center text-sm font-semibold text-danger hover:underline disabled:opacity-60 xl:min-h-0">
                        Withdraw
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {canAssign && (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            <section className="rounded-xl border border-gray-200 bg-white">
              <div className="px-4 pt-5 sm:px-6">
                <h2 className="text-lg font-bold leading-6 text-gray-900">Reviewers</h2>
                <p className="mt-1 text-sm text-gray-500">{activePrimary.length > 0 ? 'Add reviewers or replace anyone who declined or was withdrawn' : 'Select at least two primary reviewers'}</p>
              </div>
              {reviewers.length === 0 ? (
                <EmptyState title="No IRB Board Members are available." description="The System Administrator gives the IRB Board Member role to Board members." />
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="border-y border-gray-200 bg-gray-50 text-xs text-gray-500">
                      <tr>
                        <th className="w-12 px-4 py-3 sm:px-6"><span className="sr-only">Select</span></th>
                        <th className="px-3 py-3 font-medium">Reviewer</th>
                        <th className="px-3 py-3 font-medium">Classification</th>
                        <th className="px-3 py-3 font-medium">Active reviews</th>
                        <th className="px-3 py-3 font-medium">Last assigned</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reviewers.map((member) => {
                        const discipline = disciplineOf(member.member_types)
                        const roundStatus = roundStatusOf(member.user_id)
                        const assigned = roundStatus !== null
                        const checked = selected.has(member.user_id)
                        return (
                          <tr key={member.user_id} className={checked ? 'bg-brand-50' : ''}>
                            <td className="px-4 py-3 align-top sm:px-6">
                              <input
                                type="checkbox"
                                aria-label={`Select ${member.full_name}`}
                                checked={checked || (assigned && roundStatus !== 'declined')}
                                disabled={assigned}
                                onChange={() => toggle(member.user_id)}
                                className="mt-1 h-4.5 w-4.5 accent-brand disabled:opacity-50"
                              />
                            </td>
                            <td className="px-3 py-3 align-top">
                              <div className="flex items-start gap-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">{initialsOf(member.full_name)}</span>
                                <div className="min-w-0">
                                  <p className="text-gray-900">{member.full_name}</p>
                                  <p className="text-xs text-gray-500">{describeRoles(member)}</p>
                                  {assigned && (
                                    <span className={`mt-1 inline-flex rounded-full border px-2 py-px text-[11px] font-semibold ${assignmentStatusTones[roundStatus ?? 'pending']}`}>
                                      {assignmentStatusLabels[roundStatus ?? 'pending']}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 align-top">
                              {discipline ? (
                                <span className={`text-xs ${discipline === 'scientist' ? 'text-blue-700' : 'text-amber-800'}`}>{memberTypeLabels[discipline]}</span>
                              ) : (
                                <span className="text-xs text-gray-400">Not set</span>
                              )}
                            </td>
                            <td className="px-3 py-3 align-top">
                              <div className="flex items-center gap-2">
                                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
                                  <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (member.active_reviews / maxActive) * 100)}%` }} />
                                </span>
                                <span className="text-xs text-gray-700">{member.active_reviews}</span>
                              </div>
                            </td>
                            <td className="px-3 py-3 align-top text-gray-700">{member.last_assigned_at ? formatDate(member.last_assigned_at) : 'Never'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-lg font-bold leading-6 text-gray-900">Independent Consultant</h2>
              <p className="mt-1 text-sm text-gray-500">Optional, when the needed expertise is not on the Board</p>
              <label htmlFor="consultant" className="mt-4 mb-1.5 block text-sm text-gray-800">Consultant</label>
              <select
                id="consultant"
                value={consultantId}
                onChange={(event) => setConsultantId(event.target.value)}
                className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              >
                <option value="">None needed for this protocol</option>
                {consultants.map((member) => (
                  <option key={member.user_id} value={member.user_id}>{member.full_name}</option>
                ))}
              </select>
              {consultantId && (
                <>
                  <label htmlFor="consultant-question" className="mt-4 mb-1.5 block text-sm text-gray-800">
                    Question for the consultant <RequiredMark />
                  </label>
                  <textarea
                    id="consultant-question"
                    rows={3}
                    value={consultantQuestion}
                    onChange={(event) => setConsultantQuestion(event.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                  <p className="mt-1.5 text-xs text-gray-500">The consultant gives advisory input only; they do not vote.</p>
                </>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-lg font-bold leading-6 text-gray-900">Assignment summary</h2>
              <ul className="mt-4 space-y-3">
                {[
                  { label: 'Scientist reviewer', person: scientist },
                  { label: 'Non-scientist reviewer', person: nonScientist },
                ].map(({ label, person }) => (
                  <li key={label} className="flex items-start gap-3">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${person ? 'border-success/30 bg-success-bg text-success' : 'border-gray-200 bg-gray-50 text-gray-300'}`}>
                      <Icon noobserver icon="mdi:check" className="text-sm" />
                    </span>
                    <div>
                      <p className="text-sm text-gray-900">{label}</p>
                      <p className="text-xs text-gray-500">{person?.name ?? 'Not chosen yet'}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <label htmlFor="due-date" className="mt-5 mb-1.5 block text-sm text-gray-800">
                Review deadline <RequiredMark />
              </label>
              <input
                id="due-date"
                type="date"
                value={dueDate}
                max={latestReviewDeadline()}
                onChange={(event) => setDueDate(event.target.value)}
                className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
              <p className="mt-1.5 text-xs text-gray-500">A working day, at most 10 working days from today. Reviewers are notified of the protocol and this deadline.</p>
              {formError && <p role="alert" className="mt-3 text-sm text-danger">{formError}</p>}
              <button
                type="button"
                disabled={busy}
                onClick={requestAssign}
                className="mt-4 h-11 w-full rounded-md bg-brand text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {busy ? 'Assigning…' : 'Assign reviewers'}
              </button>
            </section>
            <p className="flex items-start gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
              <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-base" />
              The Chairperson may be a primary reviewer when there is no conflict of interest. The Secretariat then records the assignment before the Chairperson's review can be accepted (SOP 4.1).
            </p>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Assign these reviewers?"
        description={`Each one is notified and asked to accept or decline within ${responseDays} days. The review is due ${formatDate(dueDate)}.`}
        confirmLabel="Assign reviewers"
        busy={busy}
        onConfirm={() => void assign()}
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          {reviewers.filter((member) => selected.has(member.user_id)).map((member) => (
            <li key={member.user_id}>{member.full_name}</li>
          ))}
          {consultantId && <li>{consultants.find((member) => member.user_id === consultantId)?.full_name} (Independent Consultant)</li>}
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(withdrawing)}
        onOpenChange={(open) => {
          if (!open) setWithdrawing(null)
        }}
        title="Withdraw this assignment?"
        description={`${withdrawing?.assignee?.full_name ?? 'The reviewer'} loses access to the protocol and is told the reason. The assignment stays in the record.`}
        confirmLabel="Withdraw"
        tone="danger"
        busy={busy}
        onConfirm={() => void withdraw()}
      >
        <label htmlFor="withdraw-reason" className="mb-1.5 block text-sm text-gray-800">Reason <RequiredMark /></label>
        <textarea
          id="withdraw-reason"
          rows={3}
          value={withdrawReason}
          onChange={(event) => setWithdrawReason(event.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
        />
        {withdrawError && <p role="alert" className="mt-1.5 text-sm text-danger">{withdrawError}</p>}
      </ConfirmDialog>
    </section>
  )
}

export default AssignReviewers
