import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

export type ClassificationOutcome = Database['public']['Enums']['classification_outcome']
export type ReviewType = Database['public']['Enums']['review_type']
export type MemberType = Database['public']['Enums']['member_type']
export type Classification = Database['public']['Tables']['protocol_classifications']['Row']
export type Assessor = Database['public']['Functions']['get_classification_assessors']['Returns'][number]
export type PoolMember = Database['public']['Functions']['get_reviewer_pool']['Returns'][number]
export type ReviewerAssignment = Database['public']['Tables']['reviewer_assignments']['Row']

export const outcomeOptions: Array<{ value: ClassificationOutcome; label: string; description: string }> = [
  {
    value: 'exempt',
    label: 'Exempt from review',
    description: 'Does not involve human participants. May also cover minimal-risk studies using publicly available data.',
  },
  {
    value: 'expedited',
    label: 'Expedited review',
    description: 'No more than minimal risk and no vulnerable groups. A scientist and a non-scientist review.',
  },
  {
    value: 'full_board',
    label: 'Full review',
    description: 'More than minimal risk or vulnerability issues, such as children or cognitive impairment.',
  },
  {
    value: 'return_for_clarification',
    label: 'Return for clarification',
    description: 'The submission needs clarification before it can be classified.',
  },
]

export const outcomeLabels: Record<ClassificationOutcome, string> = {
  exempt: 'Exempt from review',
  expedited: 'Expedited review',
  full_board: 'Full review',
  return_for_clarification: 'Return for clarification',
}

export const reviewTypeLabels: Record<ReviewType, string> = {
  exempt: 'Exempt',
  expedited: 'Expedited',
  full_board: 'Full review',
}

export const reviewTypeTones: Record<ReviewType, string> = {
  exempt: 'border-green-200 bg-green-50 text-green-800',
  expedited: 'border-violet-200 bg-violet-50 text-violet-800',
  full_board: 'border-blue-200 bg-blue-50 text-blue-800',
}

export const roleLabels: Record<string, string> = {
  'irb-reviewer': 'IRB Board Member',
  'irb-secretariat': 'IRB Secretariat',
  'irb-chairperson': 'IRB Chairperson',
  'independent-consultant': 'Independent Consultant',
  'system-admin': 'System Administrator',
}

export const memberTypeLabels: Record<MemberType, string> = {
  scientist: 'Scientist',
  non_scientist: 'Non-scientist',
  non_affiliated: 'non-affiliated',
  alternate: 'alternate',
  member_secretary: 'Member-Secretary',
}

export function disciplineOf(types: MemberType[] | null | undefined) {
  if (types?.includes('scientist')) return 'scientist'
  if (types?.includes('non_scientist')) return 'non_scientist'
  return null
}

type PairAssignment = {
  assignment_role: string
  accepted: boolean | null
  assignee: { member_types: MemberType[]; account_status?: string } | null
  reviews: Array<{ submitted_at: string | null }>
}

export function hasReviewPair(assignments: PairAssignment[], submittedOnly: boolean) {
  const counted = assignments
    .filter((assignment) => assignment.assignment_role === 'primary_reviewer')
    .filter((assignment) => assignment.reviews.some((review) => review.submitted_at) || (!submittedOnly && assignment.accepted !== false && assignment.assignee?.account_status !== 'deactivated'))
    .map((assignment) => disciplineOf(assignment.assignee?.member_types))
  return counted.includes('scientist') && counted.includes('non_scientist')
}

export function assignmentStatusOf(assignment: Pick<ReviewerAssignment, 'accepted' | 'withdrawn_at'>) {
  if (assignment.withdrawn_at) return 'withdrawn'
  return assignment.accepted === null ? 'pending' : assignment.accepted ? 'accepted' : 'declined'
}

export const assignmentStatusLabels: Record<string, string> = {
  pending: 'Waiting for answer',
  accepted: 'Accepted',
  declined: 'Declined',
  withdrawn: 'Withdrawn by the Chairperson',
}

export const assignmentStatusTones: Record<string, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  accepted: 'border-green-200 bg-green-50 text-green-800',
  declined: 'border-red-200 bg-red-50 text-red-700',
  withdrawn: 'border-gray-200 bg-gray-100 text-gray-700',
}

function manilaToday() {
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }))
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

export function isWorkingDay(date: string) {
  const weekday = new Date(`${date}T00:00:00`).getDay()
  return weekday !== 0 && weekday !== 6
}

export function latestReviewDeadline() {
  let date = manilaToday()
  let counted = 0
  while (counted < 10) {
    date = addDays(date, 1)
    if (isWorkingDay(date)) counted += 1
  }
  return date
}

export function defaultDueDate() {
  return latestReviewDeadline()
}

