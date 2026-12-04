import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { Notice } from '@/components/FormStates'
import FileChecklist from '@/features/protocols/FileChecklist'
import RequirementsPanel from '@/features/protocols/RequirementsPanel'
import SubmissionStepper from '@/features/protocols/SubmissionStepper'
import { maxFileSizeLabel } from '@/features/protocols/protocolFiles'
import type { DocumentWithVersions, Protocol, Requirement, ScreeningCondition } from '@/features/protocols/protocolText'

type ProtocolFilesStepProps = {
  protocol: Protocol
  answers: Partial<Record<ScreeningCondition, boolean>>
  documents: DocumentWithVersions[]
  requirements: Requirement[]
  isExternal: boolean
  canSubmit: boolean
  submitting: boolean
  backPath: string
  returnedNote: string | null | undefined
  errorMessage: string | null
  onBack: () => void
  onSubmit: () => void
  onSaveDraft: () => void
  onSaved: () => Promise<void>
  onStepSelect: (step: 1 | 2) => void
}

function ProtocolFilesStep({
  protocol,
  answers,
  documents,
  requirements,
  isExternal,
  canSubmit,
  submitting,
  backPath,
  returnedNote,
  errorMessage,
  onBack,
  onSubmit,
  onSaveDraft,
  onSaved,
  onStepSelect,
}: ProtocolFilesStepProps) {
  const submitButton = canSubmit ? (
    <button
      type="button"
      onClick={onSubmit}
      disabled={submitting}
      className="inline-flex h-10 items-center justify-center rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
    >
      {submitting ? 'Submitting…' : 'Submit protocol'}
    </button>
  ) : null

  const rules = [
    `PDF or DOCX only, up to ${maxFileSizeLabel} per file.${isExternal ? ' Proof of payment may also be a JPG or PNG.' : ''}`,
    'Each page footer shows the version number and date, for example Version 1, 20 Oct 2026.',
    'A replaced file is kept as an earlier version.',
    'The protocol cannot be submitted until every required file is present.',
  ]

  return (
    <div className="mx-auto max-w-360 space-y-6 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
            <Link to={backPath} className="hover:text-brand hover:underline">My protocols</Link>
            <Icon noobserver icon="mdi:chevron-right" className="text-base" />
            <span className="text-gray-700">New submission</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">New protocol submission</h1>
          <p className="mt-2 text-sm text-gray-600">Step 2 of 2. Upload each required file. The list below was built from your screening answers.</p>
        </div>
        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50"
        >
          Save draft
        </button>
      </header>

      <SubmissionStepper step={2} canOpenFiles onSelect={onStepSelect} />

      {returnedNote && <Notice tone="error" title="Returned as incomplete by the IRB Secretariat">{returnedNote}</Notice>}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_365px]">
        <div id="file-checklist" className="order-2 min-w-0 xl:order-1">
          <FileChecklist protocolId={protocol.id} documents={documents} requirements={requirements} answers={answers} onSaved={onSaved} />
        </div>
        <div className="order-1 space-y-6 xl:order-2">
          <RequirementsPanel requirements={requirements} variant="summary" action={submitButton} />
          {!canSubmit && <Notice tone="info">You can edit details and upload files as a Co-Investigator. Only the Principal Investigator can submit this protocol.</Notice>}
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Upload rules</h2>
            <ul className="mt-3 space-y-3">
              {rules.map((rule) => (
                <li key={rule} className="flex items-start gap-2.5 text-sm leading-5 text-gray-700">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gray-300" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-info-bg px-4 py-3.5 text-sm leading-5 text-gray-700">
            <Icon noobserver icon="mdi:information-outline" className="mt-0.5 shrink-0 text-xl text-info" />
            <div>
              <p className="font-bold text-info">After you submit</p>
              <p className="mt-1">You will receive an acknowledgement. The protocol code is assigned by the IRB Secretariat when the submission is logged.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50"
        >
          <Icon noobserver icon="mdi:chevron-left" className="text-lg" />
          Back to details
        </button>
        {submitButton}
      </div>
    </div>
  )
}

export default ProtocolFilesStep
