import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { LoadingState } from '@/components/FormStates'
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
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { ApplicantRole } from './MyProtocols'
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
  const [coInvestigatorCount, setCoInvestigatorCount] = useState(0)
  const [loading, setLoading] = useState(Boolean(protocolId))
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [missingOpen, setMissingOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [screeningError, setScreeningError] = useState<string | null>(null)
  const isExternal = roleKey === 'external'
  const step = protocolId && searchParams.get('step') === 'files' ? 2 : 1

  const load = useCallback(async () => {
    if (!protocolId) return
    const client = requireSupabaseClient()
    try {
      const [protocolResult, answersResult, documentsResult, requirementsResult, historyResult, teamResult] = await Promise.all([
        client.from('protocols').select('*').eq('id', protocolId).single(),
        client.from('protocol_screening_answers').select('*').eq('protocol_id', protocolId),
        client.from('documents').select('*, document_versions(*)').eq('protocol_id', protocolId).order('created_at'),
        client.rpc('get_protocol_requirements', { p_protocol_id: protocolId }),
        client.from('protocol_status_history').select('*').eq('protocol_id', protocolId).order('entered_at'),
        client.from('protocol_co_investigators').select('user_id').eq('protocol_id', protocolId),
      ])
      if (protocolResult.error) throw protocolResult.error
      if (answersResult.error) throw answersResult.error
      if (documentsResult.error) throw documentsResult.error
      if (requirementsResult.error) throw requirementsResult.error
      if (historyResult.error) throw historyResult.error
      if (teamResult.error) throw teamResult.error
      setProtocol(protocolResult.data)
      setAnswers(Object.fromEntries(answersResult.data.map((answer) => [answer.condition, answer.answer])))
      setDocuments(documentsResult.data)
      setRequirements(requirementsResult.data)
      setHistory(historyResult.data)
      setCoInvestigatorCount(teamResult.data.length)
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
        if (error) throw error
      } else {
        const { data: created, error } = await client.from('protocols').insert({ ...details, pi_user_id: user.id }).select('id').single()
        if (error) throw error
        id = created.id
      }

      for (const { condition, value } of chosen) {
        const answer = value === 'yes'
        if (answers[condition] === undefined) {
          const { error } = await client.from('protocol_screening_answers').insert({ protocol_id: id, condition, answer })
          if (error) throw error
        } else if (answers[condition] !== answer) {
          const { error } = await client.from('protocol_screening_answers').update({ answer }).eq('protocol_id', id).eq('condition', condition)
          if (error) throw error
        }
      }

      if (next === 'files') {
        navigate(`${basePath}/new-protocol/${id}?step=files`, { replace: !protocolId, state: protocolId ? null : { toast: draftSavedMessage() } })
      } else if (protocolId) {
        await load()
        showToast({ tone: 'success', message: draftSavedMessage() })
      } else {
        navigate(`${basePath}/new-protocol/${id}`, { replace: true, state: { toast: draftSavedMessage() } })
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
      if (error) throw error
      setConfirmOpen(false)
      await load()
    } catch (error) {
      setConfirmOpen(false)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to submit the protocol.')
    } finally {
      setSubmitting(false)
    }
  }

  const goToDetails = () => navigate(`${basePath}/new-protocol/${protocolId}`)

  if (loading) {
    return (
      <section className="mx-auto max-w-360">
        <LoadingState label="Loading protocol…" />
      </section>
    )
  }

  if (protocol && !editableStatuses.includes(protocol.status)) {
    return (
      <section className="mx-auto max-w-225 space-y-6 pb-10">
        <SubmissionStepper step={3} />
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <Icon noobserver icon="mdi:check-decagram" className="mt-0.5 shrink-0 text-3xl text-green-700" />
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Submission received</h1>
              <p className="mt-2 text-sm leading-6 text-gray-700">
                "{protocol.study_title}" was submitted on {formatDateTime(protocol.submitted_at)}. The IRB Secretariat will check it for completeness. When it is complete, it is logged with a protocol code and you receive the Acknowledgment Letter. Review timelines start from that date.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <StatusBadge status={protocol.status} />
                {protocol.protocol_code && <span className="text-sm font-semibold text-gray-800">Protocol code {protocol.protocol_code}</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to={`${basePath}/my-protocols/${protocol.id}`} className="rounded-md bg-brand px-5 py-2.5 text-center text-sm font-bold text-white hover:bg-brand-dark">
            View protocol status
          </Link>
          <Link to={`${basePath}/my-protocols`} className="rounded-md border border-gray-300 px-5 py-2.5 text-center text-sm font-bold text-gray-800 hover:bg-gray-50">
            Back to my protocols
          </Link>
        </div>
      </section>
    )
  }

  const returnedNote = protocol?.status === 'returned_incomplete' ? [...history].reverse().find((entry) => entry.status === 'returned_incomplete')?.note : null
  const canSubmit = protocol?.pi_user_id === user?.id

  return (
    <>
      {step === 2 && protocol ? (
        <ProtocolFilesStep
          protocol={protocol}
          answers={answers}
          documents={documents}
          requirements={requirements}
          isExternal={isExternal}
          canSubmit={canSubmit}
          submitting={submitting}
          backPath={`${basePath}/my-protocols`}
          returnedNote={returnedNote}
          errorMessage={errorMessage}
          onBack={goToDetails}
          onSubmit={requestSubmit}
          onSaveDraft={() => showToast({ tone: 'success', message: draftSavedMessage() })}
          onSaved={load}
        />
      ) : (
        <ProtocolDetailsStep
          formRef={formRef}
          protocol={protocol}
          answers={answers}
          coInvestigatorCount={coInvestigatorCount}
          isExternal={isExternal}
          backPath={`${basePath}/my-protocols`}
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
        onConfirm={() => navigate(`${basePath}/my-protocols`)}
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
        description={`The IRB Secretariat will check the files${isExternal ? ' and the proof of payment' : ''}. You cannot change the files while the completeness check is in progress.`}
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
