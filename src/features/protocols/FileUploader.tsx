import { useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { requireSupabaseClient } from '@/lib/supabase'
import { acceptFor, checkFile, formatFileSize, readDocumentVersion, uploadProtocolFile } from './protocolFiles'
import { multiFileTypes, type DocumentType } from './protocolText'

type FileUploaderProps = {
  protocolId: string
  documentType: DocumentType
  documentId?: string
  label: string
  onSaved: () => Promise<void>
}

type Phase = 'idle' | 'uploading' | 'reading' | 'review' | 'saving'

const inputClass = 'mt-1.5 h-10 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-[#921f32] focus:ring-2 focus:ring-[#921f32]/15'

function FileUploader({ protocolId, documentType, documentId, label, onSaved }: FileUploaderProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const [path, setPath] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [parsed, setParsed] = useState<{ version: string; date: string } | null>(null)
  const [version, setVersion] = useState('')
  const [date, setDate] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const needsTitle = multiFileTypes.includes(documentType) && !documentId
  const busy = phase === 'uploading' || phase === 'reading' || phase === 'saving'
  const inputId = `${protocolId}-${documentType}-${documentId ?? 'new'}`

  const reset = () => {
    setPhase('idle')
    setProgress(0)
    setPath(null)
    setFileName('')
    setFileSize(0)
    setParsed(null)
    setVersion('')
    setDate('')
    setTitle('')
    setFieldError(null)
  }

  const chooseFile = async (file: File | undefined) => {
    if (!file) return
    const problem = checkFile(documentType, file)
    if (problem) {
      setMessage(problem)
      return
    }
    setMessage(null)
    setFileName(file.name)
    setFileSize(file.size)
    setProgress(0)
    setPhase('uploading')
    try {
      const uploadedPath = await uploadProtocolFile(protocolId, file, setProgress)
      setPath(uploadedPath)
      setTitle(file.name.replace(/\.[^.]+$/, ''))
      if (file.type.startsWith('image/')) {
        setParsed(null)
      } else {
        setPhase('reading')
        const result = await readDocumentVersion(uploadedPath)
        setVersion(result.version ?? '')
        setDate(result.date ?? '')
        setParsed(result.version && result.date ? { version: result.version, date: result.date } : null)
        if (!result.found) {
          setMessage('The version and date could not be read from the footer. Type them below.')
        }
      }
      setPhase('review')
    } catch (error) {
      reset()
      setMessage(error instanceof Error ? error.message : 'Unable to upload the file.')
    }
  }

  const save = async () => {
    if (!path) return
    const trimmedVersion = version.trim()
    if (Boolean(trimmedVersion) !== Boolean(date)) {
      setFieldError('Enter both the version number and the version date, or leave both empty.')
      return
    }
    if (needsTitle && !title.trim()) {
      setFieldError('Enter the file name to show.')
      return
    }
    setFieldError(null)
    const source = !trimmedVersion ? null : parsed && parsed.version === trimmedVersion && parsed.date === date ? 'parsed' : 'typed'
    setPhase('saving')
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
        p_title: needsTitle ? title.trim() : undefined,
        p_document_id: documentId,
      })
      if (error) throw error
      reset()
      await onSaved()
    } catch (error) {
      setPhase('review')
      setMessage(error instanceof Error ? error.message : 'Unable to save the file.')
    }
  }

  return (
    <div className="rounded-md border border-dashed border-slate-300 p-3">
      {phase === 'idle' && (
        <label htmlFor={inputId} className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#921f32]">
          <Icon noobserver icon="mdi:upload-outline" className="shrink-0 text-lg" />
          <span className="min-w-0">{label}</span>
          <input
            id={inputId}
            type="file"
            accept={acceptFor(documentType)}
            onChange={(event) => {
              void chooseFile(event.target.files?.[0])
              event.target.value = ''
            }}
            className="sr-only"
          />
        </label>
      )}

      {(phase === 'uploading' || phase === 'reading') && (
        <div className="space-y-2" aria-live="polite">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold text-slate-800">{fileName}</span>
            <span className="shrink-0 text-xs text-slate-500">{formatFileSize(fileSize)}</span>
          </div>
          <div
            role="progressbar"
            aria-label={`Uploading ${fileName}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div className="h-full rounded-full bg-[#921f32] transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            {phase === 'uploading' ? `Uploading… ${Math.round(progress * 100)}%` : 'Uploaded. Reading the version and date from the footer…'}
          </p>
        </div>
      )}

      {(phase === 'review' || phase === 'saving') && (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">
            <span className="font-semibold break-all">{fileName}</span> uploaded ({formatFileSize(fileSize)}). {parsed ? 'Version and date were read from the file; check them before saving.' : ''}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {needsTitle && (
              <label className="text-sm font-medium text-slate-700">
                File name to show
                <input value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
              </label>
            )}
            <label className="text-sm font-medium text-slate-700">
              Version number
              <input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="1.0" aria-invalid={Boolean(fieldError)} className={inputClass} />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Version date
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-invalid={Boolean(fieldError)} className={inputClass} />
            </label>
          </div>
          {fieldError && <p className="text-xs font-medium text-red-700">{fieldError}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void save()}
              className="rounded-md bg-[#921f32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#781827] disabled:cursor-wait disabled:opacity-70"
            >
              {phase === 'saving' ? 'Saving…' : 'Save file'}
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

export default FileUploader
