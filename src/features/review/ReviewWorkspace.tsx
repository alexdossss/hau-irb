import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import { formatDate, formatDateTime, type DocumentWithVersions, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import ProtocolFilesCard from './ProtocolFilesCard'
import {
  consentFormCode,
  consentFormItems,
  consultantFormCode,
  declareConflict,
  keepReview,
  returnOutcomeLabels,
  protocolFormCode,
  protocolFormSections,
  recommendationLabels,
  recommendationOrder,
  reviewTypeLabels,
  saveConsultantOpinion,
  saveReviewDraft,
  submitReview,
  type ConflictDeclaration,
  type ConsentAnswer,
  type ConsentFormAnswers,
  type ModificationRequest,
  type ProtocolFormAnswers,
  type ProtocolRating,
  type Recommendation,
  type Review,
  type ReviewerAssignment,
  type ReviewReturn,
  type ReviewerDiscipline,
  type ReviewType,
} from './reviewApi'

type AssigneeRole = Extract<DashboardRole, 'irb-reviewer' | 'independent-consultant'>

type AssignmentWithProtocol = ReviewerAssignment & {
  protocol: { id: string; protocol_code: string | null; study_title: string; review_type: ReviewType | null; status: ProtocolStatus } | null
}

const protocolRatings: Array<[ProtocolRating, string]> = [
  ['adequate', 'Adequate'],
  ['revise', 'Revise'],
  ['na', 'N/A'],
]

const consentAnswers: Array<[ConsentAnswer, string]> = [
  ['yes', 'Yes'],
  ['no', 'No'],
  ['na', 'N/A'],
]

function Card({ title, subtitle, aside, children }: { title: string; subtitle?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Segmented<T extends string>({ value, options, onChange, disabled, label }: { value?: T; options: Array<[T, string]>; onChange: (next: T) => void; disabled: boolean; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-md border border-gray-300 bg-white p-0.5">
      {options.map(([key, text], index) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          tabIndex={value === key || (value === undefined && index === 0) ? 0 : -1}
          onKeyDown={(event) => {
            const move = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
            if (move === 0) return
            event.preventDefault()
            const next = (index + move + options.length) % options.length
            const target = event.currentTarget.parentElement?.children[next]
            onChange(options[next][0])
            if (target instanceof HTMLElement) target.focus()
          }}
          disabled={disabled}
          onClick={() => onChange(key)}
          className={`h-8 min-w-16 rounded px-2.5 text-xs font-semibold disabled:cursor-default ${value === key ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-50'}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

const inputClass = 'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-gray-50'

function ReviewWorkspace({ roleKey, assignmentId }: { roleKey: AssigneeRole; assignmentId: string }) {
  const basePath = `${dashboardRolePaths[roleKey]}/${roleKey === 'irb-reviewer' ? 'my-reviews' : 'assigned-protocols'}`
  const [assignment, setAssignment] = useState<AssignmentWithProtocol | null>(null)
  const [declaration, setDeclaration] = useState<ConflictDeclaration | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [needsConsent, setNeedsConsent] = useState(false)
  const [previousItems, setPreviousItems] = useState<ModificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [hasConflict, setHasConflict] = useState<boolean | null>(null)
  const [conflictDetails, setConflictDetails] = useState('')
  const [affirmed, setAffirmed] = useState(false)
  const [discipline, setDiscipline] = useState<ReviewerDiscipline | null>(null)
  const [protocolAnswers, setProtocolAnswers] = useState<ProtocolFormAnswers>({})
  const [consentAnswersState, setConsentAnswersState] = useState<ConsentFormAnswers>({})
  const [comments, setComments] = useState('')
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)
  const [opinion, setOpinion] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [returns, setReturns] = useState<ReviewReturn[]>([])
  const [keepOpen, setKeepOpen] = useState(false)
  const [keepText, setKeepText] = useState('')
  const [keepError, setKeepError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const { data, error } = await client
        .from('reviewer_assignments')
        .select('*, protocol:protocols(id, protocol_code, study_title, review_type, status)')
        .eq('id', assignmentId)
        .maybeSingle()
      if (error) throw new Error(error.message)
      if (!data) throw new Error('This assignment was not found.')
      const loaded = data as unknown as AssignmentWithProtocol
      const [declarationResult, reviewsResult, documentsResult, screeningResult, itemsResult, returnsResult] = await Promise.all([
        client.from('coi_declarations').select('*').eq('assignment_id', assignmentId).maybeSingle(),
        client.from('reviews').select('*').eq('assignment_id', assignmentId),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', loaded.protocol_id).order('created_at'),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', loaded.protocol_id).eq('condition', 'human_participants'),
        loaded.review_round > 1
          ? client.from('modification_requests').select('*').eq('protocol_id', loaded.protocol_id).order('requested_at', { ascending: false }).order('item_number')
          : Promise.resolve({ data: [], error: null }),
        client.from('review_returns').select('*').eq('assignment_id', assignmentId).order('return_number'),
      ])
      if (declarationResult.error) throw new Error(declarationResult.error.message)
      if (reviewsResult.error) throw new Error(reviewsResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      if (screeningResult.error) throw new Error(screeningResult.error.message)
      if (itemsResult.error) throw new Error(itemsResult.error.message)
      if (returnsResult.error) throw new Error(returnsResult.error.message)
      const found = reviewsResult.data
      const protocolForm = found.find((review) => review.form_code === protocolFormCode)
      const consentForm = found.find((review) => review.form_code === consentFormCode)
      const opinionForm = found.find((review) => review.form_code === consultantFormCode)
      const items = itemsResult.data as ModificationRequest[]
      const latestDecision = items[0]?.decision_id
      setAssignment(loaded)
      setDeclaration(declarationResult.data)
      setReviews(found)
      setReturns(returnsResult.data)
      setDocuments(documentsResult.data)
      setNeedsConsent(screeningResult.data.some((answer) => answer.answer))
      setPreviousItems(items.filter((item) => item.decision_id === latestDecision))
      setDiscipline(protocolForm?.reviewer_classification ?? null)
      setProtocolAnswers((protocolForm?.answers as ProtocolFormAnswers | undefined) ?? {})
      setConsentAnswersState((consentForm?.answers as ConsentFormAnswers | undefined) ?? {})
      setComments(protocolForm?.comments ?? '')
      setRecommendation(protocolForm?.recommended_action ?? null)
      setOpinion(opinionForm?.comments ?? '')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the assignment.')
    } finally {
      setLoading(false)
    }
  }, [assignmentId])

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
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save.')
    } finally {
      setBusy(false)
    }
  }

  const submitDeclaration = () => {
    if (hasConflict === null) {
      setErrorMessage('Answer whether you have a conflict of interest.')
      return
    }
    if (hasConflict && !conflictDetails.trim()) {
      setErrorMessage('Describe the conflict of interest.')
      return
    }
    if (!affirmed) {
      setErrorMessage('Confirm that the information is true and complete.')
      return
    }
    void run(
      () => declareConflict(assignmentId, hasConflict, conflictDetails.trim()),
      hasConflict ? 'Your conflict of interest was recorded. You were recused and the Chairperson will assign a replacement.' : `Declaration submitted. The protocol files and the ${assignment?.assignment_role === 'independent_consultant' ? 'consultation' : 'review form'} are now open.`,
    )
  }

  const saveForms = async () => {
    const consultant = assignment?.assignment_role === 'independent_consultant'
    await saveReviewDraft(assignmentId, protocolFormCode, protocolAnswers, consultant ? null : discipline, consultant ? undefined : comments, consultant ? null : recommendation)
    if (needsConsent) await saveReviewDraft(assignmentId, consentFormCode, consentAnswersState, consultant ? null : discipline, undefined, consultant ? null : recommendation)
    if (consultant) await saveConsultantOpinion(assignmentId, opinion, false)
  }

  const setRating = (key: string, rating: ProtocolRating) =>
    setProtocolAnswers((current) => ({ ...current, [key]: { ...current[key], rating } }))
  const setProtocolComment = (key: string, comment: string) =>
    setProtocolAnswers((current) => ({ ...current, [key]: { ...current[key], comment } }))
  const setConsent = (key: string, changes: Partial<ConsentFormAnswers[string]>) =>
    setConsentAnswersState((current) => ({ ...current, [key]: { ...current[key], ...changes } }))

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading assignment…" /></section>
  }

  if (!assignment) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <Notice tone="error">{errorMessage ?? 'This assignment was not found.'}</Notice>
        <Link to={basePath} className="text-sm font-semibold text-brand hover:underline">Back</Link>
      </section>
    )
  }

  const protocol = assignment.protocol
  const isConsultant = assignment.assignment_role === 'independent_consultant'
  const submitted = reviews.find((review) => review.submitted_at)?.submitted_at ?? null
  const locked = Boolean(submitted) || protocol?.status !== 'under_review'
  const reviewTypeLabel = protocol?.review_type ? reviewTypeLabels[protocol.review_type] : ''
  const openReturn = returns.find((item) => !item.outcome) ?? null

  const header = (title: string, note?: ReactNode) => (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={basePath} className="hover:text-brand hover:underline">{roleKey === 'irb-reviewer' ? 'My reviews' : 'Assigned protocols'}</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">{protocol?.protocol_code ?? '—'}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{title}</h1>
        {note}
        <p className="mt-2 text-sm text-gray-600">
          {protocol?.study_title ?? 'Protocol'} · {reviewTypeLabel} · due {formatDate(assignment.due_date)}
          {assignment.review_round > 1 ? ` · compliance review (round ${assignment.review_round})` : ''}
        </p>
      </div>
    </header>
  )

  const messages = (
    <>
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}
    </>
  )

  if (assignment.accepted !== false && !submitted && protocol?.status !== 'under_review' && (assignment.accepted === null || !declaration)) {
    return (
      <section className="mx-auto max-w-360 space-y-6 pb-10">
        {header('Assignment')}
        <Notice tone="info" title="Review closed">This protocol is no longer under review, so there is nothing left to answer here.</Notice>
        <Link to={basePath} className="text-sm font-semibold text-brand hover:underline">Back to the list</Link>
      </section>
    )
  }

  if (assignment.accepted === null) {
    return (
      <section className="mx-auto max-w-360 space-y-6 pb-10">
        {header('Assignment')}
        <Notice tone="info">Accept the assignment on the list first. The conflict of interest declaration opens after you accept.</Notice>
        <Link to={basePath} className="text-sm font-semibold text-brand hover:underline">Back to the list</Link>
      </section>
    )
  }

  if (assignment.accepted === false) {
    return (
      <section className="mx-auto max-w-360 space-y-6 pb-10">
        {header('Assignment')}
        {messages}
        <Notice tone="warning" title={assignment.withdrawn_at ? 'The Chairperson withdrew this assignment' : declaration?.has_conflict ? 'You were recused because of a conflict of interest' : 'You declined this assignment'}>
          {assignment.decline_reason}
        </Notice>
      </section>
    )
  }

  if (!declaration) {
    return (
      <section className="mx-auto max-w-360 space-y-6 pb-10">
        {header('Declare conflict of interest', <p className="mt-1 text-sm text-gray-600">Required before the {isConsultant ? 'consultation' : 'review form'} opens.</p>)}
        {messages}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Card title="Declaration">
            <fieldset className="mt-4">
              <legend className="text-sm text-gray-800">Do you have a conflict of interest with this protocol? <RequiredMark /></legend>
              <div className="mt-2 space-y-3">
                {[
                  { value: false, label: 'No, I have no conflict of interest', hint: '' },
                  { value: true, label: 'Yes, I have a conflict of interest', hint: 'Describe it below. The Chairperson is informed and you are recused.' },
                ].map((option) => (
                  <label
                    key={option.label}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${hasConflict === option.value ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
                  >
                    <input type="radio" name="conflict" checked={hasConflict === option.value} onChange={() => setHasConflict(option.value)} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand" />
                    <span>
                      <span className="block text-sm text-gray-900">{option.label}</span>
                      {option.hint && <span className="mt-1 block text-xs text-gray-500">{option.hint}</span>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-5 text-sm font-bold text-gray-900">Examples of a conflict of interest</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
              <li>You are a member of the research team, or are related to one of its members.</li>
              <li>You have a financial interest in the study or its sponsor.</li>
              <li>You supervise, teach or advise the Principal Investigator on this study.</li>
            </ul>
            <label htmlFor="conflict-details" className="mt-5 mb-1.5 block text-sm text-gray-800">Details</label>
            <textarea
              id="conflict-details"
              rows={3}
              value={conflictDetails}
              onChange={(event) => setConflictDetails(event.target.value)}
              placeholder="Required if you answered Yes"
              className={inputClass}
            />
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-gray-800">
              <input type="checkbox" checked={affirmed} onChange={(event) => setAffirmed(event.target.checked)} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand" />
              I declare that the information above is true and complete.
            </label>
            <button type="button" disabled={busy} onClick={submitDeclaration} className="mt-5 h-10 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">
              {busy ? 'Submitting…' : 'Submit declaration'}
            </button>
          </Card>
          <aside className="space-y-4">
            <Card title="Assigned protocol">
              <dl className="mt-4 space-y-3 text-sm">
                <div><dt className="text-xs text-gray-500">Study title</dt><dd className="mt-1 text-gray-900">{protocol?.study_title}</dd></div>
                <div><dt className="text-xs text-gray-500">Protocol code</dt><dd className="mt-1 text-gray-900">{protocol?.protocol_code}</dd></div>
                <div><dt className="text-xs text-gray-500">Review type</dt><dd className="mt-1 text-gray-900">{reviewTypeLabel}</dd></div>
                <div><dt className="text-xs text-gray-500">Your assignment</dt><dd className="mt-1 text-gray-900">{isConsultant ? 'Independent Consultant' : 'Primary reviewer'}</dd></div>
                <div><dt className="text-xs text-gray-500">Deadline</dt><dd className="mt-1 text-gray-900">{formatDate(assignment.due_date)}</dd></div>
              </dl>
            </Card>
            <p className="flex items-start gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
              <Icon noobserver icon="mdi:lock-outline" className="mt-0.5 shrink-0 text-base" />
              The protocol files open after you submit the declaration.
            </p>
          </aside>
        </div>
      </section>
    )
  }

  const declaredNote = (
    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-success">
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      No conflict declared, {formatDate(declaration.declared_at)}
    </p>
  )

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      {header(isConsultant ? 'Consultation' : 'Review form', declaredNote)}
      {messages}
      {submitted && <Notice tone="success" title={`Submitted ${formatDateTime(submitted)}`}>{isConsultant ? 'Your assessment and opinion are locked.' : 'Your review is locked. The Chairperson consolidates the recommendations.'}</Notice>}
      {openReturn && (
        <Notice tone="warning" title={`The Chairperson returned your review on ${formatDateTime(openReturn.returned_at)}`}>
          <p>{openReturn.reason}</p>
          <p className="mt-1">Revise the forms below and submit again, or keep your review with an explanation. Answer by {formatDate(assignment.due_date)}.</p>
          {!locked && (
            <button type="button" disabled={busy} onClick={() => { setKeepText(''); setKeepError(null); setKeepOpen(true) }} className="mt-3 h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
              Keep my review
            </button>
          )}
        </Notice>
      )}
      {returns.filter((item) => item.outcome).length > 0 && (
        <ol className="space-y-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
          {returns.filter((item) => item.outcome).map((item) => (
            <li key={item.id}>Returned {formatDate(item.returned_at)}: {item.reason} · {item.outcome ? returnOutcomeLabels[item.outcome] : ''}{item.explanation ? ` ("${item.explanation}")` : ''}</li>
          ))}
        </ol>
      )}
      {isConsultant && (
        <Notice tone="info" title="Your role">
          Independent Consultants complete the Protocol Assessment Form and, when there are human participants, the Informed Consent Assessment Form, then give an expert opinion. Consultants do not vote and do not count toward quorum.
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {previousItems.length > 0 && (
            <Card title="Required modifications and the PI's responses" subtitle="Check whether each required modification was addressed">
              <ol className="mt-4 space-y-3">
                {previousItems.map((item) => (
                  <li key={item.id} className="rounded-lg border border-gray-200 p-3 text-sm">
                    <p className="font-semibold text-gray-900">Item {item.item_number}{item.document_section ? ` · ${item.document_section}` : ''}</p>
                    <p className="mt-1 text-gray-700">{item.request_details}</p>
                    <p className="mt-2 text-xs text-gray-500">PI's response</p>
                    <p className="whitespace-pre-line text-gray-900">{item.pi_response ?? 'No response'}</p>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {isConsultant && (
            <Card title="Question from the Chairperson">
              <p className="mt-3 whitespace-pre-line text-sm text-gray-900">{assignment.consultant_question ?? 'No question was recorded.'}</p>
            </Card>
          )}

          {!isConsultant && (
          <Card title="Protocol Assessment Form (FM-AAC-IRB-2028)" subtitle="Reviewer part">
            <fieldset className="mt-4">
              <legend className="text-sm text-gray-800">I am reviewing as <RequiredMark /></legend>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {([['scientist', 'Scientist'], ['non_scientist', 'Non-scientist']] as const).map(([value, text]) => (
                  <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${discipline === value ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white'}`}>
                    <input type="radio" name="discipline" disabled={locked} checked={discipline === value} onChange={() => setDiscipline(value)} className="h-4.5 w-4.5 accent-brand" />
                    <span className="text-sm text-gray-900">{text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Card>
          )}

          {protocolFormSections.map((section) => (
            <Card key={section.title} title={section.title}>
              <ul className="mt-3 divide-y divide-gray-100">
                {section.items.map((item) => {
                  const entry = protocolAnswers[item.key] ?? {}
                  return (
                    <li key={item.key} className="py-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm text-gray-900">{item.label}</span>
                        <Segmented value={entry.rating} options={protocolRatings} disabled={locked} onChange={(rating) => setRating(item.key, rating)} label={item.label} />
                      </div>
                      {(entry.rating === 'revise' || entry.comment) && (
                        <input
                          type="text"
                          aria-label={`Comment on ${item.label}`}
                          value={entry.comment ?? ''}
                          disabled={locked}
                          onChange={(event) => setProtocolComment(item.key, event.target.value)}
                          placeholder={entry.rating === 'revise' ? 'Comment (required for Revise)' : 'Comment'}
                          className={`mt-2 ${inputClass}`}
                        />
                      )}
                    </li>
                  )
                })}
              </ul>
            </Card>
          ))}

          {needsConsent && (
            <Card title="Informed Consent Assessment Form (FM-AAC-IRB-2029)" subtitle="Indicate whether the ICF has each element, where it is found, and your comments">
              <ul className="mt-3 divide-y divide-gray-100">
                {consentFormItems.map((item) => {
                  const entry = consentAnswersState[item.key] ?? {}
                  return (
                    <li key={item.key} className="py-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm text-gray-900">{item.label}</span>
                        <Segmented value={entry.answer} options={consentAnswers} disabled={locked} onChange={(answer) => setConsent(item.key, { answer })} label={item.label} />
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[180px_1fr]">
                        <input type="text" aria-label={`Page and paragraph of ${item.label}`} value={entry.location ?? ''} disabled={locked} onChange={(event) => setConsent(item.key, { location: event.target.value })} placeholder="Page and paragraph" className={inputClass} />
                        <input
                          type="text"
                          aria-label={`Comment on ${item.label}`}
                          value={entry.comment ?? ''}
                          disabled={locked}
                          onChange={(event) => setConsent(item.key, { comment: event.target.value })}
                          placeholder={entry.answer === 'no' ? 'Comment (required for No)' : 'Comment'}
                          className={inputClass}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}

          {isConsultant ? (
            <Card title="Your expert opinion">
              <textarea aria-label="Your expert opinion" rows={6} value={opinion} disabled={locked} onChange={(event) => setOpinion(event.target.value)} className={`mt-4 ${inputClass}`} />
              {!locked && (
                <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button type="button" disabled={busy} onClick={() => void run(saveForms, 'Draft saved.')} className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
                    Save draft
                  </button>
                  <button type="button" disabled={busy} onClick={() => setConfirmOpen(true)} className="h-10 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">
                    Submit assessment and opinion
                  </button>
                </div>
              )}
            </Card>
          ) : (
          <Card title="Recommendation">
            <label htmlFor="overall-comments" className="mt-4 mb-1.5 block text-sm text-gray-800">Overall comments <RequiredMark /></label>
            <textarea id="overall-comments" rows={4} value={comments} disabled={locked} onChange={(event) => setComments(event.target.value)} className={inputClass} />
            <fieldset className="mt-4">
              <legend className="text-sm text-gray-800">Recommended action <RequiredMark /></legend>
              <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
                {recommendationOrder.map((value) => (
                  <label key={value} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 ${recommendation === value ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white'}`}>
                    <input type="radio" name="recommendation" disabled={locked} checked={recommendation === value} onChange={() => setRecommendation(value)} className="h-4.5 w-4.5 shrink-0 accent-brand" />
                    <span className="text-sm text-gray-900">{recommendationLabels[value]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {!locked && (
              <div className="mt-5 flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" disabled={busy} onClick={() => void run(saveForms, 'Draft saved.')} className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
                  Save draft
                </button>
                <button type="button" disabled={busy} onClick={() => setConfirmOpen(true)} className="h-10 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">
                  Submit recommendation
                </button>
              </div>
            )}
          </Card>
          )}
        </div>

        <aside className="space-y-4">
          <ProtocolFilesCard documents={documents} onError={setErrorMessage} />
          <p className="flex items-start gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
            <Icon noobserver icon="mdi:lock-outline" className="mt-0.5 shrink-0 text-base" />
            Your comments are not visible to the other reviewers. The Chairperson consolidates the recommendations.
          </p>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={isConsultant ? 'Submit your assessment and opinion?' : 'Submit your recommendation?'}
        description="Your forms are saved and locked. The Chairperson is notified."
        confirmLabel={isConsultant ? 'Submit' : 'Submit recommendation'}
        busy={busy}
        onConfirm={() =>
          void run(async () => {
            await saveForms()
            if (isConsultant) await saveConsultantOpinion(assignmentId, opinion, true)
            else await submitReview(assignmentId)
          }, isConsultant ? 'Assessment and opinion submitted. The Chairperson was notified.' : 'Review submitted. The Chairperson was notified.')
        }
      />

      <ConfirmDialog
        open={keepOpen}
        onOpenChange={setKeepOpen}
        title="Keep your review?"
        description="Your submitted review is restored as it was, with your explanation. Any unsaved changes are discarded."
        confirmLabel="Keep review"
        busy={busy}
        onConfirm={() => {
          if (!keepText.trim()) return setKeepError('Explain why you are keeping your review.')
          setKeepOpen(false)
          void run(() => keepReview(assignmentId, keepText.trim()), 'Your review was kept with your explanation. The Chairperson was notified.')
        }}
      >
        <label htmlFor="keep-explanation" className="mb-1.5 block text-sm text-gray-800">Explanation <RequiredMark /></label>
        <textarea id="keep-explanation" rows={3} value={keepText} onChange={(event) => setKeepText(event.target.value)} className={inputClass} />
        {keepError && <p role="alert" className="mt-1.5 text-sm text-danger">{keepError}</p>}
      </ConfirmDialog>
    </section>
  )
}

export default ReviewWorkspace
