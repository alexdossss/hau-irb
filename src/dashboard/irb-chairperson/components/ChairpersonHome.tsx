import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import { formatDate } from '@/features/protocols/protocolText'
import { reviewTypeLabels } from '@/features/review/reviewApi'
import { nextStepOf, useStaffOverview } from '@/features/review/workflowStages'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

type Workload = { user_id: string; full_name: string; active_reviews: number }

const basePath = dashboardRolePaths['irb-chairperson']

const actionLabels: Record<string, { action: string; button: string }> = {
  classification: { action: 'Classify review type', button: 'Classify' },
  assignment: { action: 'Assign a scientist and a non-scientist', button: 'Assign' },
  decision: { action: 'Consolidate and issue decision', button: 'Decide' },
  compliance: { action: 'Compliance review of the resubmission', button: 'Review' },
}

function ChairpersonHome() {
  const { protocols, timelines, loading, errorMessage } = useStaffOverview()
  const [workload, setWorkload] = useState<Workload[] | null>(null)
  const [workloadError, setWorkloadError] = useState<string | null>(null)

  const loadWorkload = useCallback(async () => {
    const { data, error } = await requireSupabaseClient().rpc('get_reviewer_workload')
    if (error) setWorkloadError(error.message)
    else setWorkload(data as Workload[])
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadWorkload)
  }, [loadWorkload])

  const actions = useMemo(
    () =>
      protocols
        .map((protocol) => ({ protocol, step: nextStepOf(protocol), timeline: timelines.get(protocol.id) }))
        .filter(({ step }) => step.party === 'chairperson')
        .sort((left, right) => (left.timeline?.due_date ?? '9999').localeCompare(right.timeline?.due_date ?? '9999')),
    [protocols, timelines],
  )

  const count = (key: string) => actions.filter(({ step }) => step.key === key).length
  const overdueDecisions = actions.filter(({ step, timeline }) => (step.key === 'decision' || step.key === 'compliance') && timeline && timeline.days_left < 0).length
  const maxLoad = Math.max(3, ...(workload ?? []).map((row) => row.active_reviews))

  const tiles: Array<{ label: string; value: string; note: string; tone: string }> = [
    { label: 'Awaiting classification', value: String(count('classification')), note: 'Also open to the Secretariat', tone: 'text-amber-700' },
    { label: 'Awaiting reviewer assignment', value: String(count('assignment')), note: 'Expedited or Full review', tone: 'text-amber-700' },
    { label: 'Awaiting your decision', value: String(count('decision') + count('compliance')), note: overdueDecisions ? `${overdueDecisions} overdue` : 'None overdue', tone: overdueDecisions ? 'text-danger' : 'text-gray-500' },
    { label: 'Full-board meeting', value: '—', note: 'Full-board meetings come in Sprint 3', tone: 'text-violet-700' },
  ]

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Chairperson dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">Protocols that need your action, reviewer workload, and the full-board meeting.</p>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-600">{tile.label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{loading ? '–' : tile.value}</p>
            <p className={`mt-1 text-xs ${tile.tone}`}>{tile.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-xl border border-gray-200 bg-white">
          <h2 className="px-4 pt-5 text-lg font-bold leading-6 text-gray-900 sm:px-6">Needs your action</h2>
          {loading ? (
            <LoadingState label="Loading protocols…" />
          ) : actions.length === 0 ? (
            <EmptyState title="Nothing needs your action." />
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-y border-gray-200 bg-gray-50 text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-medium sm:px-6">Protocol</th>
                    <th className="px-3 py-3 font-medium">Action</th>
                    <th className="px-3 py-3 font-medium">Review type</th>
                    <th className="px-3 py-3 font-medium">Due</th>
                    <th className="px-3 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {actions.map(({ protocol, step, timeline }) => {
                    const labels = actionLabels[step.key] ?? { action: step.label, button: 'Open' }
                    return (
                      <tr key={protocol.id}>
                        <td className="px-4 py-3 align-top sm:px-6">
                          <p className="text-gray-900">{protocol.study_title}</p>
                          <p className="text-xs text-gray-500">{protocol.protocol_code}</p>
                        </td>
                        <td className="px-3 py-3 align-top text-gray-700">{labels.action}</td>
                        <td className="px-3 py-3 align-top text-gray-700">{protocol.review_type ? reviewTypeLabels[protocol.review_type] : '—'}</td>
                        <td className="px-3 py-3 align-top">
                          {timeline ? (
                            <>
                              <p className="text-gray-900">{formatDate(timeline.due_date)}</p>
                              <p className={`text-xs ${timeline.days_left < 0 ? 'text-danger' : 'text-gray-500'}`}>
                                {timeline.days_left < 0 ? `Overdue by ${-timeline.days_left} days` : `${timeline.days_left} days left`}
                              </p>
                            </>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right align-top">
                          <Link to={step.chairPath ?? basePath} className="inline-flex h-9 items-center rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                            {labels.button}
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Reviewer workload</h2>
            <p className="mt-1 text-sm text-gray-500">Active reviews per reviewer</p>
            {workloadError ? (
              <p role="alert" className="mt-3 text-sm text-danger">{workloadError}</p>
            ) : !workload ? (
              <p className="mt-3 text-sm text-gray-500">Loading…</p>
            ) : workload.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No IRB Board Members yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {workload.map((row) => (
                  <li key={row.user_id} className="flex items-center gap-3 text-sm">
                    <span className="w-52 shrink-0 truncate text-gray-800" title={row.full_name}>{row.full_name}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <span className="block h-full rounded-full bg-brand" style={{ width: `${(row.active_reviews / maxLoad) * 100}%` }} />
                    </span>
                    <span className="w-5 text-right text-gray-700">{row.active_reviews}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link to={`${basePath}/reviewer-assignment`} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
              Open reviewer assignment
              <Icon noobserver icon="mdi:chevron-right" />
            </Link>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
            <h2 className="text-lg font-bold leading-6 text-gray-900">Full-board meeting</h2>
            <p className="mt-2 text-sm text-gray-600">No meeting scheduled. Full-board meetings, agendas and attendance come in Sprint 3.</p>
          </section>
        </aside>
      </div>
    </section>
  )
}

export default ChairpersonHome
