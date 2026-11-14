import type { ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import FileUploader from './FileUploader'
import {
  documentLabels,
  formatDate,
  latestVersion,
  multiFileTypes,
  type DocumentType,
  type DocumentWithVersions,
  type Requirement,
  type ScreeningCondition,
} from './protocolText'

type Answers = Partial<Record<ScreeningCondition, boolean>>

type FileChecklistProps = {
  protocolId: string
  documents: DocumentWithVersions[]
  requirements: Requirement[]
  answers: Answers
  onSaved: () => Promise<void>
}

const basicTypes: DocumentType[] = [
  'application_form',
  'protocol_assessment_pi',
  'icf_assessment_pi',
  'study_protocol',
  'research_instruments',
  'workflow_diagram',
  'team_cvs',
  'proof_of_payment',
]

const studyTypes: Array<{ type: DocumentType; condition: ScreeningCondition; reason: string }> = [
  { type: 'informed_consent_english', condition: 'human_participants', reason: 'human participants' },
  { type: 'informed_consent_local', condition: 'human_participants', reason: 'human participants' },
  { type: 'assent_form', condition: 'minors', reason: 'minors' },
  { type: 'parental_consent', condition: 'minors', reason: 'minors' },
  { type: 'privacy_documentation', condition: 'personal_data', reason: 'personal data' },
  { type: 'incentive_documentation', condition: 'incentives', reason: 'incentives' },
]

function Section({ title, description, count, children }: { title: string; description: string; count?: { present: number; required: number }; children: ReactNode }) {
  const complete = count ? count.present >= count.required : false
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-6 text-gray-900">{title}</h2>
        {count && (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              complete ? 'border-success/30 bg-success-bg text-success' : 'border-amber-200 bg-warning-bg text-warning'
            }`}
          >
            {count.present} of {count.required}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
      <ul className="mt-4 divide-y divide-gray-100">{children}</ul>
    </section>
  )
}

type RowProps = {
  protocolId: string
  type: DocumentType
  documents: DocumentWithVersions[]
  required: boolean
  note: string | null
  onSaved: () => Promise<void>
}

function Row({ protocolId, type, documents, required, note, onSaved }: RowProps) {
  const multi = multiFileTypes.includes(type)
  const present = documents.length > 0
  const inactive = !required && !present

  return (
    <li className="py-3">
      {(present ? documents : [null]).map((document, index) => {
        const latest = document ? latestVersion(document) : null
        const detail = latest
          ? `${latest.file_name}${latest.footer_version ? ` · Version ${latest.footer_version}` : ''}${latest.footer_date ? `, ${formatDate(latest.footer_date)}` : ''}`
          : note
        return (
          <div key={document?.id ?? 'empty'} className={`flex items-start gap-3 ${index > 0 ? 'mt-3' : ''}`}>
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
              {present ? (
                <Icon noobserver icon="mdi:check-circle" className="text-2xl text-success" />
              ) : inactive ? (
                <Icon noobserver icon="mdi:minus-circle" className="text-2xl text-gray-300" />
              ) : (
                <Icon noobserver icon="mdi:circle-outline" className="text-2xl text-gray-300" />
              )}
              <span className="sr-only">{present ? 'Present' : inactive ? 'Not required' : 'Missing'}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm ${inactive ? 'text-gray-500' : 'text-gray-900'}`}>
                {documentLabels[type]}
                {multi && document?.title && latest && !latest.file_name.startsWith(document.title) ? <span className="text-gray-500"> · {document.title}</span> : null}
              </p>
              {detail && <p className="break-all text-sm text-gray-500 sm:break-normal">{detail}</p>}
            </div>
            {!inactive && (
              <div className="shrink-0">
                <FileUploader
                  protocolId={protocolId}
                  documentType={type}
                  documentId={document?.id}
                  label={present ? 'Replace' : 'Upload'}
                  onSaved={onSaved}
                />
              </div>
            )}
          </div>
        )
      })}
      {multi && present && type !== 'other' && (
        <div className="mt-2 pl-9">
          <FileUploader protocolId={protocolId} documentType={type} label="Add another file" onSaved={onSaved} />
        </div>
      )}
    </li>
  )
}

function FileChecklist({ protocolId, documents, requirements, answers, onSaved }: FileChecklistProps) {
  const requiredTypes = new Set(requirements.filter((item) => item.is_required).map((item) => item.document_type))
  const documentsOf = (type: DocumentType) => documents.filter((document) => document.document_type === type && document.document_versions.length > 0)
  const countOf = (types: DocumentType[]) => {
    const required = types.filter((type) => requiredTypes.has(type))
    return { required: required.length, present: required.filter((type) => documentsOf(type).length > 0).length }
  }

  const basicVisible = basicTypes.filter((type) => requiredTypes.has(type) || documentsOf(type).length > 0)
  const studyVisible = studyTypes
  const otherType: DocumentType = 'other'

  return (
    <div className="space-y-6">
      <Section title="Basic documents" description="Required for every protocol" count={countOf(basicVisible)}>
        {basicVisible.map((type) => (
          <Row key={type} protocolId={protocolId} type={type} documents={documentsOf(type)} required note={null} onSaved={onSaved} />
        ))}
      </Section>

      <Section title="Study-specific documents" description="Required because of your screening answers" count={countOf(studyVisible.map((item) => item.type))}>
        {studyVisible.map(({ type, condition, reason }) => {
          const required = requiredTypes.has(type)
          const answered = answers[condition]
          const note = required
            ? `Required: ${condition === 'human_participants' ? reason : `you answered Yes to ${reason}`}`
            : `Not required: you answered ${answered === undefined ? 'No' : answered ? 'Yes' : 'No'} to ${reason}`
          return <Row key={type} protocolId={protocolId} type={type} documents={documentsOf(type)} required={required} note={note} onSaved={onSaved} />
        })}
      </Section>

      <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
        <h2 className="text-lg font-bold leading-6 text-gray-900">Other documents</h2>
        <p className="mt-1 text-sm text-gray-500">Upload only if they apply to your study. For example, recruitment materials or a declaration of conflict of interest.</p>
        <ul className="mt-2 divide-y divide-gray-100">
          {documentsOf(otherType).length > 0 && (
            <Row protocolId={protocolId} type={otherType} documents={documentsOf(otherType)} required={false} note={null} onSaved={onSaved} />
          )}
        </ul>
        <div className="mt-4">
          <FileUploader protocolId={protocolId} documentType={otherType} label="Add another file" onSaved={onSaved} variant="dropzone" />
        </div>
      </section>
    </div>
  )
}

export default FileChecklist