export function reviewDeadlineProblem(date: string) {
  if (!date) return 'Choose the review deadline.'
  if (date <= manilaToday()) return 'The review deadline must be after today.'
  if (!isWorkingDay(date)) return 'The review deadline must be a working day, Monday to Friday.'
  if (date > latestReviewDeadline()) return 'The review deadline can be at most 10 working days from today.'
  return null
}

export type Recommendation = Database['public']['Enums']['review_recommendation']
export type ReviewerDiscipline = Database['public']['Enums']['reviewer_classification']
export type Review = Database['public']['Tables']['reviews']['Row']
export type Decision = Database['public']['Tables']['decisions']['Row']
export type ModificationRequest = Database['public']['Tables']['modification_requests']['Row']
export type ConflictDeclaration = Database['public']['Tables']['coi_declarations']['Row']

export const protocolFormCode = 'FM-AAC-IRB-2028'
export const consentFormCode = 'FM-AAC-IRB-2029'
export const consultantFormCode = 'CONSULTANT-OPINION'

export type ProtocolRating = 'adequate' | 'revise' | 'na'
export type ConsentAnswer = 'yes' | 'no' | 'na'
export type ProtocolFormAnswers = Record<string, { rating?: ProtocolRating; comment?: string }>
export type ConsentFormAnswers = Record<string, { answer?: ConsentAnswer; location?: string; comment?: string }>

export const protocolFormSections: Array<{ title: string; items: Array<{ key: string; label: string }> }> = [
  {
    title: 'Assessment of scientific soundness',
    items: [
      { key: 'title', label: '1. Title of the study' },
      { key: 'investigators', label: '2. Investigators/researchers' },
      { key: 'significance', label: '3. Significance of the study' },
      { key: 'literature_review', label: '4. Literature review' },
      { key: 'objectives', label: '5. Objectives of the study' },
      { key: 'methodology', label: '6. Methodology and procedures' },
      { key: 'study_population', label: '7. Description of the study population' },
      { key: 'inclusion_exclusion', label: '8. Exclusion/inclusion criteria' },
      { key: 'data_analysis', label: '11. Data analysis' },
    ],
  },
  {
    title: 'Assessment of ethical issues',
    items: [
      { key: 'risks', label: '9a. Anticipated risks and how they will be minimized' },
      { key: 'confidentiality', label: '9b. Confidentiality of data and privacy of participants' },
      { key: 'vulnerability', label: '9c. Vulnerability of the research participants' },
      { key: 'adverse_events', label: '9d. Management of adverse events' },
      { key: 'informed_consent', label: '9e. How informed consent will be obtained' },
      { key: 'conflicts_of_interest', label: '9f. Other potential conflicts of interest' },
      { key: 'withdrawal', label: '9g. Freedom to withdraw without undue consequences' },
      { key: 'compensation', label: '10. Compensation for participants' },
      { key: 'safety', label: '12. Safety information' },
    ],
  },
]

export const consentFormItems: Array<{ key: string; label: string }> = [
  { key: 'investigators', label: 'List of all investigators involved' },
  { key: 'title', label: 'Research title' },
  { key: 'involves_research', label: 'Statement that the study involves research' },
  { key: 'scope', label: 'Introduce study scope' },
  { key: 'participant_count', label: 'Approximate number of participants' },
  { key: 'purpose', label: 'Description of the study purpose' },
  { key: 'eligibility', label: 'Eligibility criteria to participate' },
  { key: 'procedures', label: 'Study procedures and expectation' },
  { key: 'duration', label: 'Expected duration of participation' },
  { key: 'risks', label: 'Foreseeable or potential risks (psychological, physical and emotional)' },
  { key: 'compensation', label: 'Expected or absence of direct monetary compensation' },
  { key: 'community_benefits', label: 'Community sensitivities and expected benefits to the community, society or science' },
  { key: 'confidentiality', label: 'Assurance of confidentiality unless required by law' },
  { key: 'data_handling', label: 'Specimen/data handling, storage and disposal at the end of the study' },
  { key: 'future_use', label: 'Possible future use, and the right to refuse future storage and use' },
  { key: 'right_to_refuse', label: 'Right to refuse, participate or withdraw at any time without harmful consequence' },
  { key: 'commercial_products', label: 'Plans to develop commercial products and any benefit to the participant' },
  { key: 'feedback', label: 'Whether feedback of study findings is provided' },
  { key: 'contact_person', label: 'Person(s) to contact in the study team' },
  { key: 'irb_contact', label: 'Approval by and contact of the HAU-IRB' },
  { key: 'language_versions', label: 'Appropriate language versions' },
  { key: 'certificate_consent', label: 'Certificate of Consent' },
  { key: 'certificate_assent', label: 'Certificate of Assent (for minors)' },
]

