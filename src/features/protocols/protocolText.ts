import type { Database } from '@/lib/supabase.types'

export type ProtocolStatus = Database['public']['Enums']['protocol_status']
export type DocumentType = Database['public']['Enums']['document_type']
export type ScreeningCondition = Database['public']['Enums']['screening_condition']
export type Protocol = Database['public']['Tables']['protocols']['Row']
export type DocumentRow = Database['public']['Tables']['documents']['Row']
export type DocumentVersion = Database['public']['Tables']['document_versions']['Row']
export type DocumentWithVersions = DocumentRow & { document_versions: DocumentVersion[] }
export type StatusHistoryEntry = Database['public']['Tables']['protocol_status_history']['Row']
export type Requirement = Database['public']['Functions']['get_protocol_requirements']['Returns'][number]

export const statusLabels: Record<ProtocolStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  returned_incomplete: 'Returned as incomplete',
  for_classification: 'Completeness confirmed',
  returned_for_clarification: 'Returned for clarification',
  under_review: 'Under review',
  exempt: 'Exempt from review',
  for_modification: 'For modification',
  resubmitted: 'Resubmitted',
  approved: 'Approved',
  disapproved: 'Disapproved',
  under_appeal: 'Under appeal',
  closed: 'Closed',
  archived: 'Inactive, archived',
}

export const statusTones: Record<ProtocolStatus, string> = {
  draft: 'border-gray-200 bg-gray-100 text-gray-700',
  submitted: 'border-blue-200 bg-blue-50 text-blue-800',
  returned_incomplete: 'border-red-200 bg-red-50 text-red-700',
  for_classification: 'border-green-200 bg-green-50 text-green-800',
  returned_for_clarification: 'border-amber-200 bg-amber-50 text-amber-800',
  under_review: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  exempt: 'border-green-200 bg-green-50 text-green-800',
  for_modification: 'border-amber-200 bg-amber-50 text-amber-800',
  resubmitted: 'border-blue-200 bg-blue-50 text-blue-800',
  approved: 'border-green-200 bg-green-50 text-green-800',
  disapproved: 'border-red-200 bg-red-50 text-red-700',
  under_appeal: 'border-amber-200 bg-amber-50 text-amber-800',
  closed: 'border-gray-200 bg-gray-100 text-gray-700',
  archived: 'border-gray-200 bg-gray-100 text-gray-700',
}

export const nextStepLabels: Record<ProtocolStatus, string> = {
  draft: 'Finish the details and upload the required files',
  submitted: 'The IRB Secretariat checks the files and the proof of payment',
  returned_incomplete: 'Upload the missing files, then submit again',
  for_classification: 'The Chairperson or the Secretariat sets the review type',
  returned_for_clarification: 'Respond to the clarification request',
  under_review: 'Review is in progress',
  exempt: 'No further review is needed',
  for_modification: 'Upload revised files and your response',
  resubmitted: 'The Secretariat checks your resubmission',
  approved: 'Approved. Follow the clearance period',
  disapproved: 'Disapproved. You may appeal',
  under_appeal: 'The appeal is being reviewed',
  closed: 'Closed',
  archived: 'Inactive and archived',
}

export const progressGroups = {
  draft: ['draft'],
  inProgress: ['submitted', 'returned_incomplete', 'for_classification', 'returned_for_clarification', 'under_review', 'for_modification', 'resubmitted', 'under_appeal'],
  approved: ['approved', 'exempt'],
  closed: ['closed', 'archived', 'disapproved'],
} as const satisfies Record<string, ProtocolStatus[]>

export const figmaStages: Array<{ label: string; statuses: ProtocolStatus[] }> = [
  { label: 'Submitted', statuses: ['submitted', 'returned_incomplete'] },
  { label: 'Completeness confirmed', statuses: ['for_classification'] },
  { label: 'Classified', statuses: ['returned_for_clarification'] },
  { label: 'Under review', statuses: ['under_review'] },
  { label: 'Decision', statuses: ['exempt', 'for_modification', 'disapproved', 'under_appeal'] },
  { label: 'Compliance review', statuses: ['resubmitted'] },
  { label: 'Approval', statuses: ['approved', 'closed', 'archived'] },
]

