import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

export type InviteStatus = Database['public']['Enums']['group_invite_status']

export type GroupMember = {
  userId: string
  fullName: string
  email: string
  publicAccountId: string
  addedAt: string
  inviteStatus: InviteStatus
  respondedAt: string | null
}

export type FoundAccount = {
  userId: string
  fullName: string
  email: string
  publicAccountId: string
  affiliation: string | null
  isExternal: boolean
  isIrbMember: boolean
}

export type GroupInvitation = {
  protocolId: string
  studyTitle: string
  protocolCode: string | null
  piName: string
  piEmail: string
  invitedAt: string
}

type MemberRow = {
  user_id: string
  added_at: string
  invite_status: InviteStatus
  responded_at: string | null
  member: { full_name: string; email: string; public_account_id: string } | null
}

const declinedVisibleForMs = 24 * 60 * 60 * 1000

function failure(error: { message: string }) {
  return new Error(error.message)
}

export async function listGroupMembers(protocolId: string): Promise<GroupMember[]> {
  const { data, error } = await requireSupabaseClient()
    .from('protocol_co_investigators')
    .select('user_id, added_at, invite_status, responded_at, member:users!protocol_co_investigators_user_id_fkey(full_name, email, public_account_id)')
    .eq('protocol_id', protocolId)
    .is('removed_at', null)
    .order('added_at')
  if (error) throw failure(error)
  const now = Date.now()
  return (data as unknown as MemberRow[])
    .filter((row) => row.invite_status !== 'declined' || (row.responded_at && now - new Date(row.responded_at).getTime() < declinedVisibleForMs))
    .map((row) => ({
      userId: row.user_id,
      fullName: row.member?.full_name ?? 'Co-Investigator',
      email: row.member?.email ?? '',
      publicAccountId: row.member?.public_account_id ?? '',
      addedAt: row.added_at,
      inviteStatus: row.invite_status,
      respondedAt: row.responded_at,
    }))
}

export async function searchAccounts(query: string): Promise<FoundAccount[]> {
  const { data, error } = await requireSupabaseClient().rpc('search_accounts_for_group', { p_query: query.trim() })
  if (error) throw failure(error)
  return data.map((row) => ({
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    publicAccountId: row.public_account_id,
    affiliation: row.affiliation,
    isExternal: row.is_external,
    isIrbMember: row.is_irb_member,
  }))
}

export async function addCoInvestigator(protocolId: string, identifier: string) {
  const { error } = await requireSupabaseClient().rpc('add_co_investigator', { p_protocol_id: protocolId, p_identifier: identifier.trim() })
  if (error) throw failure(error)
}

export async function removeCoInvestigator(protocolId: string, userId: string) {
  const { error } = await requireSupabaseClient().rpc('remove_co_investigator', { p_protocol_id: protocolId, p_user_id: userId })
  if (error) throw failure(error)
}

export async function respondToInvitation(protocolId: string, accept: boolean) {
  const { error } = await requireSupabaseClient().rpc('respond_to_group_invitation', { p_protocol_id: protocolId, p_accept: accept })
  if (error) throw failure(error)
}

export async function leaveGroup(protocolId: string) {
  const { error } = await requireSupabaseClient().rpc('leave_protocol_group', { p_protocol_id: protocolId })
  if (error) throw failure(error)
}

export async function listMyInvitations(): Promise<GroupInvitation[]> {
  const { data, error } = await requireSupabaseClient().rpc('get_my_group_invitations')
  if (error) throw failure(error)
  return data.map((row) => ({
    protocolId: row.protocol_id,
    studyTitle: row.study_title,
    protocolCode: row.protocol_code,
    piName: row.pi_name,
    piEmail: row.pi_email,
    invitedAt: row.invited_at,
  }))
}

export const inviteStatusLabels: Record<InviteStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
}

export const inviteStatusTones: Record<InviteStatus, string> = {
  pending: 'bg-amber-50 text-amber-800',
  accepted: 'bg-green-50 text-green-800',
  declined: 'bg-gray-100 text-gray-600',
}
