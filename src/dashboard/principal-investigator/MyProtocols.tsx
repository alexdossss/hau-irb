import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
import { Toast } from '@/components/Toast'
import { useToast } from '@/components/useToast'
import { formDownloadUrl, officialForms, type OfficialForm } from '@/features/protocols/officialForms'
import StatusBadge from '@/features/protocols/StatusBadge'
import {
  editableStatuses,
  editorPath,
  progressLabel,
  formatDate,
  formatDateTime,
  nextStepLabels,
  progressGroups,
  statusLabels,
  type Protocol,
  type ProtocolStatus,
  type StatusHistoryEntry,
} from '@/features/protocols/protocolText'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { requireSupabaseClient } from '@/lib/supabase'

export type ApplicantRole = 'principal-investigator' | 'co-investigator'

type Filter = 'all' | 'inProgress' | 'approved' | 'closed'

const filters: Array<{ key: Filter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'inProgress', label: 'In progress' },
  { key: 'approved', label: 'Approved' },
  { key: 'closed', label: 'Closed' },
]

const inGroup = (group: readonly ProtocolStatus[], status: ProtocolStatus) => group.includes(status)

function MyProtocols({ roleKey }: { roleKey: ApplicantRole }) {
  const { user } = useAuth()
  const { toast, show: showToast, hide: hideToast } = useToast()
  const [protocols, setProtocols] = useState<Protocol[]>([])
  const [activity, setActivity] = useState<StatusHistoryEntry[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const basePath = dashboardRolePaths[roleKey]

  const loadProtocols = useCallback(async () => {
    if (!user) return
    const client = requireSupabaseClient()
    try {
      const { data, error } = await client.from('protocols').select('*').eq('pi_user_id', user.id).order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)
      setProtocols(data)
      if (data.length > 0) {
        const history = await client
          .from('protocol_status_history')
          .select('*')
          .in('protocol_id', data.map((protocol) => protocol.id))
          .order('entered_at', { ascending: false })
          .limit(4)
        if (history.error) throw new Error(history.error.message)
        setActivity(history.data)
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your protocols.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void Promise.resolve().then(loadProtocols)
  }, [loadProtocols])

  const counts = useMemo(
    () => ({
      inProgress: protocols.filter((protocol) => inGroup(progressGroups.inProgress, protocol.status)).length,
      approved: protocols.filter((protocol) => inGroup(progressGroups.approved, protocol.status)).length,
      draft: protocols.filter((protocol) => inGroup(progressGroups.draft, protocol.status)).length,
      closed: protocols.filter((protocol) => inGroup(progressGroups.closed, protocol.status)).length,
    }),
    [protocols],
  )

  const visible = filter === 'all' ? protocols : protocols.filter((protocol) => inGroup(progressGroups[filter], protocol.status) || (filter === 'inProgress' && protocol.status === 'draft'))

  const titleOf = (protocolId: string) => protocols.find((protocol) => protocol.id === protocolId)?.study_title || 'Untitled draft'

  const download = (form: OfficialForm) => {
    const url = formDownloadUrl(form)
    if (!url) {
      showToast({ tone: 'error', message: `${form.name} (${form.code}) is not available for download yet.` })
      return
    }
    showToast({ tone: 'info', message: `Downloading ${form.name} (${form.code})…` })
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const columns: TableColumn<Protocol>[] = [
    {
      key: 'protocol',
      header: 'Protocol',
      className: 'max-w-sm',
      cell: (protocol) => (
        <div className="min-w-0">
          <p className="text-sm text-gray-900 md:line-clamp-2">{protocol.study_title || 'Untitled draft'}</p>
          <p className="mt-1 text-xs text-gray-500">
            {protocol.protocol_code ?? 'Code pending'}
            {protocol.submitted_at ? ` · Submitted ${formatDate(protocol.submitted_at)}` : ' · Not submitted'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (protocol) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={protocol.status} />
          <span className="text-xs text-gray-500">{progressLabel(protocol)}</span>
        </div>
      ),
    },
    { key: 'next', header: 'Next step', className: 'max-w-xs text-sm text-gray-700', cell: (protocol) => nextStepLabels[protocol.status] },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      mobileLabel: false,
      cell: (protocol) => {
        const editable = editableStatuses.includes(protocol.status)
        return (
          <Link
            to={editable ? editorPath(basePath, protocol) : `${basePath}/my-protocols/${protocol.id}`}
            className="inline-flex min-h-10 w-full items-center justify-center whitespace-nowrap rounded-md border border-gray-300 px-3 py-2 text-sm font-bold text-brand hover:bg-gray-50 md:w-auto xl:min-h-0 xl:border-0 xl:px-0 xl:py-0 xl:hover:underline"
          >
            {editable ? 'Continue' : 'View'}
          </Link>
        )
      },
    },
  ]

  const stats = [
    { label: 'Protocols in progress', value: counts.inProgress },
    { label: 'Approved and active', value: counts.approved },
    { label: 'Drafts', value: counts.draft },
    { label: 'Closed', value: counts.closed },
  ]

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">My protocols</h1>
          <p className="mt-2 max-w-3xl text-sm leading-5 text-gray-600">
            Protocols you lead as Principal Investigator. The HAU-IRB sends its messages about each protocol to you; Co-Investigators in your group are only informed.
          </p>
        </div>
        <Link
          to={`${basePath}/new-protocol`}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
        >
          <Icon noobserver icon="mdi:plus" className="text-lg" />
          New submission
        </Link>
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-4 md:flex-col md:items-start md:justify-start md:gap-1 xl:px-5">
            <dt className="text-sm text-gray-600">{stat.label}</dt>
            <dd className="text-[28px] font-bold leading-8 text-gray-900 md:order-2">{loading ? '–' : stat.value}</dd>
          </div>
        ))}
      </dl>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-4 px-4 pb-4 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div>
            <h2 className="text-lg font-bold leading-6 text-gray-900">Protocols</h2>
            <p className="mt-1 text-sm text-gray-500">All protocols where you are the Principal Investigator</p>
          </div>
          <div role="tablist" aria-label="Filter protocols" className="inline-flex w-fit rounded-lg bg-gray-100 p-1">
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                onClick={() => setFilter(item.key)}
                className={`h-8 rounded-md px-3 text-sm font-semibold ${filter === item.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : protocols.length === 0 ? (
          <EmptyState title="You have no protocols yet." description="Start a new submission to prepare your protocol." />
        ) : visible.length === 0 ? (
          <EmptyState title="No protocols in this view." />
        ) : (
          <ResponsiveTable label="My protocols" rows={visible} rowKey={(protocol) => protocol.id} columns={columns} className="border-t border-gray-200" />
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_432px]">
        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">Activity appears here once you save or submit a protocol.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {activity.map((entry, index) => (
                <li key={entry.id} className="flex items-start gap-4">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${index === 0 ? 'bg-brand' : 'bg-gray-300'}`} />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-900">{statusLabels[entry.status]}: {titleOf(entry.protocol_id)}</p>
                    <p className="text-xs text-gray-500">{formatDateTime(entry.entered_at)}{entry.note ? ` · ${entry.note}` : ''}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">Forms</h2>
          <p className="mt-1 text-sm text-gray-500">Download the current version, fill it in, then upload it</p>
          <ul className="mt-4 space-y-3">
            {officialForms.map((form) => (
              <li key={form.code} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand">
                  <Icon noobserver icon="mdi:file-document-outline" className="text-xl" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-900">{form.name}</p>
                  <p className="text-xs text-gray-500">{form.code}</p>
                </div>
                <button
                  type="button"
                  onClick={() => download(form)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 text-sm font-bold text-brand hover:underline xl:min-h-0"
                >
                  <Icon noobserver icon="mdi:download-outline" className="text-lg" />
                  Download
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Toast toast={toast} onClose={hideToast} />
    </section>
  )
}

export default MyProtocols
