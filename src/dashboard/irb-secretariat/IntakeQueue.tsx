import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '@/features/protocols/StatusBadge'
import { formatDateTime, type ProtocolStatus } from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type QueueRow = {
  id: string
  study_title: string
  status: ProtocolStatus
  submitted_at: string | null
  proponent: { full_name: string; email: string } | null
}

type LogbookRow = {
  id: string
  entry_type: string
  received_at: string
  protocol: { id: string; protocol_code: string | null; study_title: string; proponent: { full_name: string } | null } | null
  receiver: { full_name: string } | null
}

const completenessPath = `${dashboardRolePaths['irb-secretariat']}/completeness`

function IntakeQueue({ showLogbook }: { showLogbook: boolean }) {
  const [queue, setQueue] = useState<QueueRow[]>([])
  const [logbook, setLogbook] = useState<LogbookRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = requireSupabaseClient()
    try {
      const [queueResult, logbookResult] = await Promise.all([
        client
          .from('protocols')
          .select('id, study_title, status, submitted_at, proponent:users!protocols_pi_user_id_fkey(full_name, email)')
          .eq('status', 'submitted')
          .order('submitted_at'),
        showLogbook
          ? client
            .from('logbook_entries')
            .select('id, entry_type, received_at, protocol:protocols(id, protocol_code, study_title, proponent:users!protocols_pi_user_id_fkey(full_name)), receiver:users!logbook_entries_received_by_fkey(full_name)')
            .order('created_at', { ascending: false })
            .limit(50)
          : Promise.resolve({ data: [], error: null }),
      ])
      if (queueResult.error) throw queueResult.error
      if (logbookResult.error) throw logbookResult.error
      setQueue(queueResult.data as unknown as QueueRow[])
      setLogbook(logbookResult.data as unknown as LogbookRow[])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load submissions.')
    } finally {
      setLoading(false)
    }
  }, [showLogbook])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">{showLogbook ? 'Receive and log submissions' : 'Verify completeness'}</h1>
        <p className="mt-2 text-base text-slate-600">
          {showLogbook
            ? 'Submissions waiting for the completeness check, and the logbook of protocols already coded.'
            : 'Open a submission to check its files, then confirm it as complete or return it to the PI.'}
        </p>
      </header>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 className="text-xl font-semibold text-slate-900">Waiting for completeness check</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="text-sm font-semibold text-[#921f32] hover:underline disabled:opacity-60">
            Refresh
          </button>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading submissions…</p>
        ) : queue.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">No submissions are waiting.</p>
        ) : (
          <table className="mt-3 w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Study title</th>
                <th className="px-6 py-3 font-semibold">Proponent</th>
                <th className="px-6 py-3 font-semibold">Submitted</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.map((row) => (
                <tr key={row.id}>
                  <td className="max-w-md truncate px-6 py-4 font-semibold text-slate-800">{row.study_title}</td>
                  <td className="px-6 py-4 text-slate-700">
                    {row.proponent?.full_name ?? 'Unknown'}
                    <span className="block text-xs text-slate-500">{row.proponent?.email}</span>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{formatDateTime(row.submitted_at)}</td>
                  <td className="px-6 py-4"><StatusBadge status={row.status} /></td>
                  <td className="px-6 py-4 text-right">
                    <Link to={`${completenessPath}/${row.id}`} className="rounded-md bg-[#921f32] px-3 py-2 text-sm font-semibold text-white hover:bg-[#781827]">
                      Verify completeness
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {showLogbook && (
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="px-6 pt-5 text-xl font-semibold text-slate-900">Logbook</h2>
          {logbook.length === 0 ? (
            <p className="p-6 text-sm text-slate-600">No protocols have been logged yet.</p>
          ) : (
            <table className="mt-3 w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Code</th>
                  <th className="px-6 py-3 font-semibold">Study title</th>
                  <th className="px-6 py-3 font-semibold">Proponent</th>
                  <th className="px-6 py-3 font-semibold">Date of submission</th>
                  <th className="px-6 py-3 font-semibold">Received by</th>
                  <th className="px-6 py-3 font-semibold">Entry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logbook.map((row) => (
                  <tr key={row.id}>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {row.protocol ? <Link to={`${completenessPath}/${row.protocol.id}`} className="hover:underline">{row.protocol.protocol_code}</Link> : '—'}
                    </td>
                    <td className="max-w-md truncate px-6 py-4 text-slate-800">{row.protocol?.study_title}</td>
                    <td className="px-6 py-4 text-slate-700">{row.protocol?.proponent?.full_name ?? 'Unknown'}</td>
                    <td className="px-6 py-4 text-slate-600">{formatDateTime(row.received_at)}</td>
                    <td className="px-6 py-4 text-slate-700">{row.receiver?.full_name ?? 'Unknown'}</td>
                    <td className="px-6 py-4 capitalize text-slate-600">{row.entry_type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </section>
  )
}

export default IntakeQueue
