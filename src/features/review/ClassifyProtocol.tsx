import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import StatusBadge from '@/features/protocols/StatusBadge'
import { openProtocolFile } from '@/features/protocols/protocolFiles'
import {
  documentLabels,
  formatDate,
  formatDateTime,
  latestVersion,
  screeningQuestions,
  statusLabels,
  type DocumentWithVersions,
  type Protocol,
  type StatusHistoryEntry,
  protocolLoadMessage,
} from '@/features/protocols/protocolText'
import { dashboardRoleLabels, dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import {
  getAssessors,
  outcomeLabels,
  outcomeOptions,
  recordClassification,
  referExemptionAssessment,
  reopenClassification,
  saveClassificationDraft,
  type Assessor,
  type Classification,
  type ClassificationOutcome,
} from './reviewApi'

type ClassifierRole = Extract<DashboardRole, 'irb-chairperson' | 'irb-secretariat' | 'irb-reviewer'>

type ProtocolWithPeople = Protocol & {
  proponent: { full_name: string } | null
  designee: { full_name: string } | null
}

type ClassificationWithPeople = Classification & {
  recorder: { full_name: string } | null
  assessor: { full_name: string } | null
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
      <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      {children}
    </section>
  )
}

const fieldClass = (invalid: boolean) =>
  `w-full rounded-md border bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-brand/15 disabled:bg-gray-50 ${invalid ? 'border-danger' : 'border-gray-300 focus:border-brand'}`

function assessorLabel(assessor: Assessor) {
  const discipline = assessor.member_types.includes('scientist') ? 'scientist member' : assessor.member_types.includes('non_scientist') ? 'non-scientist member' : null
  return [assessor.full_name, assessor.is_chairperson ? 'IRB Chairperson' : discipline ?? 'IRB Board Member'].join(' · ')
}

