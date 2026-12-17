import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import { formatDate, formatDateTime } from '@/features/protocols/protocolText'
import { reviewTypeLabels, todayInManila } from '@/features/review/reviewApi'
import { latestApproval, nextStepOf, useStaffOverview, type StaffProtocol } from '@/features/review/workflowStages'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type RecentAction = { created_at: string; action: string; actor_name: string | null; protocol_id: string | null; protocol_code: string | null }

const basePath = dashboardRolePaths['irb-secretariat']
const pageSize = 10

function daysUntil(date: string) {
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }))
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(`${date}T00:00:00`).getTime() - today.getTime()) / 86400000)
}

function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

function SecretariatHome() {
  const { protocols, timelines, loading, errorMessage, reload } = useStaffOverview()
  const [actions, setActions] = useState<RecentAction[]>([])
  const [actionsError, setActionsError] = useState<string | null>(null)
  const [page, setPage] = useState(0)

  const loadActions = useCallback(async () => {
    const { data, error } = await requireSupabaseClient().rpc('get_recent_secretariat_actions', { p_limit: 6 })
    if (error) setActionsError(error.message)
    else setActions(data as RecentAction[])
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadActions)
  }, [loadActions])

  const rows = useMemo(
    () =>
      protocols
        .map((protocol) => ({ protocol, step: nextStepOf(protocol), timeline: timelines.get(protocol.id) }))
        .filter(({ step }) => step.key !== 'done')
        .sort((left, right) => left.step.order - right.step.order || (left.timeline?.due_date ?? '9999').localeCompare(right.timeline?.due_date ?? '9999')),
    [protocols, timelines],
  )

  const clearances = useMemo(
    () =>
      protocols
        .filter((protocol) => protocol.status === 'approved')
        .map((protocol) => ({ protocol, expiry: latestApproval(protocol)?.approval_expiry_date ?? null }))
        .filter((entry): entry is { protocol: StaffProtocol; expiry: string } => Boolean(entry.expiry))
        .sort((left, right) => left.expiry.localeCompare(right.expiry)),
    [protocols],
  )

  const expiringSoon = clearances.filter(({ expiry }) => daysUntil(expiry) <= 56)
  const tiles: Array<[string, number, string]> = [
    ['New submissions to check', protocols.filter((protocol) => protocol.status === 'submitted').length, 'text-gray-900'],
    ['Resubmissions to check', protocols.filter((protocol) => protocol.status === 'resubmitted' && !protocol.resubmission_logged_at).length, 'text-gray-900'],
    ['Awaiting classification', protocols.filter((protocol) => protocol.status === 'for_classification' && !protocol.review_type).length, 'text-gray-900'],
    ['Overdue against SOP target', [...timelines.values()].filter((row) => row.timeline_status === 'overdue').length, 'text-danger'],
    ['Clearances expiring in 8 weeks', expiringSoon.length, 'text-amber-700'],
  ]

  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, pages - 1)
  const shown = rows.slice(currentPage * pageSize, currentPage * pageSize + pageSize)

  const exportCsv = () => {
    const header = ['Protocol code', 'Study title', 'Principal Investigator', 'Review type', 'Stage', 'SOP due date', 'Handled by']
    const lines = rows.map(({ protocol, step, timeline }) =>
      [
        protocol.protocol_code ?? 'Code pending',
        protocol.study_title,
        protocol.proponent?.full_name ?? '',
        protocol.review_type ? reviewTypeLabels[protocol.review_type] : '',
        step.label,
        timeline?.due_date ?? '',
        protocol.handler?.full_name ?? 'Unassigned',
      ].map(csvCell).join(','),
    )
    const blob = new Blob(['\uFEFF', [header.map(csvCell).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `hau-irb-open-protocols-${todayInManila()}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">IRB Secretariat dashboard</h1>
          <p className="mt-2 max-w-3xl text-sm text-gray-600">
            Every Secretariat member can open all protocols. Each action is recorded under the member who performed it, so another member can continue a task when a colleague is on leave.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={loading || rows.length === 0}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
        >
          <Icon noobserver icon="mdi:download" className="text-lg" />
          Export list
        </button>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map(([label, value, tone]) => (
          <div key={label} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-600">{label}</p>
            <p className={`text-2xl font-bold ${value > 0 ? tone : 'text-gray-900'}`}>{loading ? '–' : value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="flex items-start justify-between gap-4 px-4 pt-5 sm:px-6">
          <div>
            <h2 className="text-lg font-bold leading-6 text-gray-900">All open protocols</h2>
            <p className="mt-1 text-sm text-gray-500">Sorted by next action</p>
          </div>
          <button type="button" onClick={() => void reload()} disabled={loading} className="text-sm font-semibold text-brand hover:underline disabled:opacity-60">
            Refresh
          </button>
        </div>
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No open protocols." />
        ) : (
          <>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-y border-gray-200 bg-gray-50 text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-medium sm:px-6">Protocol</th>
                    <th className="px-3 py-3 font-medium">Principal Investigator</th>
                    <th className="px-3 py-3 font-medium">Review type</th>
                    <th className="px-3 py-3 font-medium">Stage</th>
                    <th className="px-3 py-3 font-medium">SOP due date</th>
                    <th className="px-3 py-3 font-medium">Handled by</th>
                    <th className="px-3 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {shown.map(({ protocol, step, timeline }) => {
                    const path = step.secretariatPath ?? `${basePath}/review-timelines`
                    return (
                      <tr key={protocol.id}>
                        <td className="px-4 py-3 align-top sm:px-6">
                          <p className="text-gray-900">{protocol.study_title}</p>
                          <p className="text-xs text-gray-500">{protocol.protocol_code ?? 'Code pending'}</p>
                        </td>
                        <td className="px-3 py-3 align-top text-gray-700">
                          {protocol.proponent?.full_name ?? '—'}
                          {protocol.proponent?.external_institution && <span className="block text-xs text-gray-500">External researcher</span>}
                        </td>
                        <td className="px-3 py-3 align-top text-gray-700">{protocol.review_type ? reviewTypeLabels[protocol.review_type] : '—'}</td>
                        <td className={`px-3 py-3 align-top text-xs font-semibold ${step.tone}`}>{step.label}</td>
                        <td className="px-3 py-3 align-top">
                          {timeline ? (
                            <>
                              <p className="text-gray-900">{formatDate(timeline.due_date)}</p>
                              <p className={`text-xs ${timeline.days_left < 0 ? 'text-danger' : 'text-gray-500'}`}>
                                {timeline.timeline_status === 'paused' ? 'Paused' : timeline.days_left < 0 ? `Overdue by ${-timeline.days_left} days` : `${timeline.days_left} days left`}
                              </p>
                            </>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className={`px-3 py-3 align-top ${protocol.handler ? 'text-gray-700' : 'text-gray-400'}`}>{protocol.handler?.full_name ?? 'Unassigned'}</td>
                        <td className="px-3 py-3 text-right align-top">
                          <Link to={path} className="text-sm font-bold text-brand hover:underline">Open</Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-gray-600 sm:px-6">
              <span>Showing {shown.length} of {rows.length} open protocols</span>
              <div className="flex gap-2">
                <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold disabled:opacity-50">Previous</button>
                <button type="button" disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)} className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold disabled:opacity-50">Next</button>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Recent actions by Secretariat members</h2>
          {actionsError ? (
            <p className="mt-3 text-sm text-danger">{actionsError}</p>
          ) : actions.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">No actions yet.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {actions.map((entry, index) => (
                <li key={`${entry.created_at}-${index}`} className="flex gap-3">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${index === 0 ? 'bg-brand' : 'bg-gray-300'}`} />
                  <div>
                    <p className="text-sm text-gray-900">
                      {entry.actor_name ?? 'A Secretariat member'}: {entry.action.toLowerCase()}
                      {entry.protocol_code ? ` (${entry.protocol_code})` : ''}
                    </p>
                    <p className="text-xs text-gray-500">{formatDateTime(entry.created_at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Clearances expiring</h2>
          <p className="mt-1 text-sm text-gray-500">End of the approved period the Chairperson entered. The system does not send clearance reminders.</p>
          {clearances.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">No approved protocols yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100">
              {clearances.slice(0, 5).map(({ protocol, expiry }) => {
                const days = daysUntil(expiry)
                return (
                  <li key={protocol.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-900">{protocol.protocol_code}</p>
                      <p className="truncate text-xs text-gray-500">Expires {formatDate(expiry)} · {protocol.study_title}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${days < 0 ? 'border-red-200 bg-red-50 text-red-700' : days <= 56 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-gray-200 bg-gray-50 text-gray-600'}`}>
                      {days < 0 ? 'Expired' : `${days} days`}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          <Link to={`${basePath}/review-timelines`} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
            Open review timelines
            <Icon noobserver icon="mdi:chevron-right" />
          </Link>
        </section>
      </div>
    </section>
  )
}

export default SecretariatHome
