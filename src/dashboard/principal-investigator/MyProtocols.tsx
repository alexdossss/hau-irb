import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import StatusBadge from '@/features/protocols/StatusBadge'
import { editableStatuses, formatDate, type Protocol } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

export type ApplicantRole = 'principal-investigator' | 'external'

function MyProtocols({ roleKey }: { roleKey: ApplicantRole }) {
  const { user } = useAuth()
  const [protocols, setProtocols] = useState<Protocol[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const basePath = dashboardRolePaths[roleKey]

  const loadProtocols = useCallback(async () => {
    if (!user) return
    try {
      const { data, error } = await requireSupabaseClient()
        .from('protocols')
        .select('*')
        .eq('pi_user_id', user.id)
        .order('updated_at', { ascending: false })
      if (error) throw error
      setProtocols(data)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your protocols.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void Promise.resolve().then(loadProtocols)
  }, [loadProtocols])

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My protocols</h1>
          <p className="mt-2 text-base text-slate-600">Protocols you lead as Principal Investigator, from draft to decision.</p>
        </div>
        <Link
          to={`${basePath}/new-protocol`}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-[#921f32] px-5 text-sm font-semibold text-white hover:bg-[#781827]"
        >
          <Icon noobserver icon="mdi:file-plus-outline" className="text-lg" />
          New protocol
        </Link>
      </header>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading protocols…</p>
        ) : protocols.length === 0 ? (
          <div className="p-6">
            <p className="text-sm font-semibold text-slate-800">You have no protocols yet.</p>
            <p className="mt-1 text-sm text-slate-600">Start a new protocol to prepare your submission.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Protocol code</th>
                <th className="px-6 py-3 font-semibold">Study title</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">Submitted</th>
                <th className="px-6 py-3 font-semibold">Last updated</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {protocols.map((protocol) => {
                const editable = editableStatuses.includes(protocol.status)
                return (
                  <tr key={protocol.id}>
                    <td className="px-6 py-4 font-semibold text-slate-800">{protocol.protocol_code ?? 'Not yet coded'}</td>
                    <td className="max-w-md truncate px-6 py-4 text-slate-800">{protocol.study_title || 'Untitled draft'}</td>
                    <td className="px-6 py-4"><StatusBadge status={protocol.status} /></td>
                    <td className="px-6 py-4 text-slate-600">{protocol.submitted_at ? formatDate(protocol.submitted_at) : 'Not submitted'}</td>
                    <td className="px-6 py-4 text-slate-600">{formatDate(protocol.updated_at)}</td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={editable ? `${basePath}/new-protocol/${protocol.id}` : `${basePath}/my-protocols/${protocol.id}`}
                        className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {editable ? 'Continue' : 'View status'}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </section>
  )
}

export default MyProtocols
