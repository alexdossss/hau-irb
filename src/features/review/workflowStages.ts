import { useCallback, useEffect, useState } from 'react'
import { statusLabels, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'
import { hasReviewPair, type MemberType, type ReviewType } from './reviewApi'

export type TimelineRow = Database['public']['Functions']['get_review_timelines']['Returns'][number]

export type StaffProtocol = {
  id: string
  protocol_code: string | null
  study_title: string
  status: ProtocolStatus
  review_type: ReviewType | null
  submitted_at: string | null
  updated_at: string
  resubmission_logged_at: string | null
  proponent: { full_name: string; external_institution: string | null } | null
  handler: { full_name: string } | null
  reviewer_assignments: Array<{ accepted: boolean | null; assignment_role: string; review_round: number; assignee: { member_types: MemberType[] } | null; reviews: Array<{ submitted_at: string | null }> }>
  decisions: Array<{ final_decision: string; approval_expiry_date: string | null; decided_at: string }>
}

export type Party = 'secretariat' | 'chairperson' | 'reviewers' | 'pi' | 'none'

export type NextStep = {
  key: string
  label: string
  party: Party
  partyLabel: string
  tone: string
  order: number
  secretariatPath?: string
  chairPath?: string
}

const secretariatBase = dashboardRolePaths['irb-secretariat']
const chairBase = dashboardRolePaths['irb-chairperson']

function reviewsIn(protocol: StaffProtocol) {
  const round = Math.max(1, ...protocol.reviewer_assignments.map((assignment) => assignment.review_round))
  const active = protocol.reviewer_assignments.filter(
    (assignment) => assignment.review_round === round && assignment.assignment_role === 'primary_reviewer' && assignment.accepted !== false,
  )
  return active.length > 0 && active.every((assignment) => assignment.reviews.some((review) => review.submitted_at))
}

export function nextStepOf(protocol: StaffProtocol): NextStep {
  const id = protocol.id
  switch (protocol.status) {
    case 'submitted':
      return { key: 'completeness', label: 'New submission: check completeness', party: 'secretariat', partyLabel: 'Completeness check: Secretariat', tone: 'text-blue-700', order: 1, secretariatPath: `${secretariatBase}/completeness/${id}` }
    case 'resubmitted':
      return protocol.resubmission_logged_at
        ? { key: 'compliance', label: 'Resubmission logged: compliance review', party: 'chairperson', partyLabel: 'Compliance review: Chairperson and/or original reviewers', tone: 'text-amber-700', order: 4, chairPath: `${chairBase}/decisions/${id}` }
        : { key: 'resubmission', label: 'Resubmission received: check and log', party: 'secretariat', partyLabel: 'Resubmission check: Secretariat', tone: 'text-amber-700', order: 2, secretariatPath: `${secretariatBase}/resubmissions/${id}` }
    case 'for_classification':
      return protocol.review_type
        ? { key: 'assignment', label: `Classified: ${protocol.review_type === 'full_board' ? 'Full review' : 'Expedited'}`, party: 'chairperson', partyLabel: 'Reviewer assignment: Chairperson', tone: 'text-violet-700', order: 5, chairPath: `${chairBase}/reviewer-assignment/${id}` }
        : { key: 'classification', label: 'Completeness confirmed: awaiting classification', party: 'chairperson', partyLabel: 'Classification: Chairperson or Secretariat', tone: 'text-green-700', order: 3, secretariatPath: `${secretariatBase}/classification/${id}`, chairPath: `${chairBase}/classification/${id}` }
    case 'under_review':
      if (!hasReviewPair(protocol.reviewer_assignments, false)) {
        return { key: 'assignment', label: 'Replacement reviewer needed', party: 'chairperson', partyLabel: 'Reviewer assignment: Chairperson', tone: 'text-amber-700', order: 5, chairPath: `${chairBase}/reviewer-assignment/${id}` }
      }
      if (protocol.review_type === 'expedited' && reviewsIn(protocol)) {
        return { key: 'decision', label: 'Reviews submitted: awaiting decision', party: 'chairperson', partyLabel: 'Decision: Chairperson', tone: 'text-blue-700', order: 6, chairPath: `${chairBase}/decisions/${id}` }
      }
      return { key: 'review', label: protocol.review_type === 'full_board' ? 'Under full review' : 'Under review', party: 'reviewers', partyLabel: 'Primary reviewers', tone: 'text-blue-700', order: 7, chairPath: `${chairBase}/reviewer-assignment/${id}` }
    case 'returned_incomplete':
      return { key: 'pi', label: 'Returned incomplete: waiting for the PI', party: 'pi', partyLabel: 'Principal Investigator', tone: 'text-gray-600', order: 8 }
    case 'returned_for_clarification':
      return { key: 'pi', label: 'Clarification requested: waiting for the PI', party: 'pi', partyLabel: 'Principal Investigator', tone: 'text-gray-600', order: 8, secretariatPath: `${secretariatBase}/classification/${id}` }
    case 'for_modification':
      return { key: 'pi', label: 'Modification requested: waiting for the PI', party: 'pi', partyLabel: 'Principal Investigator', tone: 'text-gray-600', order: 8 }
    case 'approved':
      return { key: 'done', label: 'Approved', party: 'none', partyLabel: '—', tone: 'text-green-700', order: 9 }
    case 'exempt':
      return { key: 'done', label: 'Exempt from review', party: 'none', partyLabel: '—', tone: 'text-green-700', order: 9 }
    case 'disapproved':
      return { key: 'done', label: 'Disapproved', party: 'none', partyLabel: '—', tone: 'text-red-700', order: 9 }
    default:
      return { key: 'done', label: statusLabels[protocol.status], party: 'none', partyLabel: '—', tone: 'text-gray-600', order: 9 }
  }
}

const selectColumns =
  'id, protocol_code, study_title, status, review_type, submitted_at, updated_at, resubmission_logged_at, proponent:users!protocols_pi_user_id_fkey(full_name, external_institution), handler:users!protocols_handled_by_fkey(full_name), reviewer_assignments(accepted, assignment_role, review_round, assignee:users!reviewer_assignments_assignee_user_id_fkey(member_types), reviews(submitted_at)), decisions(final_decision, approval_expiry_date, decided_at)'

export function useStaffOverview() {
  const [protocols, setProtocols] = useState<StaffProtocol[]>([])
  const [timelines, setTimelines] = useState<Map<string, TimelineRow>>(new Map())
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    setLoading(true)
    try {
      const [protocolResult, timelineResult] = await Promise.all([
        client.from('protocols').select(selectColumns).neq('status', 'draft').order('updated_at', { ascending: false }),
        client.rpc('get_review_timelines'),
      ])
      if (protocolResult.error) throw new Error(protocolResult.error.message)
      if (timelineResult.error) throw new Error(timelineResult.error.message)
      setProtocols(protocolResult.data as unknown as StaffProtocol[])
      setTimelines(new Map(timelineResult.data.map((row) => [row.protocol_id, row])))
      setErrorMessage(null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load protocols.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  return { protocols, timelines, loading, errorMessage, reload: load }
}

export function latestApproval(protocol: StaffProtocol) {
  return [...protocol.decisions].sort((left, right) => right.decided_at.localeCompare(left.decided_at)).find((decision) => decision.final_decision === 'approval') ?? null
}
