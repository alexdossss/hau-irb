import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import { listMyInvitations, respondToInvitation, type GroupInvitation } from '@/features/protocols/coInvestigators'
import StatusBadge from '@/features/protocols/StatusBadge'
import { editableStatuses, editorPath, formatDate, formatDateTime, progressLabel, type Protocol } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type AssignedProtocol = Protocol & { owner: { full_name: string } | null }

const basePath = dashboardRolePaths['co-investigator']

function AssignedProtocols() {
  const { user, refreshProfile } = useAuth()
  const [invitations, setInvitations] = useState<GroupInvitation[]>([])
  const [protocols, setProtocols] = useState<AssignedProtocol[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const [successMessage, setSuccessMessage] = useState<string | null>((location.state as { toast?: string } | null)?.toast ?? null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      const client = requireSupabaseClient()
      const [invitationList, membership] = await Promise.all([
        listMyInvitations(),
        client
          .from('protocol_co_investigators')
          .select('protocol_id')
          .eq('user_id', user.id)
          .eq('invite_status', 'accepted')
          .is('removed_at', null),
      ])
      if (membership.error) throw new Error(membership.error.message)
      const ids = membership.data.map((row) => row.protocol_id)
      let assigned: AssignedProtocol[] = []
      if (ids.length > 0) {
        const { data, error } = await client
          .from('protocols')
          .select('*, owner:users!protocols_pi_user_id_fkey(full_name)')
          .in('id', ids)
          .order('updated_at', { ascending: false })
        if (error) throw new Error(error.message)
        assigned = data as unknown as AssignedProtocol[]
      }
      setInvitations(invitationList)
      setProtocols(assigned)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your protocols.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  const respond = async (invitation: GroupInvitation, accept: boolean) => {
    setBusyId(invitation.protocolId)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await respondToInvitation(invitation.protocolId, accept)
      setSuccessMessage(accept ? `You joined "${invitation.studyTitle}".` : `You declined the invitation to "${invitation.studyTitle}".`)
      await load()
      await refreshProfile()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to answer the invitation.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Assigned protocols</h1>
        <p className="mt-2 text-sm text-gray-600">Protocols where you are a Co-Investigator. You can edit the details and upload files while a protocol is being prepared; only the Principal Investigator submits.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      {invitations.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-white">
          <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50 px-5 py-3">
            <Icon noobserver icon="mdi:email-outline" className="text-lg text-amber-800" />
            <h2 className="text-sm font-bold text-amber-900">Invitations ({invitations.length})</h2>
          </div>
          <ul className="divide-y divide-gray-100">
            {invitations.map((invitation) => (
              <li key={invitation.protocolId} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{invitation.studyTitle || 'Untitled draft'}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {invitation.piName} ({invitation.piEmail}) invited you on {formatDateTime(invitation.invitedAt)}
                    {invitation.protocolCode ? ` · ${invitation.protocolCode}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    to={`${basePath}/invitations/${invitation.protocolId}`}
                    className="inline-flex h-10 items-center rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-brand hover:bg-gray-50"
                  >
                    {invitation.protocolCode ? 'View protocol' : 'View draft'}
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === invitation.protocolId}
                    onClick={() => void respond(invitation, false)}
                    className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    disabled={busyId === invitation.protocolId}
                    onClick={() => void respond(invitation, true)}
                    className="h-10 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                  >
                    Accept
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : protocols.length === 0 ? (
          <EmptyState title="No assigned protocols yet." description="When a Principal Investigator invites you and you accept, the protocol appears here." />
        ) : (
          <ul className="divide-y divide-gray-100">
            {protocols.map((protocol) => {
              const editable = editableStatuses.includes(protocol.status)
              return (
                <li key={protocol.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{protocol.study_title || 'Untitled draft'}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Led by {protocol.owner?.full_name ?? 'the Principal Investigator'} · {protocol.protocol_code ?? 'Code pending'}
                      {protocol.submitted_at ? ` · Submitted ${formatDate(protocol.submitted_at)}` : ''}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status={protocol.status} />
                      <span className="text-xs text-gray-500">{progressLabel(protocol)}</span>
                    </div>
                  </div>
                  <Link
                    to={editable ? editorPath(basePath, protocol) : `${basePath}/assigned-protocols/${protocol.id}`}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-gray-300 px-4 text-sm font-bold text-brand hover:bg-gray-50"
                  >
                    {editable ? 'Open and edit' : 'View'}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </section>
  )
}

export default AssignedProtocols
