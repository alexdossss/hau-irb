import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import { formatDate, formatDateTime, statusLabels, type StatusHistoryEntry } from '@/features/protocols/protocolText'
import { nextStepOf, useStaffOverview } from '@/features/review/workflowStages'
import { dashboardRoleLabels, type DashboardRole } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type HistoryRow = StatusHistoryEntry & { actor: { full_name: string } | null }

function WorkflowRouting() {
  const { protocols, loading, errorMessage, reload } = useStaffOverview()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loadedHistory, setLoadedHistory] = useState<{ protocolId: string; rows: HistoryRow[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const queue = useMemo(
    () =>
      protocols
        .map((protocol) => ({ protocol, step: nextStepOf(protocol) }))
        .filter(({ step }) => step.party === 'secretariat' || step.party === 'chairperson')
        .sort((left, right) => left.step.order - right.step.order),
    [protocols],
  )

  const selected = queue.find(({ protocol }) => protocol.id === selectedId) ?? queue[0] ?? null

  const loadHistory = useCallback(async (protocolId: string) => {
    const { data, error } = await requireSupabaseClient()
      .from('protocol_status_history')
      .select('*, actor:users!protocol_status_history_changed_by_fkey(full_name)')
      .eq('protocol_id', protocolId)
      .order('entered_at', { ascending: false })
    if (error) throw new Error(error.message)
    return data as unknown as HistoryRow[]
  }, [])

  const selectedProtocolId = selected?.protocol.id ?? null

  useEffect(() => {
    if (!selectedProtocolId) return
    let active = true
    loadHistory(selectedProtocolId)
      .then((rows) => {
        if (active) setLoadedHistory({ protocolId: selectedProtocolId, rows })
      })
      .catch((error: unknown) => {
        if (active) setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'Unable to load the stage history.' })
      })
    return () => {
      active = false
    }
  }, [selectedProtocolId, loadHistory])

  const history = loadedHistory && loadedHistory.protocolId === selectedProtocolId ? loadedHistory.rows : []

  const waitingSince = (protocolId: string) => (selected?.protocol.id === protocolId ? history[0]?.entered_at ?? null : null)

  const route = async () => {
    if (!selected) return
    setBusy(true)
    setMessage(null)
    try {
      const { data, error } = await requireSupabaseClient().rpc('remind_next_party', { p_protocol_id: selected.protocol.id })
      if (error) throw new Error(error.message)
      setMessage({ tone: 'success', text: `Routed ${selected.protocol.protocol_code ?? 'the protocol'} to the Chairperson to ${data}.` })
      setConfirmOpen(false)
      await reload()
    } catch (error) {
      setConfirmOpen(false)
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'Unable to route the protocol.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Workflow routing</h1>
        <p className="mt-2 text-sm text-gray-600">Send each protocol to the next responsible party. The person who performs each stage is recorded.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between px-4 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Routing queue</h2>
          <button type="button" onClick={() => void reload()} disabled={loading} className="text-sm font-semibold text-brand hover:underline disabled:opacity-60">Refresh</button>
        </div>
        {loading ? (
          <LoadingState label="Loading the routing queue…" />
        ) : queue.length === 0 ? (
          <EmptyState title="Nothing to route." description="Protocols appear here while their next step belongs to the Secretariat or the Chairperson." />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-y border-gray-200 bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Protocol</th>
                  <th className="px-3 py-3 font-medium">Current stage</th>
                  <th className="px-3 py-3 font-medium">Next responsible party</th>
                  <th className="px-3 py-3 font-medium">Last change</th>
                  <th className="px-3 py-3"><span className="sr-only">Select</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {queue.map(({ protocol, step }) => {
                  const active = selected?.protocol.id === protocol.id
                  return (
                    <tr key={protocol.id} className={active ? 'bg-brand-50' : ''}>
                      <td className="px-4 py-3 align-top sm:px-6">
                        <p className="text-gray-900">{protocol.study_title}</p>
                        <p className="text-xs text-gray-500">{protocol.protocol_code ?? 'Code pending'}</p>
                      </td>
                      <td className={`px-3 py-3 align-top text-xs font-semibold ${step.tone}`}>{step.label}</td>
                      <td className="px-3 py-3 align-top text-gray-700">{step.partyLabel}</td>
                      <td className="px-3 py-3 align-top text-gray-700">{formatDate(waitingSince(protocol.id) ?? protocol.updated_at)}</td>
                      <td className="px-3 py-3 text-right align-top">
                        <button type="button" onClick={() => setSelectedId(protocol.id)} className="text-sm font-bold text-brand hover:underline">
                          Route
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Route {selected.protocol.protocol_code ?? 'protocol'}</h2>
            <p className="mt-1 text-sm text-gray-500">{selected.protocol.study_title}</p>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-gray-500">Current stage</dt><dd className={`mt-1 font-semibold ${selected.step.tone}`}>{selected.step.label}</dd></div>
              <div><dt className="text-xs text-gray-500">Next responsible party</dt><dd className="mt-1 text-gray-900">{selected.step.partyLabel}</dd></div>
            </dl>
            {selected.step.party === 'secretariat' ? (
              <div className="mt-5">
                <p className="text-sm text-gray-600">This step belongs to the Secretariat.</p>
                <Link to={selected.step.secretariatPath ?? '#'} className="mt-3 inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark">
                  Open the step
                </Link>
              </div>
            ) : (
              <div className="mt-5">
                <p className="text-sm text-gray-600">
                  The Chairperson performs this step (SOP 2 Step 4). Routing sends the Chairperson a notification with the step to take, and records it under your name.
                  {selected.step.key === 'compliance' ? ' The Chairperson decides whether to do the compliance review directly or send it to the original reviewers.' : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={() => setConfirmOpen(true)} className="h-10 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">
                    Route to the Chairperson
                  </button>
                  {selected.step.secretariatPath && (
                    <Link to={selected.step.secretariatPath} className="inline-flex h-10 items-center rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                      Record on the Chairperson's behalf
                    </Link>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Stage history</h2>
            <p className="mt-1 text-sm text-gray-500">Each stage with the person responsible</p>
            <ol className="mt-4 space-y-3">
              {history.map((entry, index) => (
                <li key={entry.id} className="flex gap-3">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${index === 0 ? 'bg-brand' : 'bg-gray-300'}`} />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-900">{statusLabels[entry.status]}{entry.note ? `: ${entry.note}` : ''}</p>
                    <p className="text-xs text-gray-500">
                      {formatDateTime(entry.entered_at)}
                      {entry.actor?.full_name ? ` · ${entry.actor.full_name}` : ''}
                      {entry.acting_role ? `, ${dashboardRoleLabels[entry.acting_role as DashboardRole] ?? entry.acting_role}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Route ${selected?.protocol.protocol_code ?? 'this protocol'} to the Chairperson?`}
        description={`The Chairperson is notified: ${selected?.step.partyLabel ?? ''}.`}
        confirmLabel="Route"
        busy={busy}
        onConfirm={() => void route()}
      />
    </section>
  )
}

export default WorkflowRouting