function ClassifyProtocol({ roleKey, protocolId }: { roleKey: ClassifierRole; protocolId: string }) {
  const { user, profile } = useAuth()
  const [protocol, setProtocol] = useState<ProtocolWithPeople | null>(null)
  const [answers, setAnswers] = useState<Record<string, boolean>>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [records, setRecords] = useState<ClassificationWithPeople[]>([])
  const [assessors, setAssessors] = useState<Assessor[]>([])
  const [outcome, setOutcome] = useState<ClassificationOutcome | null>(null)
  const [basis, setBasis] = useState('')
  const [note, setNote] = useState('')
  const [memberId, setMemberId] = useState('')
  const [recordFor, setRecordFor] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const [reopenError, setReopenError] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const listPath = `${dashboardRolePaths[roleKey]}/classification`

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [protocolResult, answersResult, documentsResult, historyResult, recordsResult] = await Promise.all([
        client
          .from('protocols')
          .select('*, proponent:users!protocols_pi_user_id_fkey(full_name), designee:users!protocols_exempt_designee_id_fkey(full_name)')
          .eq('id', protocolId)
          .single(),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
        client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at'),
        client
          .from('protocol_classifications')
          .select('*, recorder:users!protocol_classifications_classified_by_fkey(full_name), assessor:users!protocol_classifications_assessed_by_fkey(full_name)')
          .eq('protocol_id', protocolId)
          .order('classified_at', { ascending: false }),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (answersResult.error) throw new Error(answersResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      if (historyResult.error) throw new Error(historyResult.error.message)
      if (recordsResult.error) throw new Error(recordsResult.error.message)
      const loaded = protocolResult.data as unknown as ProtocolWithPeople
      const loadedRecords = recordsResult.data as unknown as ClassificationWithPeople[]
      const waiting = loaded.status === 'for_classification' && loaded.review_type === null
      const people = waiting ? await getAssessors(protocolId) : []
      const draft = loadedRecords.find((record) => record.is_draft)
      setProtocol(loaded)
      setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
      setDocuments(documentsResult.data)
      setHistory(historyResult.data)
      setRecords(loadedRecords)
      setAssessors(people)
      if (draft) {
        setOutcome(draft.outcome)
        setBasis(draft.basis ?? '')
        setNote(draft.clarification_note ?? '')
      }
      const chairs = people.filter((person) => person.is_chairperson)
      setMemberId(loaded.exempt_designee_id ?? (roleKey === 'irb-chairperson' ? user?.id ?? '' : chairs[0]?.user_id ?? ''))
      setRecordFor(chairs.length === 1 ? chairs[0].user_id : '')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the protocol.')
    } finally {
      setLoading(false)
    }
  }, [protocolId, roleKey, user])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const chairs = useMemo(() => assessors.filter((person) => person.is_chairperson), [assessors])
  const member = assessors.find((person) => person.user_id === memberId) ?? null
  const finalRecord = records.find((record) => !record.is_draft && !record.reopened_at) ?? null
  const reopenedRecords = records.filter((record) => record.reopened_at)
  const waiting = protocol?.status === 'for_classification' && protocol.review_type === null
  const referred = Boolean(protocol?.exempt_designee_id)
  const isDesignee = roleKey === 'irb-reviewer'
  const selfDetermination =
    isDesignee ||
    referred ||
    (roleKey === 'irb-chairperson' && memberId === user?.id) ||
    (roleKey === 'irb-secretariat' && Boolean(member?.is_chairperson))
  const refers = outcome === 'exempt' && !selfDetermination
  const needsRecordFor = roleKey === 'irb-secretariat' && !referred && outcome !== 'exempt' && chairs.length > 1

  const validate = (forDraft: boolean) => {
    const next: Record<string, string> = {}
    if (!outcome) next.outcome = 'Choose a classification.'
    if (outcome === 'return_for_clarification' && !note.trim()) next.note = 'Enter what the Principal Investigator needs to clarify.'
    if (!forDraft) {
      if (outcome === 'exempt' && !memberId && !referred) next.member = 'Choose the member who makes the determination.'
      if (!refers && !basis.trim()) next.basis = 'Enter the basis for the classification.'
      if (needsRecordFor && !recordFor) next.recordFor = 'Choose the IRB Chairperson this is recorded for.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const run = async (action: () => Promise<void>, success: string, closes = false) => {
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await action()
      setSuccessMessage(success)
      setConfirmOpen(false)
      if (closes) {
        setFinished(true)
        return
      }
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the classification.')
    } finally {
      setBusy(false)
    }
  }

  const saveDraft = () => {
    if (!outcome || !validate(true)) return
    void run(() => saveClassificationDraft(protocolId, outcome, basis, note), 'Draft saved.')
  }

  const submit = () => {
    if (!outcome || !validate(false)) return
    if (refers) {
      void run(
        () => referExemptionAssessment(protocolId, memberId),
        `Sent to ${member?.full_name ?? 'the member'} for the exemption assessment. They were notified.`,
      )
      return
    }
    setConfirmOpen(true)
  }

  const confirmRecord = () => {
    if (!outcome) return
    const assessorId = roleKey === 'irb-secretariat' && !referred ? (outcome === 'exempt' ? memberId : recordFor || undefined) : undefined
    void run(() => recordClassification(protocolId, outcome, basis.trim(), note.trim(), roleKey, assessorId), `Classification recorded: ${outcomeLabels[outcome]}.`, isDesignee)
  }

  const openFile = (document: DocumentWithVersions) => {
    const latest = latestVersion(document)
    if (latest) {
      void openProtocolFile(latest.file_path).catch((error: unknown) => setErrorMessage(error instanceof Error ? error.message : 'Unable to open the file.'))
    }
  }

  if (loading) {
    return <section className="mx-auto max-w-360"><LoadingState label="Loading protocol…" /></section>
  }

  if (finished) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <h1 className="text-2xl font-bold text-gray-900">Assessment recorded</h1>
        <Notice tone="success">{successMessage} The IRB Secretariat and the Chairperson continue from here.</Notice>
        <Link to={`${dashboardRolePaths['irb-reviewer']}/my-reviews`} className="text-sm font-semibold text-brand hover:underline">Back to my reviews</Link>
      </section>
    )
  }

  if (!protocol) {
    return (
      <section className="mx-auto max-w-360 space-y-4 pb-6">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={listPath} className="text-sm font-semibold text-brand hover:underline">Back to classification</Link>
      </section>
    )
  }

  const recordedFor = roleKey === 'irb-secretariat'
    ? referred
      ? protocol.designee?.full_name ?? 'the referred member'
      : outcome === 'exempt'
        ? member?.full_name ?? 'the IRB Chairperson'
        : chairs.find((chair) => chair.user_id === recordFor)?.full_name ?? 'the IRB Chairperson'
    : null
  const filesWithVersions = documents.filter((document) => document.document_versions.length > 0)

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to={listPath} className="hover:text-brand hover:underline">{isDesignee ? 'Exemption assessments' : 'Classification'}</Link>
          <Icon noobserver icon="mdi:chevron-right" className="text-base" />
          <span className="text-gray-700">{protocol.protocol_code ?? 'Not yet coded'}</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Classify review type</h1>
        <p className="mt-2 text-sm text-gray-600">Record the preliminary assessment. The system does not compute or suggest a classification.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_460px]">
        <div className="space-y-6">
          {waiting ? (
            <Card title="Preliminary assessment" subtitle="Recorded through the Preliminary Assessment Form (FM-AAC-IRB-2048)">
              {referred && (
                <div className="mt-4">
                  <Notice tone="info" title={isDesignee ? 'The IRB asked you to complete this assessment' : `Sent to ${protocol.designee?.full_name ?? 'a member'} for the exemption assessment`}>
                    {isDesignee
                      ? 'Review the protocol and its files, then record the determination: Exempt, Expedited, Full review or Return for Clarification (SOP 4.3).'
                      : 'The assessor records the determination. You can still record it here yourself.'}
                  </Notice>
                </div>
              )}

              <fieldset className="mt-5">
                <legend className="text-sm text-gray-800">
                  Classification <RequiredMark />
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {outcomeOptions.map((option) => {
                    const selected = outcome === option.value
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${selected ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
                      >
                        <input
                          type="radio"
                          name="classification"
                          checked={selected}
                          onChange={() => setOutcome(option.value)}
                          className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand"
                        />
                        <span>
                          <span className="block text-sm text-gray-900">{option.label}</span>
                          <span className="mt-1 block text-sm text-gray-500">{option.description}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                {errors.outcome && <p role="alert" className="mt-2 text-sm text-danger">{errors.outcome}</p>}
              </fieldset>

              {outcome === 'exempt' && !referred && !isDesignee && (
                <div className="mt-5 rounded-lg border border-brand/30 bg-brand-50 p-4">
                  <p className="text-sm font-bold text-gray-900">Exempt: assign a member to make the determination</p>
                  <label htmlFor="exempt-member" className="mt-3 mb-1.5 block text-sm text-gray-800">
                    Member <RequiredMark />
                  </label>
                  <select id="exempt-member" value={memberId} onChange={(event) => setMemberId(event.target.value)} className={`h-11 ${fieldClass(Boolean(errors.member))}`}>
                    <option value="">Select…</option>
                    {assessors.map((person) => (
                      <option key={person.user_id} value={person.user_id}>{assessorLabel(person)}</option>
                    ))}
                  </select>
                  {errors.member && <p role="alert" className="mt-1.5 text-sm text-danger">{errors.member}</p>}
                  <p className="mt-2 text-xs text-gray-600">
                    SOP 4.3: the Chairperson or an authorized qualified designee completes the assessment.
                    {refers ? ` ${member?.full_name ?? 'The member'} is notified and records the determination.` : ''}
                  </p>
                </div>
              )}

              {needsRecordFor && (
                <div className="mt-5">
                  <label htmlFor="record-for" className="mb-1.5 block text-sm text-gray-800">
                    Decided by (IRB Chairperson) <RequiredMark />
                  </label>
                  <select id="record-for" value={recordFor} onChange={(event) => setRecordFor(event.target.value)} className={`h-11 ${fieldClass(Boolean(errors.recordFor))}`}>
                    <option value="">Select…</option>
                    {chairs.map((chair) => (
                      <option key={chair.user_id} value={chair.user_id}>{chair.full_name}</option>
                    ))}
                  </select>
                  {errors.recordFor ? (
                    <p role="alert" className="mt-1.5 text-sm text-danger">{errors.recordFor}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-gray-500">The Secretariat records the classification the Chairperson decided (SOP 4.3). The record shows both who decided and who entered it.</p>
                  )}
                </div>
              )}

              {outcome === 'return_for_clarification' && (
                <div className="mt-5">
                  <label htmlFor="clarification-note" className="mb-1.5 block text-sm text-gray-800">
                    What the Principal Investigator needs to clarify <RequiredMark />
                  </label>
                  <textarea
                    id="clarification-note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    aria-invalid={Boolean(errors.note)}
                    className={fieldClass(Boolean(errors.note))}
                  />
                  {errors.note ? (
                    <p role="alert" className="mt-1.5 text-sm text-danger">{errors.note}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-gray-500">The Principal Investigator sees this note and can edit the protocol before sending it back.</p>
                  )}
                </div>
              )}

              {!refers && (
                <div className="mt-5">
                  <label htmlFor="classification-basis" className="mb-1.5 block text-sm text-gray-800">
                    Basis for the classification <RequiredMark />
                  </label>
                  <textarea
                    id="classification-basis"
                    rows={3}
                    value={basis}
                    onChange={(event) => setBasis(event.target.value)}
                    aria-invalid={Boolean(errors.basis)}
                    className={fieldClass(Boolean(errors.basis))}
                  />
                  {errors.basis && <p role="alert" className="mt-1.5 text-sm text-danger">{errors.basis}</p>}
                </div>
              )}

              <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveDraft}
                  className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={submit}
                  className="h-10 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  {busy ? 'Saving…' : refers ? 'Send for assessment' : 'Record classification'}
                </button>
              </div>
            </Card>
          ) : (
            <Card title="Classification">
              {finalRecord ? (
                <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-gray-500">Result</dt>
                    <dd className="mt-1 font-semibold text-gray-900">{outcomeLabels[finalRecord.outcome]}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500">Recorded</dt>
                    <dd className="mt-1 text-gray-900">{formatDateTime(finalRecord.classified_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500">Assessed by</dt>
                    <dd className="mt-1 text-gray-900">{finalRecord.assessor?.full_name ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500">Entered by</dt>
                    <dd className="mt-1 text-gray-900">
                      {finalRecord.recorder?.full_name ?? '—'}
                      {finalRecord.acting_role ? `, ${dashboardRoleLabels[finalRecord.acting_role as DashboardRole] ?? finalRecord.acting_role}` : ''}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-gray-500">Basis</dt>
                    <dd className="mt-1 whitespace-pre-line text-gray-900">{finalRecord.basis}</dd>
                  </div>
                  {finalRecord.clarification_note && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-gray-500">Clarification requested</dt>
                      <dd className="mt-1 whitespace-pre-line text-gray-900">{finalRecord.clarification_note}</dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="mt-3 text-sm text-gray-600">This protocol is not waiting for classification.</p>
              )}
              {roleKey === 'irb-chairperson' && (protocol.review_type === 'expedited' || protocol.review_type === 'full_board') && protocol.status === 'for_classification' && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to={`${dashboardRolePaths['irb-chairperson']}/reviewer-assignment/${protocol.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
                  >
                    Assign reviewers
                    <Icon noobserver icon="mdi:chevron-right" />
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setReopenReason('')
                      setReopenError(null)
                      setReopenOpen(true)
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                  >
                    <Icon noobserver icon="mdi:undo-variant" />
                    Reopen classification
                  </button>
                </div>
              )}
            </Card>
          )}

          {reopenedRecords.length > 0 && (
            <Card title="Earlier classifications" subtitle="Reopened by the Chairperson before reviewers were assigned">
              <ul className="mt-4 space-y-3 text-sm">
                {reopenedRecords.map((record) => (
                  <li key={record.id} className="rounded-lg border border-gray-200 p-3">
                    <p className="font-semibold text-gray-900">{outcomeLabels[record.outcome]} · {formatDateTime(record.classified_at)}</p>
                    <p className="mt-1 text-gray-700">Basis: {record.basis}</p>
                    <p className="mt-1 text-xs text-gray-500">Reopened {formatDateTime(record.reopened_at)}. Reason: {record.reopen_reason}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card title="Protocol">
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs text-gray-500">Study title</dt>
                <dd className="mt-1 text-gray-900">{protocol.study_title}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Principal Investigator</dt>
                <dd className="mt-1 text-gray-900">{protocol.proponent?.full_name ?? 'Shown to IRB staff'}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Status</dt>
                <dd className="mt-1"><StatusBadge status={protocol.status} /></dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Completeness confirmed</dt>
                <dd className="mt-1 text-gray-900">{formatDate(protocol.completeness_confirmed_at)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-gray-500">Screening answers</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {screeningQuestions.map(({ condition }) => {
                const yes = answers[condition]
                return (
                  <li key={condition} className={`rounded-full border px-3 py-0.5 text-xs ${yes ? 'border-amber-200 bg-warning-bg text-warning' : 'border-gray-200 bg-gray-100 text-gray-600'}`}>
                    {condition.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())}: {yes ? 'Yes' : 'No'}
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card title="Files">
            {filesWithVersions.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No files uploaded.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {filesWithVersions.map((document) => {
                  const latest = latestVersion(document)
                  return (
                    <li key={document.id} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand">
                        <Icon noobserver icon="mdi:file-document-outline" className="text-lg" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-gray-900">{documentLabels[document.document_type]}</p>
                        <p className="wrap-anywhere text-xs text-gray-500">
                          {latest?.file_name}
                          {latest?.footer_version ? ` · Version ${latest.footer_version}` : ''}
                        </p>
                      </div>
                      <button type="button" onClick={() => openFile(document)} className="inline-flex min-h-10 shrink-0 items-center gap-1 text-sm font-bold text-brand hover:underline xl:min-h-0">
                        <Icon noobserver icon="mdi:eye-outline" />
                        View
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {waiting && (
            <p className="flex items-start gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
              <Icon noobserver icon="mdi:shield-check-outline" className="mt-0.5 shrink-0 text-base" />
              <span>
                {roleKey === 'irb-secretariat'
                  ? `Recorded by ${profile?.full_name ?? 'you'}, IRB Secretariat, on behalf of ${recordedFor}.`
                  : `Recorded as ${profile?.full_name ?? 'you'}, ${dashboardRoleLabels[roleKey]}.`}
                {roleKey === 'irb-chairperson' ? ' The IRB Secretariat can record the classification on this same screen.' : ''}
              </span>
            </p>
          )}

          <Card title="Status history">
            <ol className="mt-4 space-y-3">
              {history.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-900">{statusLabels[entry.status]}</p>
                    <p className="text-xs text-gray-500">
                      {formatDateTime(entry.entered_at)}
                      {entry.acting_role ? ` · ${dashboardRoleLabels[entry.acting_role as DashboardRole] ?? entry.acting_role}` : ''}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Record "${outcome ? outcomeLabels[outcome] : ''}"?`}
        description={
          outcome === 'exempt'
            ? 'The protocol becomes Exempt from Review. The Secretariat prepares the Exempt from Review Letter and adds it to the next Exemption Report.'
            : outcome === 'return_for_clarification'
              ? 'The protocol goes back to the Principal Investigator with your note.'
              : 'The review type is set and the Chairperson assigns the primary reviewers next.'
        }
        confirmLabel="Record classification"
        busy={busy}
        onConfirm={confirmRecord}
      >
        <p className="whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{basis.trim()}</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={reopenOpen}
        onOpenChange={setReopenOpen}
        title="Reopen the classification?"
        description="The protocol goes back to Waiting for classification so you can record it again. The earlier classification stays in the record, and the PI and the Secretariat are told."
        confirmLabel="Reopen"
        tone="danger"
        busy={busy}
        onConfirm={() => {
          if (!reopenReason.trim()) {
            setReopenError('Enter the reason for reopening the classification.')
            return
          }
          setReopenOpen(false)
          setOutcome(null)
          setBasis('')
          setNote('')
          void run(() => reopenClassification(protocolId, reopenReason.trim()), 'Classification reopened. Record the new classification below.')
        }}
      >
        <label htmlFor="reopen-reason" className="mb-1.5 block text-sm text-gray-800">
          Reason <RequiredMark />
        </label>
        <textarea
          id="reopen-reason"
          rows={3}
          value={reopenReason}
          onChange={(event) => setReopenReason(event.target.value)}
          className={fieldClass(Boolean(reopenError))}
        />
        {reopenError && <p role="alert" className="mt-1.5 text-sm text-danger">{reopenError}</p>}
      </ConfirmDialog>
    </section>
  )
}

export default ClassifyProtocol
