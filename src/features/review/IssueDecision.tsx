import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDate, formatDateTime, type DocumentWithVersions, type ProtocolStatus, protocolLoadMessage } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import ProtocolFilesCard from './ProtocolFilesCard'
import {
  acceptReview,
  addDays,
  complianceDecisionLabels,
  consentFormCode,
  consentFormItems,
  consultantFormCode,
  defaultDueDate,
  disciplineOf,
  expeditedDecisionOrder,
  hasReviewPair,
  issueDecision,
  latestReviewDeadline,
  letterLabels,
  memberTypeLabels,
  protocolFormCode,
  protocolFormSections,
  recommendationLabels,
  recommendationTones,
  referProtocol,
  returnOutcomeLabels,
  returnReview,
  reviewDeadlineProblem,
  reviewTypeLabels,
  reviewTypeTones,
  sendDelayNotice,
  sendToOriginalReviewers,
  todayInManila,
  type ConsentFormAnswers,
  type Decision,
  type MemberType,
  type ModificationRequest,
  type ProtocolFormAnswers,
  type Recommendation,
  type Review,
  type ReviewerAssignment,
  type ReviewReturn,
  type ReviewType,
} from './reviewApi'

type ProtocolRow = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  review_type: ReviewType | null
  resubmitted_at: string | null
  resubmission_logged_at: string | null
  proponent: { full_name: string; external_institution: string | null } | null
}

type AssignmentRow = ReviewerAssignment & {
  assignee: { full_name: string; member_types: MemberType[]; account_status: string } | null
  reviews: Review[]
  review_returns: ReviewReturn[]
}

type Choice = Recommendation | 'refer'

const basePath = `${dashboardRolePaths['irb-chairperson']}/decisions`

const initialsOf = (fullName: string) =>
  fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

const itemLabel = Object.fromEntries(protocolFormSections.flatMap((section) => section.items.map((item) => [item.key, item.label])))
const consentLabel = Object.fromEntries(consentFormItems.map((item) => [item.key, item.label]))
const inputClass = 'w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      {children}
    </section>
  )
}

