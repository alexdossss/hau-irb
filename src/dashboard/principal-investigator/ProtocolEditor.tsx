import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import DocumentsList from '@/features/protocols/DocumentsList'
import RequirementsPanel from '@/features/protocols/RequirementsPanel'
import StatusBadge from '@/features/protocols/StatusBadge'
import { acceptFor, checkFile, readDocumentVersion, uploadProtocolFile } from '@/features/protocols/protocolFiles'
import {
  documentLabels,
  editableStatuses,
  formatDateTime,
  multiFileTypes,
  screeningQuestions,
  type DocumentType,
  type DocumentWithVersions,
  type Protocol,
  type Requirement,
  type ScreeningCondition,
  type StatusHistoryEntry,
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { ApplicantRole } from './MyProtocols'

type Answers = Partial<Record<ScreeningCondition, boolean>>

const inputClass = 'mt-1.5 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15'

function StepHeader({ step }: { step: 1 | 2 | 3 }) {
  const steps = ['Study details and screening', 'Required files', 'Submitted']
  return (
    <ol className="flex items-center gap-3">
      {steps.map((label, index) => {
        const number = index + 1
        const active = number === step
        const done = number < step
        return (
          <li key={label} className="flex items-center gap-3">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                done ? 'bg-[#921f32] text-white' : active ? 'border-2 border-[#921f32] text-[#921f32]' : 'border-2 border-slate-300 text-slate-400'
              }`}
            >
              {done ? <Icon noobserver icon="mdi:check" /> : number}
            </span>
            <span className={`text-sm ${active ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{label}</span>
            {number < steps.length && <span className="h-px w-10 bg-slate-300" />}
          </li>
        )
      })}
    </ol>
  )
}

function FileUploader({
  protocolId,
  documentType,
  documentId,
  label,
  onSaved,
}: {
  protocolId: string
  documentType: DocumentType
  documentId?: string
  label: string
  onSaved: () => Promise<void>
}) {
  const [path, setPath] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [parsed, setParsed] = useState<{ version: string; date: string } | null>(null)
  const [version, setVersion] = useState('')
  const [date, setDate] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const needsTitle = multiFileTypes.includes(documentType) && !documentId

  const reset = () => {
    setPath(null)
    setFileName('')
    setParsed(null)
    setVersion('')
    setDate('')
    setTitle('')
  }

  const chooseFile = async (file: File | undefined) => {
    if (!file) return
    const problem = checkFile(documentType, file)
    if (problem) {
      setMessage(problem)
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const uploadedPath = await uploadProtocolFile(protocolId, file)
      setPath(uploadedPath)
      setFileName(file.name)
      setTitle(file.name.replace(/\.[^.]+$/, ''))
      if (file.type.startsWith('image/')) {
        setParsed(null)
      } else {
        const result = await readDocumentVersion(uploadedPath)
        setVersion(result.version ?? '')
        setDate(result.date ?? '')
        setParsed(result.version && result.date ? { version: result.version, date: result.date } : null)
        if (!result.found) {
          setMessage('The version and date could not be read from the footer. Type them below.')
        }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to upload the file.')
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!path) return
    const trimmedVersion = version.trim()
    if (Boolean(trimmedVersion) !== Boolean(date)) {
      setMessage('Enter both the version number and the version date, or leave both empty.')
      return
    }
    const source = !trimmedVersion ? null : parsed && parsed.version === trimmedVersion && parsed.date === date ? 'parsed' : 'typed'
    setBusy(true)
    setMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('add_document_version', {
        p_protocol_id: protocolId,
        p_document_type: documentType,
        p_file_path: path,
        p_file_name: fileName,
        p_footer_version: trimmedVersion || undefined,
        p_footer_date: date || undefined,
        p_version_source: source ?? undefined,
        p_title: needsTitle ? title : undefined,
        p_document_id: documentId,
      })
      if (error) throw error
      reset()
      await onSaved()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save the file.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-md border border-dashed border-slate-300 p-3">
      {!path ? (
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#921f32]">
          <Icon noobserver icon="mdi:upload-outline" className="text-lg" />
          {busy ? 'Uploading…' : label}
          <input
            type="file"
            accept={acceptFor(documentType)}
            disabled={busy}
            onChange={(event) => {
              void chooseFile(event.target.files?.[0])
              event.target.value = ''
            }}
            className="sr-only"
          />
        </label>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">
            <span className="font-semibold">{fileName}</span> uploaded. {parsed ? 'Version and date were read from the file; check them before saving.' : ''}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {needsTitle && (
              <label className="text-sm font-medium text-slate-700">
                File name to show
                <input value={title} onChange={(event) => setTitle(event.target.value)} className={`${inputClass} h-10`} />
              </label>
            )}
            <label className="text-sm font-medium text-slate-700">
              Version number
              <input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="1.0" className={`${inputClass} h-10`} />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Version date
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={`${inputClass} h-10`} />
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void save()}
              className="rounded-md bg-[#921f32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70"
            >
              {busy ? 'Saving…' : 'Save file'}
            </button>
            <button type="button" disabled={busy} onClick={reset} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
          </div>
        </div>
      )}
      {message && <p className="mt-2 text-xs text-amber-800">{message}</p>}
    </div>
  )
}

function ProtocolEditor({ roleKey, protocolId }: { roleKey: ApplicantRole; protocolId?: string }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const basePath = dashboardRolePaths[roleKey]
  const [protocol, setProtocol] = useState<Protocol | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [documents, setDocuments] = useState<DocumentWithVersions[]>([])
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [loading, setLoading] = useState(Boolean(protocolId))
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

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
      if (protocolResult.error) throw protocolResult.error
      if (answersResult.error) throw answersResult.error
      if (documentsResult.error) throw documentsResult.error
      if (requirementsResult.error) throw requirementsResult.error
      if (historyResult.error) throw historyResult.error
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

  const saveDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    const form = new FormData(event.currentTarget)
    const details = {
      study_title: String(form.get('study-title') ?? '').trim(),
      research_objectives: String(form.get('research-objectives') ?? '').trim() || null,
      methodology_summary: String(form.get('methodology-summary') ?? '').trim() || null,
      target_participants: String(form.get('target-participants') ?? '').trim() || null,
      sampling_method: String(form.get('sampling-method') ?? '').trim() || null,
      sample_size: form.get('sample-size') ? Number(form.get('sample-size')) : null,
      funding_source: String(form.get('funding-source') ?? '').trim() || null,
    }
    const chosen = screeningQuestions.map(({ condition }) => ({ condition, value: form.get(`screening-${condition}`) }))
    if (chosen.some((item) => item.value === null)) {
      setErrorMessage('Answer all five screening questions.')
      return
    }

    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    const client = requireSupabaseClient()
    try {
      let id = protocolId
      if (id) {
        const { error } = await client.from('protocols').update(details).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await client.from('protocols').insert({ ...details, pi_user_id: user.id }).select('id').single()
        if (error) throw error
        id = data.id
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

      if (protocolId) {
        setSuccessMessage('Study details saved.')
        await load()
      } else {
        navigate(`${basePath}/new-protocol/${id}`, { replace: true })
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the study details.')
    } finally {
      setSubmitting(false)
    }
  }

  const submit = async () => {
    if (!protocolId) return
    setSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('submit_protocol', { p_protocol_id: protocolId })
      if (error) throw error
      await load()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to submit the protocol.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="mx-auto max-w-[1400px] py-6 text-sm text-slate-600">Loading protocol…</p>
  }

  if (protocol && !editableStatuses.includes(protocol.status)) {
    return (
      <section className="mx-auto max-w-[900px] space-y-6 pb-10">
        <StepHeader step={3} />
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <div className="flex items-start gap-3">
            <Icon noobserver icon="mdi:check-decagram" className="mt-0.5 text-3xl text-green-700" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Submission received</h1>
              <p className="mt-2 text-sm leading-6 text-slate-700">
                "{protocol.study_title}" was submitted on {formatDateTime(protocol.submitted_at)}. The IRB Secretariat will check it for completeness. When it is complete, it is logged with a protocol code and you receive the Acknowledgment Letter. Review timelines start from that date.
              </p>
              <div className="mt-4 flex items-center gap-3">
                <StatusBadge status={protocol.status} />
                {protocol.protocol_code && <span className="text-sm font-semibold text-slate-800">Protocol code {protocol.protocol_code}</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Link to={`${basePath}/my-protocols/${protocol.id}`} className="rounded-md bg-[#921f32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#781827]">
            View protocol status
          </Link>
          <Link to={`${basePath}/my-protocols`} className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Back to my protocols
          </Link>
        </div>
      </section>
    )
  }

  const returnedNote = protocol?.status === 'returned_incomplete' ? [...history].reverse().find((entry) => entry.status === 'returned_incomplete')?.note : null
  const missing = requirements.filter((item) => item.is_required && !item.is_present)
  const requiredTypes = requirements.filter((item) => item.is_required).map((item) => item.document_type)
  const optionalTypes = (['other'] as DocumentType[]).filter((type) => !requiredTypes.includes(type))
  const isOwner = protocol?.pi_user_id === user?.id

  return (
    <section className="mx-auto max-w-[1100px] space-y-6 pb-10">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">{protocol ? protocol.study_title || 'Untitled draft' : 'New protocol'}</h1>
        <p className="mt-2 text-base text-slate-600">Fill in the study details and screening questions, upload the required files, then submit.</p>
        <div className="mt-4"><StepHeader step={protocol ? 2 : 1} /></div>
      </header>

      {returnedNote && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Returned as incomplete by the IRB Secretariat</p>
          <p className="mt-1">{returnedNote}</p>
        </div>
      )}
      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      )}
      {successMessage && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{successMessage}</p>
      )}

      <form key={protocol?.updated_at ?? 'new'} onSubmit={(event) => void saveDetails(event)} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">Step 1: Study details and screening</h2>
        <div className="mt-5 grid grid-cols-2 gap-4">
          <label className="col-span-2 text-sm font-medium text-slate-700">
            Study title
            <input name="study-title" required maxLength={255} defaultValue={protocol?.study_title ?? ''} className={`${inputClass} h-11`} />
          </label>
          <label className="col-span-2 text-sm font-medium text-slate-700">
            Research objectives
            <textarea name="research-objectives" rows={3} defaultValue={protocol?.research_objectives ?? ''} className={`${inputClass} py-2`} />
          </label>
          <label className="col-span-2 text-sm font-medium text-slate-700">
            Methodology summary
            <textarea name="methodology-summary" rows={3} defaultValue={protocol?.methodology_summary ?? ''} className={`${inputClass} py-2`} />
          </label>
          <label className="col-span-2 text-sm font-medium text-slate-700">
            Target participants
            <textarea name="target-participants" rows={2} defaultValue={protocol?.target_participants ?? ''} className={`${inputClass} py-2`} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Sampling method
            <input name="sampling-method" maxLength={100} defaultValue={protocol?.sampling_method ?? ''} className={`${inputClass} h-11`} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Sample size
            <input name="sample-size" type="number" min={0} defaultValue={protocol?.sample_size ?? ''} className={`${inputClass} h-11`} />
          </label>
          <label className="col-span-2 text-sm font-medium text-slate-700">
            Funding source
            <input name="funding-source" maxLength={150} defaultValue={protocol?.funding_source ?? ''} className={`${inputClass} h-11`} />
          </label>
        </div>

        <fieldset className="mt-6">
          <legend className="text-sm font-semibold text-slate-700">Screening questions</legend>
          <p className="mt-1 text-xs text-slate-500">Your answers decide which files are required.</p>
          <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {screeningQuestions.map(({ condition, question }) => (
              <div key={condition} className="flex items-center justify-between gap-6 px-4 py-3 text-sm">
                <span className="text-slate-800">{question}</span>
                <div className="flex shrink-0 gap-5">
                  {(['yes', 'no'] as const).map((value) => (
                    <label key={value} className="flex items-center gap-2 capitalize text-slate-700">
                      <input
                        type="radio"
                        name={`screening-${condition}`}
                        value={value}
                        defaultChecked={answers[condition] === undefined ? false : answers[condition] === (value === 'yes')}
                        className="h-4 w-4 accent-[#921f32]"
                      />
                      {value}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <button type="submit" disabled={submitting} className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-[#921f32] px-5 text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70">
          <Icon noobserver icon="mdi:content-save-outline" className="text-lg" />
          {protocol ? 'Save study details' : 'Save and continue to files'}
        </button>
      </form>

      {protocol && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">Step 2: Required files</h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload PDF or DOCX files, up to 10 MB each. Proof of payment may also be a JPG or PNG. The version and date are read from each file's footer when possible; type them when they can't be read.
          </p>

          <div className="mt-5 grid grid-cols-[1fr_320px] gap-6">
            <div className="space-y-4">
              {[...requiredTypes, ...optionalTypes].map((type) => {
                const typeDocuments = documents.filter((document) => document.document_type === type)
                return (
                  <div key={type} className="space-y-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {documentLabels[type]}
                      {requiredTypes.includes(type) ? <span className="text-[#921f32]"> *</span> : <span className="font-normal text-slate-500"> (optional)</span>}
                    </p>
                    <DocumentsList documents={typeDocuments} />
                    {typeDocuments.map((document) => (
                      <FileUploader
                        key={document.id}
                        protocolId={protocol.id}
                        documentType={type}
                        documentId={document.id}
                        label={`Upload a new version of ${multiFileTypes.includes(type) ? document.title : 'this file'}`}
                        onSaved={load}
                      />
                    ))}
                    {(typeDocuments.length === 0 || multiFileTypes.includes(type)) && (
                      <FileUploader
                        protocolId={protocol.id}
                        documentType={type}
                        label={typeDocuments.length === 0 ? 'Upload file' : 'Add another file'}
                        onSaved={load}
                      />
                    )}
                  </div>
                )
              })}
            </div>
            <div className="space-y-4">
              <RequirementsPanel requirements={requirements} />
              {isOwner ? (
                <button
                  type="button"
                  disabled={submitting || missing.length > 0}
                  onClick={() => void submit()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#921f32] text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Icon noobserver icon="mdi:send-outline" className="text-lg" />
                  {submitting ? 'Submitting…' : 'Submit protocol'}
                </button>
              ) : (
                <p className="text-xs text-slate-500">Only the Principal Investigator can submit this protocol.</p>
              )}
              {missing.length > 0 && <p className="text-xs text-slate-500">Upload every required file to submit.</p>}
            </div>
          </div>
        </section>
      )}
    </section>
  )
}

export default ProtocolEditor
