import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import AccountSearch from '@/features/protocols/AccountSearch'
import { addCoInvestigator, inviteStatusLabels, inviteStatusTones, listGroupMembers, removeCoInvestigator, type FoundAccount, type GroupMember } from '@/features/protocols/coInvestigators'
import { formatDate, type Protocol } from '@/features/protocols/protocolText'
import { requireSupabaseClient } from '@/lib/supabase'

type Group = { protocol: Protocol; members: GroupMember[] }

const initialsOf = (fullName: string) =>
  fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

const fieldClass =
  'mt-1.5 h-11 w-full rounded-md border bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

function MyGroups() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [protocolId, setProtocolId] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<{ protocol: Protocol; member: GroupMember } | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      const { data, error } = await requireSupabaseClient()
        .from('protocols')
        .select('*')
        .eq('pi_user_id', user.id)
        .not('status', 'in', '(closed,archived)')
        .order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)
      const loaded = await Promise.all(data.map(async (protocol) => ({ protocol, members: await listGroupMembers(protocol.id) })))
      setGroups(loaded)
    } catch (loadError) {
      setErrorMessage(loadError instanceof Error ? loadError.message : 'Unable to load your groups.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const add = async (account: FoundAccount) => {
    if (!protocolId) {
      setAddError('Choose a protocol.')
      return
    }
    setBusy(true)
    setAddError(null)
    setSuccessMessage(null)
    try {
      await addCoInvestigator(protocolId, account.publicAccountId)
      setSuccessMessage(`Invitation sent to ${account.fullName}. They appear as Pending until they accept.`)
      await load()
    } catch (error) {
      setAddError(error instanceof Error ? error.message : 'Unable to add the Co-Investigator.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!removing) return
    setBusy(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await removeCoInvestigator(removing.protocol.id, removing.member.userId)
      setRemoving(null)
      setSuccessMessage(removing.member.inviteStatus === 'pending' ? 'Invitation cancelled.' : 'Co-Investigator removed.')
      await load()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to remove the Co-Investigator.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">My groups</h1>
        <p className="mt-2 text-sm text-gray-600">A group is the research team for one protocol. Add Co-Investigators to a protocol below. If you work alone, you do not need a group.</p>
      </header>

      <Notice tone="info" title="Co-Investigators can help prepare the protocol">
        Invited people must accept first. Then they can open the files, edit the details and upload files. Only you can submit, and only after every invitation is accepted, declined or cancelled.
      </Notice>
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {loading ? (
            <section className="rounded-xl border border-gray-200 bg-white"><LoadingState label="Loading your groups…" /></section>
          ) : groups.length === 0 ? (
            <section className="rounded-xl border border-gray-200 bg-white">
              <EmptyState title="You have no open protocols yet." description="Start a new submission, then add Co-Investigators to its group." />
            </section>
          ) : (
            groups.map(({ protocol, members }) => (
              <article key={protocol.id} className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-gray-900">{protocol.study_title || 'Untitled draft'}</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {protocol.protocol_code ?? 'Code pending'}
                      {protocol.submitted_at ? ` · submitted ${formatDate(protocol.submitted_at)}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProtocolId(protocol.id)
                      document.querySelector<HTMLInputElement>('#group-search input')?.focus()
                    }}
                    className="shrink-0 text-sm font-semibold text-brand hover:underline"
                  >
                    Add
                  </button>
                </div>
                {members.length === 0 ? (
                  <p className="mt-3 text-sm text-gray-500">Working alone. You can add Co-Investigators at any time.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-gray-100">
                    {members.map((member) => (
                      <li key={member.userId} className="flex items-center gap-3 py-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">{initialsOf(member.fullName)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-gray-900">{member.fullName}</p>
                          <p className="truncate text-xs text-gray-500">{member.email}</p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${inviteStatusTones[member.inviteStatus]}`}>{inviteStatusLabels[member.inviteStatus]}</span>
                        <button type="button" onClick={() => setRemoving({ protocol, member })} className="shrink-0 text-sm font-semibold text-brand hover:underline">
                          {member.inviteStatus === 'pending' ? 'Cancel invite' : 'Remove'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))
          )}
        </div>

        <aside>
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-bold text-gray-900">Add a Co-Investigator</h2>
            <label className="mt-4 block text-sm text-gray-700">
              Protocol <span className="text-brand" aria-hidden="true">*</span>
              <select value={protocolId} onChange={(event) => setProtocolId(event.target.value)} disabled={groups.length === 0} className={`${fieldClass} border-gray-300`}>
                <option value="" disabled>Select…</option>
                {groups.map(({ protocol }) => (
                  <option key={protocol.id} value={protocol.id}>{protocol.study_title || 'Untitled draft'}</option>
                ))}
              </select>
            </label>
            <div id="group-search" className="mt-4">
              <AccountSearch
                label="Person to invite"
                disabled={groups.length === 0}
                busy={busy}
                error={addError}
                excludeIds={(groups.find((group) => group.protocol.id === protocolId)?.members ?? []).filter((member) => member.inviteStatus !== 'declined').map((member) => member.userId)}
                onSelect={(account) => void add(account)}
              />
            </div>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={removing?.member.inviteStatus === 'pending' ? 'Cancel this invitation?' : 'Remove this Co-Investigator?'}
        description={`${removing?.member.fullName ?? 'This person'} will no longer see or edit "${removing?.protocol.study_title ?? 'this protocol'}". Earlier changes they made stay in the record.`}
        confirmLabel={removing?.member.inviteStatus === 'pending' ? 'Cancel invite' : 'Remove'}
        busy={busy}
        onConfirm={() => void remove()}
      />
    </section>
  )
}

export default MyGroups