function FormAnswers({ reviews }: { reviews: Review[] }) {
  const [open, setOpen] = useState(false)
  const protocolForm = reviews.find((review) => review.form_code === protocolFormCode)
  const consentForm = reviews.find((review) => review.form_code === consentFormCode)
  if (!protocolForm && !consentForm) return null
  const flagged = Object.entries((protocolForm?.answers as ProtocolFormAnswers | undefined) ?? {}).filter(([, entry]) => entry.rating === 'revise' || entry.comment)
  const consentFlags = Object.entries((consentForm?.answers as ConsentFormAnswers | undefined) ?? {}).filter(([, entry]) => entry.answer === 'no' || entry.comment)

  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        {open ? 'Hide form answers' : `View form answers (${flagged.length + consentFlags.length} flagged)`}
        <Icon noobserver icon={open ? 'mdi:chevron-up' : 'mdi:chevron-down'} />
      </button>
      {open && (
        <div className="mt-3 space-y-3 rounded-lg bg-gray-50 p-3 text-sm">
          {protocolForm && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">FM-AAC-IRB-2028 · items marked Revise or commented</p>
              {flagged.length === 0 ? (
                <p className="mt-1 text-gray-600">All items Adequate or N/A, without comments.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {flagged.map(([key, entry]) => (
                    <li key={key}><span className="font-semibold text-gray-900">{itemLabel[key] ?? key}</span> · {entry.rating === 'revise' ? 'Revise' : entry.rating === 'na' ? 'N/A' : 'Adequate'}{entry.comment ? `: ${entry.comment}` : ''}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {consentForm && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">FM-AAC-IRB-2029 · elements marked No or commented</p>
              {consentFlags.length === 0 ? (
                <p className="mt-1 text-gray-600">All elements present or not applicable, without comments.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {consentFlags.map(([key, entry]) => (
                    <li key={key}><span className="font-semibold text-gray-900">{consentLabel[key] ?? key}</span> · {entry.answer === 'no' ? 'No' : entry.answer === 'na' ? 'N/A' : 'Yes'}{entry.location ? ` (${entry.location})` : ''}{entry.comment ? `: ${entry.comment}` : ''}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}

function ReturnHistory({ returns }: { returns: ReviewReturn[] }) {
  if (returns.length === 0) return null
  return (
    <ol className="mt-3 space-y-2 border-l-2 border-amber-200 pl-3 text-sm">
      {[...returns].sort((left, right) => left.return_number - right.return_number).map((item) => (
        <li key={item.id}>
          <p className="text-gray-900"><span className="font-semibold">Returned {formatDateTime(item.returned_at)}:</span> {item.reason}</p>
          <p className="text-xs text-gray-600">
            {item.outcome ? `${returnOutcomeLabels[item.outcome]} ${formatDateTime(item.answered_at)}` : 'Waiting for the reviewer'}
            {item.explanation ? ` · "${item.explanation}"` : ''}
          </p>
        </li>
      ))}
    </ol>
  )
}

function ReviewCard({ assignment, canAct, busy, onAccept, onReturn }: { assignment: AssignmentRow; canAct: boolean; busy: boolean; onAccept: () => void; onReturn: () => void }) {
  const protocolForm = assignment.reviews.find((review) => review.form_code === protocolFormCode)
  const discipline = protocolForm?.reviewer_classification ?? disciplineOf(assignment.assignee?.member_types)
  const name = assignment.assignee?.full_name ?? 'Reviewer'
  const submitted = Boolean(protocolForm?.submitted_at)
  const openReturn = assignment.review_returns.find((item) => !item.outcome)

  return (
    <li className="rounded-lg border border-gray-200 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">{initialsOf(name)}</span>
        <span className="text-sm font-semibold text-gray-900">{name}</span>
        {discipline && (
          <span className={`rounded-full border px-2 py-px text-[11px] font-semibold ${discipline === 'scientist' ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
            {memberTypeLabels[discipline]}
          </span>
        )}
        {submitted && protocolForm?.recommended_action && (
          <span className={`rounded-full border px-2 py-px text-[11px] font-semibold ${recommendationTones[protocolForm.recommended_action]}`}>{recommendationLabels[protocolForm.recommended_action]}</span>
        )}
        <span className="ml-auto text-xs font-semibold">
          {assignment.review_accepted_at ? (
            <span className="text-success">Accepted {formatDate(assignment.review_accepted_at)}</span>
          ) : openReturn ? (
            <span className="text-amber-700">Returned, due {formatDate(assignment.due_date)}</span>
          ) : submitted && canAct ? (
            <span className="text-blue-700">Waiting for your acceptance</span>
          ) : submitted ? (
            <span className="text-gray-600">Submitted</span>
          ) : (
            <span className="text-gray-500">Not submitted, due {formatDate(assignment.due_date)}</span>
          )}
        </span>
      </div>
      {submitted && <p className="mt-3 whitespace-pre-line text-sm text-gray-700">{protocolForm?.comments}</p>}
      {submitted && <p className="mt-2 text-xs text-gray-500">Submitted {formatDateTime(protocolForm?.submitted_at ?? null)}</p>}
      {submitted && <FormAnswers reviews={assignment.reviews} />}
      <ReturnHistory returns={assignment.review_returns} />
      {canAct && submitted && !assignment.review_accepted_at && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={onAccept} className="h-9 rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
            Accept review
          </button>
          <button type="button" disabled={busy} onClick={onReturn} className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
            Return with reason
          </button>
        </div>
      )}
    </li>
  )
}

function IssueDecision({ protocolId, embedded = false }: { protocolId: string; embedded?: boolean }) {
  const [protocol, setProtocol] = useState<ProtocolRow | null>(null)
  const [assignments, setAssignments] = useState<AssignmentRow[]>([])
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [items, setItems] = useState<ModificationRequest[]>([])
  const [renewed, setRenewed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [choice, setChoice] = useState<Choice | null>(null)
  const [referType, setReferType] = useState<ReviewType>('full_board')
  const [summary, setSummary] = useState('')
  const [start, setStart] = useState(todayInManila)
  const [end, setEnd] = useState(() => addDays(todayInManila(), 364))
  const [requests, setRequests] = useState<Array<{ section: string; details: string }>>([{ section: '', details: '' }])
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sendOpen, setSendOpen] = useState(false)
  const [sendDue, setSendDue] = useState(defaultDueDate)
  const [returning, setReturning] = useState<AssignmentRow | null>(null)
  const [returnReason, setReturnReason] = useState('')
  const [returnDue, setReturnDue] = useState(defaultDueDate)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [delayOpen, setDelayOpen] = useState(false)
  const [delayDate, setDelayDate] = useState('')
  const [delayReason, setDelayReason] = useState('')

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, assignmentResult, documentsResult, decisionsResult, itemsResult, referralsResult] = await Promise.all([
        client
          .from('protocols')
          .select('id, protocol_code, study_title, status, review_type, resubmitted_at, resubmission_logged_at, proponent:users!protocols_pi_user_id_fkey(full_name, external_institution)')
          .eq('id', protocolId)
          .single(),
        client
          .from('reviewer_assignments')
          .select('*, assignee:users!reviewer_assignments_assignee_user_id_fkey(full_name, member_types, account_status), reviews(*), review_returns(*)')
          .eq('protocol_id', protocolId)
          .order('assigned_at'),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
        client.from('decisions').select('*').eq('protocol_id', protocolId).order('decided_at', { ascending: false }),
        client.from('modification_requests').select('*').eq('protocol_id', protocolId).order('item_number'),
        client.from('review_referrals').select('*').eq('protocol_id', protocolId).eq('source', 'compliance_review'),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (assignmentResult.error) throw new Error(assignmentResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      if (decisionsResult.error) throw new Error(decisionsResult.error.message)
      if (itemsResult.error) throw new Error(itemsResult.error.message)
      if (referralsResult.error) throw new Error(referralsResult.error.message)
      const loaded = protocolResult.data as unknown as ProtocolRow
      setProtocol(loaded)
      setAssignments(assignmentResult.data as unknown as AssignmentRow[])
      setDocuments(documentsResult.data)
      setDecisions(decisionsResult.data)
      setItems(itemsResult.data)
      setRenewed(Boolean(loaded.resubmission_logged_at && referralsResult.data.some((referral) => referral.referred_at >= (loaded.resubmission_logged_at ?? ''))))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the protocol.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await action()
      setSuccessMessage(success)
      setConfirmOpen(false)
      setSendOpen(false)
      setReturning(null)
      setDelayOpen(false)
      setChoice(null)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setSendOpen(false)
      setReturning(null)
      setDelayOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading protocol…" /></section>
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={basePath} className="text-sm font-semibold text-brand hover:underline">Back to decisions</Link>
      </section>
    )
  }

  const round = Math.max(1, ...assignments.map((assignment) => assignment.review_round))
  const roundAssignments = assignments.filter((assignment) => assignment.review_round === round)
  const primary = roundAssignments.filter((assignment) => assignment.assignment_role === 'primary_reviewer' && assignment.accepted !== false)
  const submittedReviews = primary.filter((assignment) => assignment.reviews.some((review) => review.submitted_at))
  const consultants = assignments.filter((assignment) => assignment.assignment_role === 'independent_consultant' && assignment.reviews.some((review) => review.submitted_at))
  const isResubmission = protocol.status === 'resubmitted' && Boolean(protocol.resubmission_logged_at) && !renewed
  const isCompliance = isResubmission || (protocol.status === 'under_review' && round > 1 && Boolean(protocol.resubmission_logged_at))
  const pairAssignments = roundAssignments.length > 0 && protocol.status === 'under_review' ? roundAssignments : assignments
  const needsReplacement = protocol.status === 'under_review' && !hasReviewPair(pairAssignments, false)
  const allIn = primary.length > 0 && submittedReviews.length === primary.length
  const allAccepted = allIn && primary.every((assignment) => assignment.review_accepted_at)
  const canActOnReviews = protocol.status === 'under_review'
  const expedited = protocol.review_type === 'expedited'
  const waitingForDecision = expedited && (isResubmission || (protocol.status === 'under_review' && allAccepted && hasReviewPair(pairAssignments, true)))
  const canRefer = isResubmission || (protocol.status === 'under_review' && expedited && primary.every((assignment) => assignment.reviews.some((review) => review.submitted_at) || assignment.review_returns.length > 0) && primary.length > 0)
  const latestDecision = decisions[0] ?? null
  const latestItems = latestDecision ? items.filter((item) => item.decision_id === latestDecision.id) : []
  const needsItems = choice === 'minor_modification'
  const decisionLabel = (value: Recommendation) => (isCompliance ? complianceDecisionLabels[value] : recommendationLabels[value])

  const requestIssue = () => {
    setFormError(null)
    if (!choice) return setFormError('Choose the result.')
    if (choice === 'refer') {
      if (!summary.trim()) return setFormError('Write the reason for the referral.')
      return setConfirmOpen(true)
    }
    if (!summary.trim()) return setFormError('Write the consolidated summary.')
    if (choice === 'approval' && (!start || !end || end <= start)) return setFormError('Enter an approved period that ends after it starts.')
    if (needsItems && requests.every((request) => !request.details.trim())) return setFormError('Add at least one required modification.')
    if (needsItems && requests.some((request) => request.section.trim() && !request.details.trim())) return setFormError('Describe every required modification.')
    setConfirmOpen(true)
  }

  const confirm = () => {
    if (!choice) return
    if (choice === 'refer') {
      const type = isResubmission ? referType : 'full_board'
      void run(() => referProtocol(protocolId, type, summary.trim()), `Referred to ${reviewTypeLabels[type]}. The PI, the research team and the Secretariat were notified.`)
      return
    }
    void run(
      () =>
        issueDecision(
          protocolId,
          choice,
          summary.trim(),
          needsItems ? requests.filter((request) => request.details.trim()).map((request) => ({ section: request.section.trim(), details: request.details.trim() })) : [],
          choice === 'approval' ? start : undefined,
          choice === 'approval' ? end : undefined,
        ),
      `Decision issued: ${decisionLabel(choice)}. The Principal Investigator and the Secretariat were notified.`,
    )
  }

  const letterCode = choice === 'approval' ? 'FM-AAC-IRB-2036' : choice === 'disapproval' ? 'FM-AAC-IRB-2038' : choice === 'minor_modification' ? 'FM-AAC-IRB-2037' : null

  return (
    <section className={embedded ? 'space-y-6' : 'mx-auto max-w-360 space-y-6 pb-10'}>
      {!embedded && (
        <header>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
            <Link to={basePath} className="hover:text-brand hover:underline">Decisions</Link>
            <Icon noobserver icon="mdi:chevron-right" className="text-base" />
            <span className="text-gray-700">{protocol.protocol_code}</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">Reviews and decision</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {protocol.review_type && <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${reviewTypeTones[protocol.review_type]}`}>{reviewTypeLabels[protocol.review_type]}</span>}
            <StatusBadge status={protocol.status} />
            {isCompliance && <span className="text-xs text-gray-600">Compliance review of the resubmission</span>}
          </div>
          <p className="mt-2 text-sm text-gray-700">
            {protocol.study_title} · PI: {protocol.proponent?.full_name ?? 'Unknown'}{protocol.proponent?.external_institution ? ' (External researcher)' : ''}
          </p>
        </header>
      )}

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}
      {needsReplacement && (
        <Notice tone="warning" title="A replacement reviewer is needed">
          A scientist and a non-scientist review are both needed before the decision (SOP 4.1). A reviewer who declined, was recused or whose account was deactivated does not count.
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-6">
          {isResubmission && latestItems.length > 0 && (
            <Card title="Required modifications and the PI's responses" subtitle={`Resubmitted ${formatDateTime(protocol.resubmitted_at)} · logged by the Secretariat ${formatDateTime(protocol.resubmission_logged_at)}`}>
              <ol className="mt-4 space-y-3">
                {latestItems.map((item) => (
                  <li key={item.id} className="rounded-lg border border-gray-200 p-3 text-sm">
                    <p className="font-semibold text-gray-900">Item {item.item_number}{item.document_section ? ` · ${item.document_section}` : ''}</p>
                    <p className="mt-1 text-gray-700">{item.request_details}</p>
                    <p className="mt-2 text-xs text-gray-500">PI's response</p>
                    <p className="whitespace-pre-line text-gray-900">{item.pi_response}</p>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          <Card
            title="Scientist and non-scientist reviews"
            subtitle={primary.length === 0 ? 'No primary reviewers in this round' : `${submittedReviews.length} of ${primary.length} submitted · ${primary.filter((assignment) => assignment.review_accepted_at).length} accepted${round > 1 ? ` · round ${round}` : ''}`}
          >
            {primary.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">{isResubmission ? 'You can decide the compliance review yourself, or send it to the original reviewers.' : 'No reviewers yet.'}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {primary.map((assignment) => (
                  <ReviewCard
                    key={assignment.id}
                    assignment={assignment}
                    canAct={canActOnReviews}
                    busy={busy}
                    onAccept={() => void run(() => acceptReview(assignment.id), `You accepted the review of ${assignment.assignee?.full_name ?? 'the reviewer'}.`)}
                    onReturn={() => {
                      setReturnReason('')
                      setReturnDue(defaultDueDate())
                      setDialogError(null)
                      setReturning(assignment)
                    }}
                  />
                ))}
              </ul>
            )}
            {canActOnReviews && allIn && !allAccepted && (
              <p className="mt-3 text-xs text-gray-500">Accept each review, or return it with your reason. The reviewer revises it or keeps it with an explanation, and every version stays in the record. If you still disagree, refer the protocol to Full Review.</p>
            )}
          </Card>

          {consultants.length > 0 && (
            <Card title="Independent Consultant" subtitle="Assessment forms and expert opinion. Advisory only, no vote">
              <ul className="mt-4 space-y-3">
                {consultants.map((assignment) => {
                  const opinion = assignment.reviews.find((review) => review.form_code === consultantFormCode)
                  return (
                    <li key={assignment.id} className="rounded-lg border border-gray-200 p-4 text-sm">
                      <p className="font-semibold text-gray-900">{assignment.assignee?.full_name}</p>
                      <p className="mt-1 text-xs text-gray-500">Question: {assignment.consultant_question}</p>
                      <p className="mt-2 whitespace-pre-line text-gray-700">{opinion?.comments}</p>
                      <FormAnswers reviews={assignment.reviews} />
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}

          {!waitingForDecision && latestDecision && (
            <Card title="Latest decision">
              <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-gray-500">Decision</dt><dd className="mt-1 font-semibold text-gray-900">{recommendationLabels[latestDecision.final_decision]}</dd></div>
                <div><dt className="text-xs text-gray-500">Issued</dt><dd className="mt-1 text-gray-900">{formatDateTime(latestDecision.decided_at)}</dd></div>
                {latestDecision.approval_start_date && (
                  <div className="sm:col-span-2"><dt className="text-xs text-gray-500">Approved period</dt><dd className="mt-1 text-gray-900">{formatDate(latestDecision.approval_start_date)} to {formatDate(latestDecision.approval_expiry_date)}</dd></div>
                )}
                <div className="sm:col-span-2"><dt className="text-xs text-gray-500">Consolidated summary</dt><dd className="mt-1 whitespace-pre-line text-gray-900">{latestDecision.consolidated_recommendation}</dd></div>
                {latestItems.length > 0 && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-gray-500">Required modifications</dt>
                    <dd className="mt-1">
                      <ol className="list-decimal space-y-1 pl-5 text-gray-900">
                        {latestItems.map((item) => <li key={item.id}>{item.document_section ? `${item.document_section}: ` : ''}{item.request_details}</li>)}
                      </ol>
                    </dd>
                  </div>
                )}
              </dl>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          {waitingForDecision || canRefer ? (
            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-lg font-bold leading-6 text-gray-900">{isCompliance ? 'Compliance review result' : 'Result of the Expedited Review'}</h2>
              <p className="mt-1 text-xs text-gray-500">SOP page 12 flowchart. You choose the result; the system does not suggest one.</p>
              <div role="radiogroup" aria-label="Result" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {waitingForDecision && expeditedDecisionOrder.map((value) => (
                  <label key={value} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 ${choice === value ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                    <input type="radio" name="decision" checked={choice === value} onChange={() => setChoice(value)} className="h-4.5 w-4.5 shrink-0 accent-brand" />
                    <span className="text-sm text-gray-900">{decisionLabel(value)}</span>
                  </label>
                ))}
                {canRefer && (
                  <label className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 ${choice === 'refer' ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                    <input type="radio" name="decision" checked={choice === 'refer'} onChange={() => setChoice('refer')} className="h-4.5 w-4.5 shrink-0 accent-brand" />
                    <span className="text-sm text-gray-900">{isResubmission ? 'Refer for Renewed Review' : 'Refer to Full-Board Review'}</span>
                  </label>
                )}
              </div>

              {choice === 'refer' && isResubmission && (
                <fieldset className="mt-4">
                  <legend className="text-sm text-gray-800">Renewed review type <RequiredMark /></legend>
                  <div className="mt-2 flex gap-3">
                    {(['expedited', 'full_board'] as const).map((type) => (
                      <label key={type} className="flex items-center gap-2 text-sm text-gray-900">
                        <input type="radio" name="refer-type" checked={referType === type} onChange={() => setReferType(type)} className="h-4 w-4 accent-brand" />
                        {reviewTypeLabels[type]}
                      </label>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-gray-500">For substantial changes. The protocol goes back to reviewer assignment and a new review round starts.</p>
                </fieldset>
              )}

              {choice === 'approval' && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="approval-start" className="mb-1.5 block text-sm text-gray-800">Approved period starts <RequiredMark /></label>
                    <input id="approval-start" type="date" value={start} onChange={(event) => setStart(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
                  </div>
                  <div>
                    <label htmlFor="approval-end" className="mb-1.5 block text-sm text-gray-800">Approved period ends <RequiredMark /></label>
                    <input id="approval-end" type="date" value={end} onChange={(event) => setEnd(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
                  </div>
                  <p className="text-xs text-gray-500 sm:col-span-2">Data collection is allowed only within the approved period.</p>
                </div>
              )}

              {needsItems && (
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-gray-800">Required modifications <RequiredMark /></p>
                  {requests.map((request, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-px text-[11px] font-semibold text-amber-800">Item {index + 1}</span>
                        {requests.length > 1 && (
                          <button type="button" onClick={() => setRequests((current) => current.filter((_, position) => position !== index))} className="text-xs font-semibold text-danger hover:underline">
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        aria-label={`Document and section of item ${index + 1}`}
                        value={request.section}
                        onChange={(event) => setRequests((current) => current.map((entry, position) => (position === index ? { ...entry, section: event.target.value } : entry)))}
                        placeholder="Document and section, e.g. Study protocol, Section 3.4"
                        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                      />
                      <textarea
                        rows={2}
                        aria-label={`Required change of item ${index + 1}`}
                        value={request.details}
                        onChange={(event) => setRequests((current) => current.map((entry, position) => (position === index ? { ...entry, details: event.target.value } : entry)))}
                        placeholder="What the Principal Investigator must change"
                        className="mt-2 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                      />
                    </div>
                  ))}
                  <button type="button" onClick={() => setRequests((current) => [...current, { section: '', details: '' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    <Icon noobserver icon="mdi:plus" />
                    Add another item
                  </button>
                </div>
              )}

              {choice && (
                <div className="mt-4">
                  <label htmlFor="decision-summary" className="mb-1.5 block text-sm text-gray-800">
                    {choice === 'refer' ? 'Reason for the referral' : 'Consolidated summary'} <RequiredMark />
                  </label>
                  <textarea id="decision-summary" rows={4} value={summary} onChange={(event) => setSummary(event.target.value)} className={inputClass} />
                  <p className="mt-1.5 text-xs text-gray-500">{choice === 'refer' ? 'The PI is told the new review type. The reason is shown to the Secretariat.' : 'The PI sees this summary. Reviewer names are never shown to the PI.'}</p>
                </div>
              )}

              {letterCode && (
                <div className="mt-4 rounded-lg border border-gray-200 p-3">
                  <p className="text-sm text-gray-900">{letterLabels[letterCode]}</p>
                  <p className="mt-1 text-xs text-gray-500">The Secretariat is notified to prepare and send this letter.</p>
                </div>
              )}

              {formError && <p role="alert" className="mt-3 text-sm text-danger">{formError}</p>}
              <button type="button" disabled={busy} onClick={requestIssue} className="mt-4 h-11 w-full rounded-md bg-brand text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">
                {busy ? 'Saving…' : choice === 'refer' ? 'Refer protocol' : 'Issue decision'}
              </button>
              {!waitingForDecision && expedited && protocol.status === 'under_review' && (
                <p className="mt-2 text-center text-xs text-gray-500">Approval, Minor Modifications and Disapproval open after you accept both reviews.</p>
              )}
            </section>
          ) : (
            <Notice tone="info">
              {protocol.review_type === 'full_board'
                ? 'Full Review decisions are recorded after the full-board meeting. You can still accept or return each review here.'
                : protocol.status === 'under_review'
                  ? 'The result opens when every primary reviewer has submitted.'
                  : protocol.status === 'resubmitted'
                    ? 'The Secretariat checks the resubmission first.'
                    : 'This protocol is not waiting for a result.'}
            </Notice>
          )}

          {isResubmission && expedited && (
            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-base font-bold text-gray-900">Or send to the original reviewers</h2>
              <p className="mt-1 text-sm text-gray-500">Minor modifications can be decided by the Chairperson or reviewed again by the original reviewers.</p>
              <button type="button" disabled={busy} onClick={() => { setSendDue(defaultDueDate()); setDialogError(null); setSendOpen(true) }} className="mt-3 h-10 w-full rounded-md border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
                Send to original reviewers
              </button>
            </section>
          )}

          {(protocol.status === 'under_review' || protocol.status === 'resubmitted' || protocol.status === 'for_classification') && (
            <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
              <h2 className="text-base font-bold text-gray-900">Delay notice to the PI</h2>
              <p className="mt-1 text-sm text-gray-500">Tells the PI the protocol is still under review and may take longer than expected. Reviewers are never mentioned.</p>
              <button type="button" disabled={busy} onClick={() => { setDelayDate(''); setDelayReason(''); setDialogError(null); setDelayOpen(true) }} className="mt-3 h-10 w-full rounded-md border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
                Send delay notice
              </button>
            </section>
          )}

          {!embedded && <ProtocolFilesCard documents={documents} onError={setErrorMessage} title="Files" subtitle={isResubmission ? 'Revised versions are marked' : 'View only'} highlightAfter={isResubmission ? latestDecision?.decided_at : null} />}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={choice === 'refer' ? `Refer to ${reviewTypeLabels[isResubmission ? referType : 'full_board']}?` : `Issue "${choice ? decisionLabel(choice) : ''}"?`}
        description={choice === 'refer' ? 'The PI, the research team and the Secretariat are told the new review type. The reviews so far stay in the record.' : 'The Principal Investigator, the research team and the Secretariat are notified. This cannot be undone here.'}
        confirmLabel={choice === 'refer' ? 'Refer' : 'Issue decision'}
        busy={busy}
        onConfirm={confirm}
      />

      <ConfirmDialog
        open={Boolean(returning)}
        onOpenChange={(open) => { if (!open) setReturning(null) }}
        title="Return this review?"
        description={`${returning?.assignee?.full_name ?? 'The reviewer'} is told your reason and can revise the review or keep it with an explanation. The submitted version is kept.`}
        confirmLabel="Return review"
        busy={busy}
        onConfirm={() => {
          if (!returning) return
          if (!returnReason.trim()) return setDialogError('Enter the reason for returning the review.')
          const problem = reviewDeadlineProblem(returnDue)
          if (problem) return setDialogError(problem)
          void run(() => returnReview(returning.id, returnReason.trim(), returnDue), `The review was returned to ${returning.assignee?.full_name ?? 'the reviewer'}.`)
        }}
      >
        <label htmlFor="return-reason" className="mb-1.5 block text-sm text-gray-800">Reason <RequiredMark /></label>
        <textarea id="return-reason" rows={3} value={returnReason} onChange={(event) => setReturnReason(event.target.value)} className={inputClass} />
        <label htmlFor="return-due" className="mt-3 mb-1.5 block text-sm text-gray-800">Answer by <RequiredMark /></label>
        <input id="return-due" type="date" value={returnDue} max={latestReviewDeadline()} onChange={(event) => setReturnDue(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        <p className="mt-1.5 text-xs text-gray-500">A working day, at most 10 working days from today.</p>
        {dialogError && <p role="alert" className="mt-2 text-sm text-danger">{dialogError}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        title="Send to the original reviewers?"
        description="The reviewers who accepted the last round are assigned again for the compliance review. They answer within 2 days."
        confirmLabel="Send"
        busy={busy}
        onConfirm={() => {
          const problem = reviewDeadlineProblem(sendDue)
          if (problem) return setDialogError(problem)
          void run(() => sendToOriginalReviewers(protocolId, sendDue), 'Sent to the original reviewers for the compliance review. They were notified.')
        }}
      >
        <label htmlFor="send-due" className="mb-1.5 block text-sm text-gray-800">Review deadline</label>
        <input id="send-due" type="date" value={sendDue} max={latestReviewDeadline()} onChange={(event) => setSendDue(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        <p className="mt-1.5 text-xs text-gray-500">A working day, at most 10 working days from today.</p>
        {dialogError && <p role="alert" className="mt-2 text-sm text-danger">{dialogError}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={delayOpen}
        onOpenChange={setDelayOpen}
        title="Send a delay notice?"
        description='The PI reads: "Your protocol is still under review and may take longer than expected." A new target date is added if you set one.'
        confirmLabel="Send notice"
        busy={busy}
        onConfirm={() => {
          if (delayDate && !delayReason.trim()) return setDialogError('Enter the reason for the new target date. Only IRB staff see it.')
          void run(() => sendDelayNotice(protocolId, delayDate || undefined, delayReason.trim() || undefined), 'The delay notice was sent to the Principal Investigator.')
        }}
      >
        <label htmlFor="delay-date" className="mb-1.5 block text-sm text-gray-800">New target date (optional)</label>
        <input id="delay-date" type="date" value={delayDate} min={todayInManila()} onChange={(event) => setDelayDate(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        {delayDate && (
          <>
            <label htmlFor="delay-reason" className="mt-3 mb-1.5 block text-sm text-gray-800">Reason, for IRB staff only <RequiredMark /></label>
            <textarea id="delay-reason" rows={2} value={delayReason} onChange={(event) => setDelayReason(event.target.value)} className={inputClass} />
          </>
        )}
        {dialogError && <p role="alert" className="mt-2 text-sm text-danger">{dialogError}</p>}
      </ConfirmDialog>
    </section>
  )
}

export default IssueDecision
