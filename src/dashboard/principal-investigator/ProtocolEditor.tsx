import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState, Notice } from '@/components/FormStates'
import { Toast } from '@/components/Toast'
import { useToast } from '@/components/useToast'
import StatusBadge from '@/features/protocols/StatusBadge'
import SubmissionStepper from '@/features/protocols/SubmissionStepper'
import {
  documentLabels,
  editableStatuses,
  formatDateTime,
  screeningQuestions,
  type DocumentWithVersions,
  type Protocol,
  type Requirement,
  type ScreeningCondition,
  type StatusHistoryEntry,
  listSectionFor,
  protocolLoadMessage,
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { ApplicantRole } from './MyProtocols'
import { addCoInvestigator, type FoundAccount } from '@/features/protocols/coInvestigators'
import ProtocolDetailsStep from './ProtocolDetailsStep'
import ProtocolFilesStep from './ProtocolFilesStep'

type Answers = Partial<Record<ScreeningCondition, boolean>>
type SaveOptions = { requireAnswers: boolean; next: 'stay' | 'files' }

function ProtocolEditor({ roleKey, protocolId }: { roleKey: ApplicantRole; protocolId?: string }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const basePath = dashboardRolePaths[roleKey]
  const formRef = useRef<HTMLFormElement>(null)
  const { toast, show: showToast, hide: hideToast } = useToast()
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [loading, setLoading] = useState(Boolean(protocolId))
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [missingOpen, setMissingOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [screeningError, setScreeningError] = useState<string | null>(null)
  const stepParam = searchParams.get('step')

  const load = useCallback(async () => {
    if (!protocolId) return
    const client = requireSupabaseClient()
    try {
      const [protocolResult, answersResult, documentsResult, requirementsResult, historyResult] = await Promise.all([
        client.from('protocols').select('*').eq('id', protocolId).single(),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
        client.rpc('get_protocol_requirements', { p_protocol_id: protocolId }),
        client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at'),
      ])
      if (protocolResult.error) throw new Error(protocolLoadMessage(protocolResult.error))
      if (answersResult.error) throw new Error(answersResult.error.message)
      if (documentsResult.error) throw new Error(documentsResult.error.message)
      if (requirementsResult.error) throw new Error(requirementsResult.error.message)
      if (historyResult.error) throw new Error(historyResult.error.message)
      setProtocol(protocolResult.data)
      setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
      setDocuments(documentsResult.data)
      setRequirements(requirementsResult.data)
      setHistory(historyResult.data)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load the protocol.')
    } finally {
      setLoading(false)
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  useEffect(() => {
    const flash = (location.state as { toast?: string } | null)?.toast
    if (flash) {
      showToast({ tone: 'success', message: flash })
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
    }
  }, [location.pathname, location.search, location.state, navigate, showToast])

  const [pendingMembers, setPendingMembers] = useState<FoundAccount[]>([])

  const draftSavedMessage = () => `Draft saved. Last saved ${formatDateTime(new Date().toISOString())}`

  const saveDetails = async ({ requireAnswers, next }: SaveOptions) => {
    const form = formRef.current
    if (!user || !form) return
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const details = {
      study_title: String(data.get('study-title') ?? '').trim(),
      research_objectives: String(data.get('research-objectives') ?? '').trim() || null,
      methodology_summary: String(data.get('methodology-summary') ?? '').trim() || null,
      target_participants: String(data.get('target-participants') ?? '').trim() || null,
      sampling_method: String(data.get('sampling-method') ?? '').trim() || null,
      sample_size: data.get('sample-size') ? Number(data.get('sample-size')) : null,
      funding_source: String(data.get('funding-source') ?? '').trim() || null,
    }
    const chosen = screeningQuestions
      .map(({ condition }) => ({ condition, value: data.get(`screening-${condition}`) }))
      .filter((item): item is { condition: ScreeningCondition; value: FormDataEntryValue } => item.value !== null)
    if (requireAnswers && chosen.length < screeningQuestions.length) {
      setScreeningError(`Answer all ${screeningQuestions.length} screening questions.`)
      return
    }
    setScreeningError(null)

    setSaving(true)
    setErrorMessage(null)
    const client = requireSupabaseClient()
    try {
      let id = protocolId
      if (id) {
        const { error } = await client.from('protocols').update(details).eq('id', id)
        if (error) throw new Error(error.message)
      } else {
        const { data: created, error } = await client.from('protocols').insert({ ...details, pi_user_id: user.id }).select('id').single()
        if (error) throw new Error(error.message)
        id = created.id
      }

      for (const { condition, value } of chosen) {
        const answer = value === 'yes'
        if (answers[condition] === undefined) {
          const { error } = await client.from('protocol_screening_answers').insert({ protocol_id: id, condition, answer })
          if (error) throw new Error(error.message)
        } else if (answers[condition] !== answer) {
          const { error } = await client.from('protocol_screening_answers').update({ answer }).eq('protocol_id', id).eq('condition', condition)
          if (error) throw new Error(error.message)
        }
      }

      const { error: stepError } = await client.from('protocols').update({ draft_step: next === 'files' ? 2 : 1 }).eq('id', id)
      if (stepError) throw new Error(stepError.message)

      const notAdded: string[] = []
      for (const member of pendingMembers) {
        try {
          await addCoInvestigator(id, member.publicAccountId)
        } catch {
          notAdded.push(member.fullName)
        }
      }
      setPendingMembers([])
      const savedToast = notAdded.length ? `${draftSavedMessage()}. Could not add ${notAdded.join(', ')} to the group; try again on this page.` : draftSavedMessage()

      if (next === 'files') {
        navigate(`${basePath}/new-protocol/${id}?step=files`, { replace: !protocolId, state: protocolId ? null : { toast: savedToast } })
      } else if (protocolId) {
        await load()
        showToast({ tone: notAdded.length ? 'error' : 'success', message: savedToast })
      } else {
        navigate(`${basePath}/new-protocol/${id}`, { replace: true, state: { toast: savedToast } })
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the study details.')
    } finally {
      setSaving(false)
    }
  }

  const missing = requirements.filter((item) => item.is_required && !item.is_present)

  const requestSubmit = () => {
    if (missing.length > 0) {
      setMissingOpen(true)
      return
    }
    setConfirmChecked(false)
    setConfirmOpen(true)
  }

  const submit = async () => {
    if (!protocolId) return
    setSubmitting(true)
    setErrorMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('submit_protocol', { p_protocol_id: protocolId })
      if (error) throw new Error(error.message)
      setConfirmOpen(false)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to submit the protocol.')
    } finally {
      setSubmitting(false)
    }
  }

  const answeredAll = screeningQuestions.every(({ condition }) => answers[condition] !== undefined)
  const canOpenFiles = Boolean(protocol && protocol.study_title.trim() && answeredAll)
  const step = protocolId && canOpenFiles && (stepParam === 'files' || (stepParam !== 'details' && protocol?.draft_step === 2)) ? 2 : 1

  const goToDetails = () => navigate(`${basePath}/new-protocol/${protocolId}?step=details`)

  const selectStep = (target: 1 | 2) => {
    if (target === 1) {
      goToDetails()
      return
    }
    void saveDetails({ requireAnswers: true, next: 'files' })
  }

  const saveFilesDraft = async () => {
    if (!protocolId) return
    const { error } = await requireSupabaseClient().from('protocols').update({ draft_step: 2 }).eq('id', protocolId)
    if (error) {
      showToast({ tone: 'error', message: error.message })
      return
    }
    showToast({ tone: 'success', message: `${draftSavedMessage()}. It opens on Required files next time.` })
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-360">
        <LoadingState label="Loading protocol…" />
      </section>
    )
  }

  if (protocolId && !protocol) {
    return (
      <section className="mx-auto max-w-360 space-y-4">
        <Notice tone="error">{errorMessage ?? 'Protocol not found.'}</Notice>
        <Link to={`${basePath}/${listSectionFor(roleKey)}`} className="inline-block text-sm font-semibold text-brand hover:underline">
          {roleKey === 'co-investigator' ? 'Back to assigned protocols' : 'Back to my protocols'}
        </Link>
      </section>
    )
  }

  if (protocol?.status === 'for_modification') {
    return <Navigate to={`${dashboardRolePaths[roleKey]}/respond/${protocol.id}`} replace />
  }

  if (protocol && !editableStatuses.includes(protocol.status)) {
    const clarified = protocol.status === 'for_classification' && Boolean(protocol.protocol_code)
    return (
      <section className="mx-auto max-w-225 space-y-6 pb-10">
        <SubmissionStepper step={3} />
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <Icon noobserver icon="mdi:check-decagram" className="mt-0.5 shrink-0 text-3xl text-green-700" />
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-gray-900">{clarified ? 'Clarification sent' : 'Submission received'}</h1>
              <p className="mt-2 text-sm leading-6 text-gray-700">
                {clarified
                  ? `"${protocol.study_title}" was sent back with your clarification. It keeps the same protocol code and goes straight back to classification.`
                  : `"${protocol.study_title}" was submitted on ${formatDateTime(protocol.submitted_at)}. The IRB Secretariat will check it for completeness. When it is complete, it is logged with a protocol code and you receive the Acknowledgment Letter. Review timelines start from that date.`}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <StatusBadge status={protocol.status} />
                {protocol.protocol_code && <span className="text-sm font-semibold text-gray-800">Protocol code {protocol.protocol_code}</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to={`${basePath}/${listSectionFor(roleKey)}/${protocol.id}`} className="rounded-md bg-brand px-5 py-2.5 text-center text-sm font-bold text-white hover:bg-brand-dark">
            View protocol status
          </Link>
          <Link to={`${basePath}/${listSectionFor(roleKey)}`} className="rounded-md border border-gray-300 px-5 py-2.5 text-center text-sm font-bold text-gray-800 hover:bg-gray-50">
            {roleKey === 'co-investigator' ? 'Back to assigned protocols' : 'Back to my protocols'}
          </Link>
        </div>
      </section>
    )
  }

  const returned = protocol?.status === 'returned_incomplete' || protocol?.status === 'returned_for_clarification'
  const returnedNote = returned ? [...history].reverse().find((entry) => entry.status === protocol.status)?.note : null
  const returnedTitle = protocol?.status === 'returned_for_clarification' ? 'The IRB needs clarification before it can classify this protocol' : 'Returned as incomplete by the IRB Secretariat'
  const canSubmit = protocol?.pi_user_id === user?.id

  return (
    <>
      {step === 1 && returnedNote && (
        <div className="mx-auto mb-6 max-w-360">
          <Notice tone="error" title={returnedTitle}>{returnedNote}</Notice>
        </div>
      )}
      {step === 2 && protocol ? (
        <ProtocolFilesStep
          protocol={protocol}
          answers={answers}
          documents={documents}
          requirements={requirements}
          canSubmit={canSubmit}
          submitting={submitting}
          backPath={`${basePath}/${listSectionFor(roleKey)}`}
          returnedNote={returnedNote}
          returnedTitle={returnedTitle}
          errorMessage={errorMessage}
          onBack={goToDetails}
          onSubmit={requestSubmit}
          onSaveDraft={() => void saveFilesDraft()}
          onSaved={load}
          onStepSelect={selectStep}
        />
      ) : (
        <ProtocolDetailsStep
          pendingMembers={pendingMembers}
          canOpenFiles
          onStepSelect={selectStep}
          onPendingMembersChange={setPendingMembers}
          formRef={formRef}
          protocol={protocol}
          answers={answers}
          backPath={`${basePath}/${listSectionFor(roleKey)}`}
          saving={saving}
          errorMessage={errorMessage}
          screeningError={screeningError}
          onSaveDraft={() => void saveDetails({ requireAnswers: false, next: 'stay' })}
          onContinue={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            void saveDetails({ requireAnswers: true, next: 'files' })
          }}
          onCancel={() => setLeaveOpen(true)}
        />
      )}

      <Toast toast={toast} onClose={hideToast} />

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title={protocolId ? 'Leave this submission?' : 'Discard this submission?'}
        description={
          protocolId
            ? 'Your saved draft stays in My protocols. Changes you have not saved will be lost.'
            : 'The details you entered will be deleted. This cannot be undone.'
        }
        confirmLabel={protocolId ? 'Leave' : 'Discard'}
        cancelLabel="Keep editing"
        onConfirm={() => navigate(`${basePath}/${listSectionFor(roleKey)}`)}
      />

      <ConfirmDialog
        open={missingOpen}
        onOpenChange={setMissingOpen}
        title="Required files are missing"
        description="Upload these files before you submit:"
        confirmLabel="Go to files"
        hideCancel
        onConfirm={() => {
          setMissingOpen(false)
          document.getElementById('file-checklist')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
      >
        <ul className="space-y-1.5">
          {missing.map((item) => (
            <li key={item.document_type} className="flex items-start gap-2 text-sm text-gray-800">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gray-300" />
              <span>{documentLabels[item.document_type]}</span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Submit protocol?"
        description={`The IRB Secretariat will check the files and the proof of payment or waiver. You cannot change the files while the completeness check is in progress.`}
        confirmLabel="Submit protocol"
        confirmDisabled={!confirmChecked}
        busy={submitting}
        onConfirm={() => void submit()}
      >
        <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-gray-800">
          <input type="checkbox" checked={confirmChecked} onChange={(event) => setConfirmChecked(event.target.checked)} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-brand" />
          I confirm the files are the current versions and the information is correct.
        </label>
      </ConfirmDialog>
    </>
  )
}

export default ProtocolEditor