export const editableStatuses: ProtocolStatus[] = ['draft', 'returned_incomplete', 'returned_for_clarification', 'for_modification']

export const documentLabels: Record<DocumentType, string> = {
  application_form: 'Registration and Application Form (FM-AAC-IRB-2013)',
  protocol_assessment_pi: 'Protocol Assessment Form, PI part (FM-AAC-IRB-2028)',
  icf_assessment_pi: 'Informed Consent Assessment Form (FM-AAC-IRB-2029)',
  study_protocol: 'Study protocol',
  research_instruments: 'Data collection forms and research instruments',
  workflow_diagram: 'Diagrammatic workflow',
  team_cvs: 'CV of the PI and study team members',
  proof_of_payment: 'Proof of payment or approved waiver',
  informed_consent_english: 'Informed consent form (English)',
  informed_consent_local: 'Informed consent form (local language)',
  assent_form: 'Assent form',
  parental_consent: 'Parental consent form',
  privacy_documentation: 'Privacy documentation',
  incentive_documentation: 'Incentive documentation',
  modification_response: 'Response to required modifications',
  other: 'Other document',
}

export const multiFileTypes: DocumentType[] = ['research_instruments', 'team_cvs', 'other']

export const screeningQuestions: Array<{ condition: ScreeningCondition; question: string }> = [
  { condition: 'human_participants', question: 'Does the study involve human participants?' },
  { condition: 'minors', question: 'Does the study involve minors (below 18 years old)?' },
  { condition: 'personal_data', question: 'Will the study collect personal data of participants?' },
  { condition: 'incentives', question: 'Will participants receive incentives or compensation?' },
  { condition: 'vulnerable_population', question: 'Does the study involve a vulnerable population?' },
]

export const screeningHints: Partial<Record<ScreeningCondition, string>> = {
  human_participants: 'Informed consent forms in English and the local language will be required.',
  minors: 'An assent form and a parental consent form will be required.',
  personal_data: 'Privacy documentation will be required.',
  vulnerable_population: 'Taken into account during classification and reviewer assignment.',
}

export function formatDate(value: string | null) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(value))
}

export function formatDateTime(value: string | null) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(new Date(value))
}

export function latestVersion(document: DocumentWithVersions) {
  return [...document.document_versions].sort((left, right) => right.version_number - left.version_number)[0] ?? null
}

export function stageIndexOf(status: ProtocolStatus, reviewType?: Protocol['review_type']) {
  if (status === 'for_classification' && reviewType) return 2
  return figmaStages.findIndex((item) => item.statuses.includes(status))
}

export function progressLabel(protocol: Pick<Protocol, 'status' | 'draft_step'> & { review_type?: Protocol['review_type'] }) {
  if (protocol.status === 'draft') {
    return protocol.draft_step === 2 ? 'Step 2 of 2 · Required files' : 'Step 1 of 2 · Protocol details'
  }
  const stage = stageIndexOf(protocol.status, protocol.review_type)
  return stage >= 0 ? `Stage ${stage + 1} of ${figmaStages.length} · ${figmaStages[stage].label}` : ''
}

export function editorPath(basePath: string, protocol: Pick<Protocol, 'id' | 'status' | 'draft_step'>) {
  return `${basePath}/new-protocol/${protocol.id}${protocol.draft_step === 2 ? '?step=files' : ''}`
}

export function listSectionFor(roleKey: string) {
  return roleKey === 'co-investigator' ? 'assigned-protocols' : 'my-protocols'
}

export function protocolLoadMessage(error: { code?: string; message: string }) {
  return error.code === 'PGRST116' || error.code === '22P02'
    ? 'This protocol does not exist, or your account does not have access to it.'
    : error.message
}
