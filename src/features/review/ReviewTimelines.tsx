import { useCallback, useEffect, useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice, RequiredMark } from '@/components/FormStates'
import { formatDate } from '@/features/protocols/protocolText'
import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'
import { addDays } from './reviewApi'

type TimelineRow = Database['public']['Functions']['get_review_timelines']['Returns'][number]

const trackLabels: Record<string, string> = {
  unclassified: 'Initial, not yet classified',
  exempt: 'Exempt, initial',
  expedited: 'Expedited, initial',
  full_board: 'Full Board, initial',
  compliance: 'Compliance review',
}

const statusLabels: Record<string, string> = {
  on_track: 'On track',
  due_soon: 'Due soon',
  overdue: 'Overdue',
  paused: 'Paused, waiting for the PI',
}

const statusTones: Record<string, string> = {
  on_track: 'text-success',
  due_soon: 'text-amber-700',
  overdue: 'text-danger',
  paused: 'text-gray-500',
}

function ReviewTimelines({ canExtend }: { canExtend: boolean }) {
  const [rows, setRows] = useState<TimelineRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [extending, setExtending] = useState<TimelineRow | null>(null)
  const [newDate, setNewDate] = useState('')
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await requireSupabaseClient().rpc('get_review_timelines')
      if (error) throw new Error(error.message)
      setRows(data)
      setErrorMessage(null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load review timelines.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const openExtend = (row: TimelineRow) => {
    setExtending(row)
    setNewDate(addDays(row.due_date, 7))
    setReason('')
    setFormError(null)
  }

  const extend = async () => {
    if (!extending) return
    if (!reason.trim()) {
      setFormError('Enter the reason for the extension.')
      return
    }
    if (!newDate || newDate <= extending.due_date) {
      setFormError('The revised target must be after the current target.')
      return
    }
    setBusy(true)
    setSuccessMessage(null)
    try {
      const { error } = await requireSupabaseClient().rpc('extend_review_target', {
        p_protocol_id: extending.protocol_id,
        p_new_due_date: newDate,
        p_reason: reason.trim(),
      })
      if (error) throw new Error(error.message)
      setSuccessMessage(`The target for ${extending.protocol_code} was moved to ${formatDate(newDate)}. The Principal Investigator was notified.`)
      setExtending(null)
      await load()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to extend the timeline.')
    } finally {
      setBusy(false)
    }
  }

  const count = (status: string) => rows.filter((row) => row.timeline_status === status).length
  const tiles: Array<[string, string, string]> = [
    ['on_track', 'On track', 'text-gray-900'],
    ['due_soon', 'Due within 7 days', 'text-amber-700'],
    ['overdue', 'Overdue', 'text-danger'],
    ['paused', 'Paused, waiting for the PI', 'text-gray-900'],
  ]

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Review timelines</h1>
          <p className="mt-2 text-sm text-gray-600">SOP turnaround periods in calendar weeks, counted from the date completeness is confirmed.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center self-start text-sm font-semibold text-brand hover:underline disabled:opacity-60">
          Refresh
        </button>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([key, label, tone]) => (
          <div key={key} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-600">{label}</p>
            <p className={`mt-2 text-3xl font-bold ${tone}`}>{count(key)}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
        <h2 className="text-lg font-bold leading-6 text-gray-900">SOP turnaround periods</h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-xs text-gray-500">Expedited initial review (SOP 4.1)</dt><dd className="mt-1 text-gray-900">4 weeks</dd></div>
          <div><dt className="text-xs text-gray-500">Full Board initial review (SOP 4.2)</dt><dd className="mt-1 text-gray-900">6 weeks</dd></div>
          <div><dt className="text-xs text-gray-500">Not yet classified, or Exempt</dt><dd className="mt-1 text-gray-900">4 weeks, at most 6</dd></div>
          <div><dt className="text-xs text-gray-500">Compliance review of a resubmission</dt><dd className="mt-1 text-gray-900">1 to 2 weeks</dd></div>
        </dl>
        <p className="mt-4 text-xs text-gray-500">Time the Principal Investigator takes to answer a request for clarification is not counted. A resubmission starts a new period when the Secretariat confirms it is complete.</p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Open reviews</h2>
        {loading ? (
          <LoadingState label="Loading timelines…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No review timelines are running." />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-y border-gray-200 bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Protocol</th>
                  <th className="px-3 py-3 font-medium">Review track</th>
                  <th className="px-3 py-3 font-medium">Clock started</th>
                  <th className="px-3 py-3 font-medium">Target</th>
                  <th className="px-3 py-3 font-medium">Due</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Handled by</th>
                  {canExtend && <th className="px-3 py-3"><span className="sr-only">Action</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <tr key={row.protocol_id}>
                    <td className="px-4 py-3 align-top sm:px-6">
                      <p className="text-gray-900">{row.study_title}</p>
                      <p className="text-xs text-gray-500">{row.protocol_code}</p>
                    </td>
                    <td className="px-3 py-3 align-top text-gray-700">{trackLabels[row.track] ?? row.track}</td>
                    <td className="px-3 py-3 align-top text-gray-700">{formatDate(row.period_start)}</td>
                    <td className="px-3 py-3 align-top text-gray-700">
                      {row.track === 'compliance' ? '1 to 2 weeks' : `${row.target_weeks} weeks`}
                      {row.paused_days > 0 && <span className="block text-xs text-gray-500">+{row.paused_days} days paused</span>}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <p className="text-gray-900">{formatDate(row.due_date)}</p>
                      <p className={`text-xs ${row.days_left < 0 ? 'text-danger' : 'text-gray-500'}`}>
                        {row.days_left < 0 ? `${-row.days_left} days over` : `${row.days_left} days left`}
                      </p>
                      {row.extended && <p className="text-xs text-gray-500" title={row.extension_reason ?? undefined}>Extended: {row.extension_reason}</p>}
                    </td>
                    <td className={`px-3 py-3 align-top text-xs font-semibold ${statusTones[row.timeline_status] ?? 'text-gray-700'}`}>{statusLabels[row.timeline_status] ?? row.timeline_status}</td>
                    <td className="px-3 py-3 align-top text-gray-700">{row.handled_by_name ?? '—'}</td>
                    {canExtend && (
                      <td className="px-3 py-3 align-top text-right">
                        <button type="button" onClick={() => openExtend(row)} className="h-9 rounded-md border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-800 hover:bg-gray-50">
                          Extend
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(extending)}
        onOpenChange={(open) => !open && setExtending(null)}
        title={`Extend the review of ${extending?.protocol_code ?? ''}?`}
        description={`Current target: ${formatDate(extending?.due_date ?? null)}. The SOP allows an extension when an independent consultant is needed, a quorum cannot be formed, operations are suspended, or other exceptional circumstances apply. The Principal Investigator is told the reason and the revised date.`}
        confirmLabel="Extend"
        busy={busy}
        onConfirm={() => void extend()}
      >
        <label htmlFor="extend-date" className="mb-1.5 block text-sm text-gray-800">Revised target date <RequiredMark /></label>
        <input id="extend-date" type="date" value={newDate} onChange={(event) => setNewDate(event.target.value)} className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        <label htmlFor="extend-reason" className="mt-3 mb-1.5 block text-sm text-gray-800">Reason <RequiredMark /></label>
        <textarea id="extend-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        {formError && <p role="alert" className="mt-2 text-sm text-danger">{formError}</p>}
      </ConfirmDialog>
    </section>
  )
}

export default ReviewTimelines
