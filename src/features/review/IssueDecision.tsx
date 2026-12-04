import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDate, formatDateTime, type DocumentWithVersions, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import ProtocolFilesCard from './ProtocolFilesCard'
import {
  addDays,
  consentFormCode,
  consentFormItems,
  consultantFormCode,
  defaultDueDate,
  disciplineOf,
  issueDecision,
  letterLabels,
  memberTypeLabels,
  protocolFormCode,
  protocolFormSections,
  recommendationLabels,
  recommendationOrder,
  recommendationTones,
  reviewTypeLabels,
  reviewTypeTones,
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
  assignee: { full_name: string; member_types: MemberType[] } | null
  reviews: Review[]
}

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

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      {children}
    </section>
  )
}

function ReviewCard({ assignment }: { assignment: AssignmentRow }) {
  const [open, setOpen] = useState(false)
  const protocolForm = assignment.reviews.find((review) => review.form_code === protocolFormCode)
  const consentForm = assignment.reviews.find((review) => review.form_code === consentFormCode)
  const discipline = protocolForm?.reviewer_classification ?? disciplineOf(assignment.assignee?.member_types)
  const name = assignment.assignee?.full_name ?? 'Reviewer'
  const flagged = Object.entries((protocolForm?.answers as ProtocolFormAnswers | undefined) ?? {}).filter(([, entry]) => entry.rating === 'revise' || entry.comment)
  const consentFlags = Object.entries((consentForm?.answers as ConsentFormAnswers | undefined) ?? {}).filter(([, entry]) => entry.answer === 'no' || entry.comment)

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
        {protocolForm?.recommended_action && (
          <span className={`rounded-full border px-2 py-px text-[11px] font-semibold ${recommendationTones[protocolForm.recommended_action]}`}>{recommendationLabels[protocolForm.recommended_action]}</span>
        )}
      </div>
      <p className="mt-3 whitespace-pre-line text-sm text-gray-700">{protocolForm?.comments}</p>
      <p className="mt-2 text-xs text-gray-500">Submitted {formatDateTime(protocolForm?.submitted_at ?? null)}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        {open ? 'Hide form answers' : `View form answers (${flagged.length + consentFlags.length} flagged)`}
        <Icon noobserver icon={open ? 'mdi:chevron-up' : 'mdi:chevron-down'} />
      </button>
      {open && (
        <div className="mt-3 space-y-3 rounded-lg bg-gray-50 p-3 text-sm">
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
    </li>
  )
}

function IssueDecision({ protocolId }: { protocolId: string }) {
  const [protocol, setProtocol] = useState<ProtocolRow | null>(null)
  const [assignments, setAssignments] = useState<AssignmentRow[]>([])
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [items, setItems] = useState<ModificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [decision, setDecision] = useState<Recommendation | null>(null)
  const [summary, setSummary] = useState('')
  const [start, setStart] = useState(todayInManila)
  const [end, setEnd] = useState(() => addDays(todayInManila(), 364))
  const [requests, setRequests] = useState<Array<{ section: string; details: string }>>([{ section: '', details: '' }])
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sendOpen, setSendOpen] = useState(false)
  const [sendDue, setSendDue] = useState(defaultDueDate)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, assignmentResult, documentsResult, decisionsResult, itemsResult] = await Promise.all([
        client
          .from('protocols')
          .select('id, protocol_code, study_title, status, review_type, resubmitted_at, resubmission_logged_at, proponent:users!protocols_pi_user_id_fkey(full_name, external_institution)')
          .eq('id', protocolId)
          .single(),
        client
          .from('reviewer_assignments')
          .select('*, assignee:users!reviewer_assignments_assignee_user_id_fkey(full_name, member_types), reviews(*)')
          .eq('protocol_id', protocolId)
          .order('assigned_at'),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
        client.from('decisions').select('*').eq('protocol_id', protocolId).order('decided_at', { ascending: false }),
        client.from('modification_requests').select('*').eq('protocol_id', protocolId).order('item_number'),
      ])
      if (protocolResult.error) throw new Error(protocolResult.error.message)
      if (assignmentResult.error) throw new Error(assignmentResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      if (decisionsResult.error) throw new Error(decisionsResult.error.message)
      if (itemsResult.error) throw new Error(itemsResult.error.message)
      setProtocol(protocolResult.data as unknown as ProtocolRow)
      setAssignments(assignmentResult.data as unknown as AssignmentRow[])
      setDocuments(documentsResult.data)
      setDecisions(decisionsResult.data)
      setItems(itemsResult.data)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the protocol.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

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
  const consultants = assignments.filter((assignment) => assignment.assignment_role === 'independent_consultant' && assignment.reviews.some((review) => review.form_code === consultantFormCode && review.submitted_at))
  const isResubmission = protocol.status === 'resubmitted' && Boolean(protocol.resubmission_logged_at)
  const waitingForDecision = protocol.review_type === 'expedited' && (isResubmission || (protocol.status === 'under_review' && primary.length > 0 && submittedReviews.length === primary.length))
  const latestDecision = decisions[0] ?? null
  const latestItems = latestDecision ? items.filter((item) => item.decision_id === latestDecision.id) : []
  const needsItems = decision === 'minor_modification' || decision === 'major_modification'

  const requestIssue = () => {
    setFormError(null)
    if (!decision) return setFormError('Choose the decision.')
    if (!summary.trim()) return setFormError('Write the consolidated summary.')
    if (decision === 'approval' && (!start || !end || end <= start)) return setFormError('Enter an approved period that ends after it starts.')
    if (needsItems && requests.every((request) => !request.details.trim())) return setFormError('Add at least one required modification.')
    if (needsItems && requests.some((request) => request.section.trim() && !request.details.trim())) return setFormError('Describe every required modification.')
    setConfirmOpen(true)
  }

  const issue = async () => {
    if (!decision) return
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await issueDecision(
        protocolId,
        decision,
        summary.trim(),
        needsItems ? requests.filter((request) => request.details.trim()).map((request) => ({ section: request.section.trim(), details: request.details.trim() })) : [],
        decision === 'approval' ? start : undefined,
        decision === 'approval' ? end : undefined,
      )
      setSuccessMessage(`Decision issued: ${recommendationLabels[decision]}. The Principal Investigator and the Secretariat were notified.`)
      setConfirmOpen(false)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to issue the decision.')
    } finally {
      setBusy(false)
    }
  }

  const sendBack = async () => {
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await sendToOriginalReviewers(protocolId, sendDue)
      setSuccessMessage('Sent to the original reviewers for the compliance review. They were notified.')
      setSendOpen(false)
      await load()
    } catch (error) {
      setSendOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to send the resubmission.')
    } finally {
      setBusy(false)
    }
  }

  const letterCode = decision === 'approval' ? 'FM-AAC-IRB-2036' : decision === 'disapproval' ? 'FM-AAC-IRB-2038' : decision ? 'FM-AAC-IRB-2037' : null

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={basePath} className="hover:text-brand hover:underline">Decisions</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">{protocol.protocol_code}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Issue decision</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {protocol.review_type && <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${reviewTypeTones[protocol.review_type]}`}>{reviewTypeLabels[protocol.review_type]}</span>}
          <StatusBadge status={protocol.status} />
          {isResubmission && <span className="text-xs text-gray-600">Compliance review of the resubmission</span>}
        </div>
        <p className="mt-2 text-sm text-gray-700">
          {protocol.study_title} · PI: {protocol.proponent?.full_name ?? 'Unknown'}{protocol.proponent?.external_institution ? ' (External)' : ''}
        </p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_420px]">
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
            title="Reviewer recommendations"
            subtitle={primary.length === 0 ? 'No primary reviewers in this round' : `${submittedReviews.length} of ${primary.length} primary reviewers have submitted${round > 1 ? ` (round ${round})` : ''}`}
          >
            {submittedReviews.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">{isResubmission ? 'You can decide the compliance review yourself, or send it to the original reviewers.' : 'No reviews yet.'}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {submittedReviews.map((assignment) => <ReviewCard key={assignment.id} assignment={assignment} />)}
              </ul>
            )}
            {primary.filter((assignment) => !submittedReviews.includes(assignment)).map((assignment) => (
              <p key={assignment.id} className="mt-3 text-sm text-amber-800">Waiting for {assignment.assignee?.full_name ?? 'a reviewer'} (due {formatDate(assignment.due_date)})</p>
            ))}
          </Card>

          {consultants.length > 0 && (
            <Card title="Independent Consultant opinion" subtitle="Advisory input, no vote">
              <ul className="mt-4 space-y-3">
                {consultants.map((assignment) => {
                  const opinion = assignment.reviews.find((review) => review.form_code === consultantFormCode)
                  return (
                    <li key={assignment.id} className="rounded-lg border border-gray-200 p-4 text-sm">
                      <p className="font-semibold text-gray-900">{assignment.assignee?.full_name}</p>
                      <p className="mt-1 text-xs text-gray-500">Question: {assignment.consultant_question}</p>
                      <p className="mt-2 whitespace-pre-line text-gray-700">{opinion?.comments}</p>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}

          {waitingForDecision && (
            <Card title="Consolidated summary">
              <textarea rows={5} value={summary} onChange={(event) => setSummary(event.target.value)} className="mt-4 w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
              <p className="mt-1.5 text-xs text-gray-500">Write the Board's consolidated findings. The system does not write or suggest the decision.</p>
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
          {waitingForDecision ? (
            <>
              <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
                <h2 className="text-lg font-bold leading-6 text-gray-900">Decision</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {recommendationOrder.map((value) => (
                    <label key={value} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 ${decision === value ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                      <input type="radio" name="decision" checked={decision === value} onChange={() => setDecision(value)} className="h-4.5 w-4.5 shrink-0 accent-brand" />
                      <span className="text-sm text-gray-900">{recommendationLabels[value]}</span>
                    </label>
                  ))}
                </div>

                {decision === 'approval' && (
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
                          value={request.section}
                          onChange={(event) => setRequests((current) => current.map((entry, position) => (position === index ? { ...entry, section: event.target.value } : entry)))}
                          placeholder="Document and section, e.g. Study protocol, Section 3.4"
                          className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                        />
                        <textarea
                          rows={2}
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

                {letterCode && (
                  <div className="mt-4 rounded-lg border border-gray-200 p-3">
                    <p className="text-sm text-gray-900">{letterLabels[letterCode]}</p>
                    <p className="mt-1 text-xs text-gray-500">The Secretariat is notified to prepare and send this letter. The letter template comes in Sprint 3.</p>
                  </div>
                )}

                {formError && <p role="alert" className="mt-3 text-sm text-danger">{formError}</p>}
                <button type="button" disabled={busy} onClick={requestIssue} className="mt-4 h-11 w-full rounded-md bg-brand text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">
                  {busy ? 'Issuing…' : 'Issue decision'}
                </button>
                <p className="mt-2 text-center text-xs text-gray-500">Issuing the decision notifies the PI and records an audit log entry.</p>
              </section>

              {isResubmission && (
                <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
                  <h2 className="text-base font-bold text-gray-900">Or send to the original reviewers</h2>
                  <p className="mt-1 text-sm text-gray-500">SOP 2: minor modifications can be decided by the Chairperson or reviewed again by the original reviewers.</p>
                  <button type="button" disabled={busy} onClick={() => setSendOpen(true)} className="mt-3 h-10 w-full rounded-md border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
                    Send to original reviewers
                  </button>
                </section>
              )}
            </>
          ) : (
            <Notice tone="info">
              {protocol.review_type === 'full_board'
                ? 'Full Board decisions are recorded after the Board meeting.'
                : protocol.status === 'under_review'
                  ? 'The decision opens when every primary reviewer has submitted.'
                  : protocol.status === 'resubmitted'
                    ? 'The Secretariat checks the resubmission first.'
                    : 'This protocol is not waiting for a decision.'}
            </Notice>
          )}
          <ProtocolFilesCard documents={documents} onError={setErrorMessage} title="Files" subtitle={isResubmission ? 'Revised versions are marked' : 'View only'} highlightAfter={isResubmission ? latestDecision?.decided_at : null} />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Issue "${decision ? recommendationLabels[decision] : ''}"?`}
        description="The Principal Investigator, the research team and the Secretariat are notified. This cannot be undone here."
        confirmLabel="Issue decision"
        busy={busy}
        onConfirm={() => void issue()}
      />

      <ConfirmDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        title="Send to the original reviewers?"
        description="The reviewers who accepted the last round are assigned again for the compliance review. They answer within 2 days."
        confirmLabel="Send"
        busy={busy}
        onConfirm={() => void sendBack()}
      >
        <label htmlFor="send-due" className="mb-1.5 block text-sm text-gray-800">Review deadline</label>
        <input id="send-due" type="date" value={sendDue} onChange={(event) => setSendDue(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
      </ConfirmDialog>
    </section>
  )
}

export default IssueDecision
