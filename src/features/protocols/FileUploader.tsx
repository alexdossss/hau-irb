import { useRef, useState, type DragEvent } from 'react'
import { Icon } from '@iconify-icon/react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Notice } from '@/components/FormStates'
import { requireSupabaseClient } from '@/lib/supabase'
import {
  acceptFor,
  checkFile,
  formatFileSize,
  maxFileSizeLabel,
  readDocumentVersion,
  uploadProtocolFile,
  type FileProblem,
} from './protocolFiles'
import { documentLabels, multiFileTypes, type DocumentType } from './protocolText'

type FileUploaderProps = {
  protocolId: string
  documentType: DocumentType
  documentId?: string
  label: string
  onSaved: () => Promise<void>
  variant?: 'link' | 'dropzone'
}

type Phase = 'idle' | 'uploading' | 'reading' | 'review' | 'saving'

const fieldClass =
  'h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

function FileUploader({ protocolId, documentType, documentId, label, onSaved, variant = 'link' }: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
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
  const [problem, setProblem] = useState<FileProblem | null>(null)
  const [dragging, setDragging] = useState(false)
  const needsTitle = multiFileTypes.includes(documentType) && !documentId
  const inputId = `${protocolId}-${documentType}-${documentId ?? 'new'}`
  const actionLabel = documentId ? 'Replace file' : 'Upload file'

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
    setMessage(null)
  }

  const chooseFile = async (file: File | undefined) => {
    if (!file) return
    const issue = checkFile(documentType, file)
    if (issue) {
      setProblem(issue)
      return
    }
    setMessage(null)
    setFileName(file.name)
    setFileSize(file.size)
    setProgress(0)
    setPhase('uploading')
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const uploadedPath = await uploadProtocolFile(protocolId, file, setProgress, controller.signal)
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
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setProblem({ kind: 'type', message: error instanceof Error ? error.message : 'Unable to upload the file.' })
      }
    } finally {
      abortRef.current = null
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
      if (error) throw new Error(error.message)
      reset()
      await onSaved()
    } catch (error) {
      setPhase('review')
      setFieldError(error instanceof Error ? error.message : 'Unable to save the file.')
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    void chooseFile(event.dataTransfer.files[0])
  }

  const hiddenInput = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept={acceptFor(documentType)}
      onChange={(event) => {
        void chooseFile(event.target.files?.[0])
        event.target.value = ''
      }}
      className="sr-only"
    />
  )

  const uploadingBytes = (fraction: number) => formatFileSize(Math.round(fileSize * fraction))

  return (
    <>
      {variant === 'dropzone' ? (
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex items-center gap-4 rounded-xl border border-dashed px-6 py-5 ${dragging ? 'border-brand bg-brand-50' : 'border-gray-300 bg-white'}`}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand">
            <Icon noobserver icon="mdi:tray-arrow-up" className="text-2xl" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">
              Drag and drop files here, or{' '}
              <label htmlFor={inputId} className="cursor-pointer text-brand hover:underline focus-within:underline">
                browse
                {hiddenInput}
              </label>
            </p>
            <p className="text-sm text-gray-500">PDF or DOCX, up to {maxFileSizeLabel} each</p>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-1 text-sm font-bold text-brand hover:underline focus-within:outline-2 focus-within:outline-brand xl:min-h-0"
        >
          {!documentId && <Icon noobserver icon="mdi:tray-arrow-up" className="text-base" />}
          {label}
          {hiddenInput}
        </label>
      )}

      <ConfirmDialog
        open={phase === 'uploading' || phase === 'reading'}
        onOpenChange={(open) => {
          if (!open && phase === 'uploading') abortRef.current?.abort()
        }}
        title="Uploading file"
        confirmLabel=""
        hideConfirm
        cancelLabel="Cancel Upload"
        hideCancel={phase === 'reading'}
      >
        <div aria-live="polite">
          <p className="break-all text-sm text-gray-900">
            {fileName} · {uploadingBytes(progress)} of {formatFileSize(fileSize)}
          </p>
          <div
            role="progressbar"
            aria-label={`Uploading ${fileName}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100"
          >
            <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          {phase === 'reading' && <p className="mt-2 text-sm text-gray-600">Uploaded. Reading the version and date from the footer…</p>}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={phase === 'review' || phase === 'saving'}
        onOpenChange={(open) => {
          if (!open) reset()
        }}
        title={actionLabel === 'Replace file' ? 'Replace file' : 'Upload file'}
        description={`${documentLabels[documentType]} (${documentType === 'proof_of_payment' ? 'PDF, JPG or PNG' : 'PDF or DOCX'}, up to ${maxFileSizeLabel}). The version number and date must appear in each page footer.`}
        confirmLabel="Upload"
        busy={phase === 'saving'}
        onConfirm={() => void save()}
      >
        <div className="space-y-3">
          <div>
            <label htmlFor={`${inputId}-file`} className="mb-1.5 block text-sm text-gray-800">
              File <span className="text-brand" aria-hidden="true">*</span>
            </label>
            <input id={`${inputId}-file`} readOnly value={`${fileName} (${formatFileSize(fileSize)})`} className={`${fieldClass} bg-gray-50 text-gray-700`} />
          </div>
          {needsTitle && (
            <div>
              <label htmlFor={`${inputId}-title`} className="mb-1.5 block text-sm text-gray-800">
                File name to show <span className="text-brand" aria-hidden="true">*</span>
              </label>
              <input id={`${inputId}-title`} value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass} />
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${inputId}-version`} className="mb-1.5 block text-sm text-gray-800">Version number</label>
              <input
                id={`${inputId}-version`}
                value={version}
                onChange={(event) => setVersion(event.target.value)}
                placeholder="1.0"
                aria-invalid={Boolean(fieldError)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor={`${inputId}-date`} className="mb-1.5 block text-sm text-gray-800">Version date</label>
              <input
                id={`${inputId}-date`}
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                aria-invalid={Boolean(fieldError)}
                className={fieldClass}
              />
            </div>
          </div>
          {parsed && <p className="text-sm text-gray-600">Version and date were read from the file. Check them before uploading.</p>}
          {message && <Notice tone="warning">{message}</Notice>}
          {fieldError && <p role="alert" className="text-sm text-danger">{fieldError}</p>}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={problem !== null}
        onOpenChange={(open) => {
          if (!open) setProblem(null)
        }}
        title="File could not be uploaded"
        confirmLabel="Choose another file"
        hideCancel
        onConfirm={() => {
          setProblem(null)
          window.setTimeout(() => inputRef.current?.click(), 0)
        }}
      >
        <p role="alert" className="rounded-sm border border-danger px-3 py-2 text-sm text-gray-900">{problem?.message}</p>
        <p className="text-sm text-gray-800">
          {problem?.kind === 'size' ? 'Compress the file or split it into parts, then upload again.' : 'Choose a file in an accepted format, then upload again.'}
        </p>
      </ConfirmDialog>
    </>
  )
}

export default FileUploader