export const recommendationLabels: Record<Recommendation, string> = {
  approval: 'Approval',
  minor_modification: 'Minor Modification',
  major_modification: 'Major Modification',
  disapproval: 'Disapproval',
}

export const recommendationTones: Record<Recommendation, string> = {
  approval: 'border-green-200 bg-green-50 text-green-800',
  minor_modification: 'border-amber-200 bg-amber-50 text-amber-800',
  major_modification: 'border-orange-200 bg-orange-50 text-orange-800',
  disapproval: 'border-red-200 bg-red-50 text-red-700',
}

export const recommendationOrder: Recommendation[] = ['approval', 'minor_modification', 'major_modification', 'disapproval']

export const expeditedDecisionOrder: Recommendation[] = ['approval', 'minor_modification', 'disapproval']

export const complianceDecisionLabels: Record<Recommendation, string> = {
  approval: 'Approval',
  minor_modification: 'Further Minor Modifications',
  major_modification: 'Major Modification',
  disapproval: 'Disapproval',
}

export type ReviewReturn = Database['public']['Tables']['review_returns']['Row']
export type ReviewReferral = Database['public']['Tables']['review_referrals']['Row']
export type Workload = Database['public']['Functions']['get_reviewer_workload']['Returns'][number]

export const returnOutcomeLabels: Record<string, string> = {
  revised: 'Revised and resubmitted',
  kept: 'Kept, with explanation',
  referred: 'Closed when the protocol was referred',
}

export const letterLabels: Record<string, string> = {
  'FM-AAC-IRB-2036': 'Approval Letter (FM-AAC-IRB-2036)',
  'FM-AAC-IRB-2037': 'Notification of IRB Decision, Modification (FM-AAC-IRB-2037)',
  'FM-AAC-IRB-2038': 'Notification of IRB Decision, Disapproval (FM-AAC-IRB-2038)',
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00`)
  value.setDate(value.getDate() + days)
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${value.getFullYear()}-${month}-${day}`
}

export function todayInManila() {
  return manilaToday()
}

function failure(error: { message: string }) {
  return new Error(error.message)
}

export async function declareConflict(assignmentId: string, hasConflict: boolean, details: string) {
  const { error } = await requireSupabaseClient().rpc('declare_conflict_of_interest', {
    p_assignment_id: assignmentId,
    p_has_conflict: hasConflict,
    p_details: details || undefined,
  })
  if (error) throw failure(error)
}

export async function saveReviewDraft(
  assignmentId: string,
  formCode: string,
  answers: ProtocolFormAnswers | ConsentFormAnswers,
  discipline?: ReviewerDiscipline | null,
  comments?: string,
  recommendation?: Recommendation | null,
) {
  const { error } = await requireSupabaseClient().rpc('save_review_draft', {
    p_assignment_id: assignmentId,
    p_form_code: formCode,
    p_answers: answers,
    p_reviewer_classification: discipline ?? undefined,
    p_comments: comments || undefined,
    p_recommended_action: recommendation ?? undefined,
  })
  if (error) throw failure(error)
}

export async function submitReview(assignmentId: string) {
  const { error } = await requireSupabaseClient().rpc('submit_review', { p_assignment_id: assignmentId })
  if (error) throw failure(error)
}

export async function saveConsultantOpinion(assignmentId: string, opinion: string, submit: boolean) {
  const { error } = await requireSupabaseClient().rpc('save_consultant_opinion', { p_assignment_id: assignmentId, p_opinion: opinion, p_submit: submit })
  if (error) throw failure(error)
}

export async function issueDecision(
  protocolId: string,
  decision: Recommendation,
  summary: string,
  items: Array<{ section: string; details: string }>,
  approvalStart?: string,
  approvalEnd?: string,
) {
  const { error } = await requireSupabaseClient().rpc('issue_decision', {
    p_protocol_id: protocolId,
    p_decision: decision,
    p_summary: summary,
    p_items: items,
    p_approval_start: approvalStart,
    p_approval_end: approvalEnd,
  })
  if (error) throw failure(error)
}

export async function saveModificationResponses(protocolId: string, responses: Array<{ id: string; response: string }>) {
  const { error } = await requireSupabaseClient().rpc('save_modification_responses', { p_protocol_id: protocolId, p_responses: responses })
  if (error) throw failure(error)
}

export async function resubmitProtocol(protocolId: string) {
  const { error } = await requireSupabaseClient().rpc('resubmit_protocol', { p_protocol_id: protocolId })
  if (error) throw failure(error)
}

export async function reviewResubmission(protocolId: string, complete: boolean, note: string) {
  const { error } = await requireSupabaseClient().rpc('review_resubmission', { p_protocol_id: protocolId, p_complete: complete, p_note: note || undefined })
  if (error) throw failure(error)
}

