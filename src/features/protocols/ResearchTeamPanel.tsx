import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Notice } from '@/components/FormStates'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import AccountSearch from './AccountSearch'
import {
  addCoInvestigator,
  inviteStatusLabels,
  inviteStatusTones,
  leaveGroup,
  listGroupMembers,
  removeCoInvestigator,
  type FoundAccount,
  type GroupMember,
} from './coInvestigators'

const initialsOf = (fullName: string | undefined) =>
  fullName
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

type ResearchTeamPanelProps = {
  protocolId?: string
  piUserId?: string
  disabled?: boolean
  pendingMembers?: FoundAccount[]
  onPendingMembersChange?: (members: FoundAccount[]) => void
}

function Avatar({ name }: { name: string }) {
  return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">{initialsOf(name)}</span>
}

function ResearchTeamPanel({ protocolId, piUserId, disabled = false, pendingMembers = [], onPendingMembersChange }: ResearchTeamPanelProps) {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [members, setMembers] = useState<GroupMember[]>([])
  const [chosenMode, setChosenMode] = useState<'alone' | 'group' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<GroupMember | null>(null)
  const [leaving, setLeaving] = useState(false)
  const isOwner = !piUserId || piUserId === profile?.id
  const name = profile?.full_name ?? 'You'
  const hasPeople = members.length > 0 || pendingMembers.length > 0
  const mode = hasPeople ? 'group' : chosenMode ?? 'alone'
  const canChange = isOwner && !disabled
  const waiting = members.filter((member) => member.inviteStatus === 'pending')

  const load = useCallback(async () => {
    if (!protocolId) return
    try {
      setMembers(await listGroupMembers(protocolId))
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load the group.')
    }
  }, [protocolId])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const invite = async (account: FoundAccount) => {
    setError(null)
    if (!protocolId) {
      if (pendingMembers.some((member) => member.userId === account.userId)) {
        setError(`${account.fullName} is already in this group.`)
        return
      }
      onPendingMembersChange?.([...pendingMembers, account])
      return
    }
    setBusy(true)
    try {
      await addCoInvestigator(protocolId, account.publicAccountId)
      await load()
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : 'Unable to invite the Co-Investigator.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!protocolId || !removing) return
    setBusy(true)
    setError(null)
    try {
      await removeCoInvestigator(protocolId, removing.userId)
      setRemoving(null)
      await load()
    } catch (removeError) {
      setRemoving(null)
      setError(removeError instanceof Error ? removeError.message : 'Unable to remove the Co-Investigator.')
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    if (!protocolId) return
    setBusy(true)
    setError(null)
    try {
      await leaveGroup(protocolId)
      navigate(`${dashboardRolePaths['co-investigator']}/assigned-protocols`, { replace: true })
    } catch (leaveError) {
      setLeaving(false)
      setError(leaveError instanceof Error ? leaveError.message : 'Unable to leave the group.')
    } finally {
      setBusy(false)
    }
  }

  const optionClass = (selected: boolean) =>
    `block w-full rounded-lg border p-4 text-left transition-colors ${selected ? 'border-2 border-brand bg-brand-50' : 'border-gray-200 bg-white hover:bg-gray-50'} ${disabled || hasPeople ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`

  const removeLabel = (member: GroupMember) => (member.inviteStatus === 'pending' ? 'Cancel invite' : 'Remove')

  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
      <h2 className="text-lg font-bold leading-6 text-gray-900">Research team</h2>
      <p className="mt-1 text-sm leading-5 text-gray-500">
        {isOwner ? 'You are the Principal Investigator and the HAU-IRB contact for this protocol.' : 'You are a Co-Investigator. You can edit the details and upload files; only the Principal Investigator submits.'}
      </p>

      {isOwner && (
        <fieldset className="mt-4 space-y-3" disabled={disabled || hasPeople}>
          <legend className="sr-only">Research team type</legend>
          <label className={optionClass(mode === 'alone')}>
            <span className="flex items-center gap-3">
              <input type="radio" name="team-mode" checked={mode === 'alone'} onChange={() => setChosenMode('alone')} className="h-4.5 w-4.5 accent-brand" />
              <span className="text-sm text-gray-900">Work alone</span>
            </span>
          </label>
          <label className={optionClass(mode === 'group')}>
            <span className="flex items-start gap-3">
              <input type="radio" name="team-mode" checked={mode === 'group'} onChange={() => setChosenMode('group')} className="mt-0.5 h-4.5 w-4.5 accent-brand" />
              <span>
                <span className="block text-sm text-gray-900">Work with a group</span>
                <span className="mt-1 block text-sm leading-5 text-gray-500">
                  Invite Co-Investigators. Once they accept, they can edit the details and upload files, but only you can submit.
                </span>
              </span>
            </span>
          </label>
        </fieldset>
      )}

      {(mode === 'group' || !isOwner) && (
        <div className="mt-4 space-y-4">
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100">
            {isOwner && (
              <li className="flex items-center gap-3 px-3 py-2.5">
                <Avatar name={name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-gray-900">{name} (you)</p>
                  <p className="text-xs text-gray-500">Principal Investigator</p>
                </div>
                <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600">Contact</span>
              </li>
            )}
            {members.map((member) => (
              <li key={member.userId} className={`flex items-center gap-3 px-3 py-2.5 ${member.inviteStatus === 'declined' ? 'opacity-70' : ''}`}>
                <Avatar name={member.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-gray-900">{member.userId === profile?.id ? `${member.fullName} (you)` : member.fullName}</p>
                  <p className="truncate text-xs text-gray-500">{member.email}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${inviteStatusTones[member.inviteStatus]}`}>{inviteStatusLabels[member.inviteStatus]}</span>
                {canChange && (
                  <button type="button" onClick={() => setRemoving(member)} className="shrink-0 text-sm font-semibold text-brand hover:underline">
                    {removeLabel(member)}
                  </button>
                )}
              </li>
            ))}
            {pendingMembers.map((member) => (
              <li key={member.userId} className="flex items-center gap-3 px-3 py-2.5">
                <Avatar name={member.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-gray-900">{member.fullName}</p>
                  <p className="truncate text-xs text-gray-500">{member.email}</p>
                </div>
                <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">Invited when you save</span>
                <button
                  type="button"
                  onClick={() => onPendingMembersChange?.(pendingMembers.filter((pending) => pending.userId !== member.userId))}
                  className="shrink-0 text-sm font-semibold text-brand hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
            {!isOwner && members.length === 0 && <li className="px-3 py-2.5 text-sm text-gray-500">No other Co-Investigators.</li>}
          </ul>

          {isOwner && waiting.length > 0 && (
            <Notice tone="warning">
              Waiting for {waiting.map((member) => member.fullName).join(', ')} to accept. You can submit once every invitation is accepted, declined or cancelled.
            </Notice>
          )}

          {isOwner ? (
            <AccountSearch
              label="Invite a Co-Investigator"
              disabled={!canChange}
              busy={busy}
              error={error}
              excludeIds={[...members.filter((member) => member.inviteStatus !== 'declined').map((member) => member.userId), ...pendingMembers.map((member) => member.userId)]}
              onSelect={(account) => void invite(account)}
            />
          ) : (
            <>
              {error && <Notice tone="error">{error}</Notice>}
              <button
                type="button"
                onClick={() => setLeaving(true)}
                className="inline-flex h-10 items-center rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Leave this group
              </button>
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={removing?.inviteStatus === 'pending' ? 'Cancel this invitation?' : 'Remove this Co-Investigator?'}
        description={
          removing?.inviteStatus === 'pending'
            ? `${removing.fullName} will be told the invitation was cancelled.`
            : `${removing?.fullName ?? 'This person'} will no longer see or edit this protocol and will be notified. Earlier changes they made stay in the record.`
        }
        confirmLabel={removing?.inviteStatus === 'pending' ? 'Cancel invite' : 'Remove'}
        cancelLabel="Keep"
        busy={busy}
        onConfirm={() => void remove()}
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title="Leave this group?"
        description="You will no longer see or edit this protocol. The Principal Investigator is notified."
        confirmLabel="Leave group"
        cancelLabel="Stay"
        busy={busy}
        onConfirm={() => void leave()}
      />
    </section>
  )
}

export default ResearchTeamPanel