export async function sendToOriginalReviewers(protocolId: string, dueDate: string) {
  const { error } = await requireSupabaseClient().rpc('send_to_original_reviewers', { p_protocol_id: protocolId, p_due_date: dueDate })
  if (error) throw failure(error)
}

export async function getAssessors(protocolId: string) {
  const { data, error } = await requireSupabaseClient().rpc('get_classification_assessors', { p_protocol_id: protocolId })
  if (error) throw failure(error)
  return data
}

export async function saveClassificationDraft(protocolId: string, outcome: ClassificationOutcome, basis: string, note: string) {
  const { error } = await requireSupabaseClient().rpc('save_classification_draft', {
    p_protocol_id: protocolId,
    p_outcome: outcome,
    p_basis: basis,
    p_clarification_note: note,
  })
  if (error) throw failure(error)
}

export async function referExemptionAssessment(protocolId: string, designeeId: string) {
  const { error } = await requireSupabaseClient().rpc('refer_exemption_assessment', { p_protocol_id: protocolId, p_designee_id: designeeId })
  if (error) throw failure(error)
}

export async function recordClassification(protocolId: string, outcome: ClassificationOutcome, basis: string, note: string, actingRole: string, assessorId?: string) {
  const { error } = await requireSupabaseClient().rpc('record_classification', {
    p_protocol_id: protocolId,
    p_outcome: outcome,
    p_basis: basis,
    p_clarification_note: note || undefined,
    p_assessor_id: assessorId,
    p_acting_role: actingRole,
  })
  if (error) throw failure(error)
}

export async function reopenClassification(protocolId: string, reason: string) {
  const { error } = await requireSupabaseClient().rpc('reopen_classification', { p_protocol_id: protocolId, p_reason: reason })
  if (error) throw failure(error)
}

export async function getReviewerPool(protocolId: string) {
  const { data, error } = await requireSupabaseClient().rpc('get_reviewer_pool', { p_protocol_id: protocolId })
  if (error) throw failure(error)
  return data
}

export async function assignReviewers(protocolId: string, reviewerIds: string[], dueDate: string, consultantId?: string, consultantQuestion?: string) {
  const { error } = await requireSupabaseClient().rpc('assign_reviewers', {
    p_protocol_id: protocolId,
    p_reviewer_ids: reviewerIds,
    p_due_date: dueDate,
    p_consultant_id: consultantId,
    p_consultant_question: consultantQuestion || undefined,
  })
  if (error) throw failure(error)
}

export async function respondToAssignment(assignmentId: string, accept: boolean, reason?: string) {
  const { error } = await requireSupabaseClient().rpc('respond_to_assignment', {
    p_assignment_id: assignmentId,
    p_accept: accept,
    p_reason: reason,
  })
  if (error) throw failure(error)
}

export async function withdrawAssignment(assignmentId: string, reason: string) {
  const { error } = await requireSupabaseClient().rpc('withdraw_assignment', { p_assignment_id: assignmentId, p_reason: reason })
  if (error) throw failure(error)
}

export async function acceptReview(assignmentId: string) {
  const { error } = await requireSupabaseClient().rpc('accept_review', { p_assignment_id: assignmentId })
  if (error) throw failure(error)
}

export async function returnReview(assignmentId: string, reason: string, dueDate: string) {
  const { error } = await requireSupabaseClient().rpc('return_review', { p_assignment_id: assignmentId, p_reason: reason, p_due_date: dueDate })
  if (error) throw failure(error)
}

export async function keepReview(assignmentId: string, explanation: string) {
  const { error } = await requireSupabaseClient().rpc('keep_review', { p_assignment_id: assignmentId, p_explanation: explanation })
  if (error) throw failure(error)
}

export async function referProtocol(protocolId: string, reviewType: ReviewType, reason: string) {
  const { error } = await requireSupabaseClient().rpc('refer_protocol', { p_protocol_id: protocolId, p_review_type: reviewType, p_reason: reason })
  if (error) throw failure(error)
}

export async function sendDelayNotice(protocolId: string, newDueDate?: string, reason?: string) {
  const { error } = await requireSupabaseClient().rpc('send_delay_notice', {
    p_protocol_id: protocolId,
    p_new_due_date: newDueDate || undefined,
    p_reason: reason || undefined,
  })
  if (error) throw failure(error)
}

export async function recordChairReviewer(assignmentId: string) {
  const { error } = await requireSupabaseClient().rpc('record_chair_reviewer', { p_assignment_id: assignmentId })
  if (error) throw failure(error)
}

export async function getWorkload() {
  const { data, error } = await requireSupabaseClient().rpc('get_reviewer_workload')
  if (error) throw failure(error)
  return data
}
