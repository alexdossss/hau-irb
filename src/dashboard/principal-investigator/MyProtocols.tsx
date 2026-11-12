import { useCallback, useEffect, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import ResponsiveTable, { type TableColumn } from '@/components/ResponsiveTable'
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

  const newProtocolLink = (
    <Link
      to={`${basePath}/new-protocol`}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark"
    >
      <Icon noobserver icon="mdi:file-plus-outline" className="text-lg" />
      New protocol
    </Link>
  )

  const columns: TableColumn<Protocol>[] = [
    { key: 'code', header: 'Protocol code', className: 'font-semibold text-gray-800', cell: (protocol) => protocol.protocol_code ?? 'Not yet coded' },
    {
      key: 'title',
      header: 'Study title',
      className: 'max-w-md text-gray-800',
      cell: (protocol) => <span className="md:block md:truncate">{protocol.study_title || 'Untitled draft'}</span>,
    },
    { key: 'status', header: 'Status', cell: (protocol) => <StatusBadge status={protocol.status} /> },
    {
      key: 'submitted',
      header: 'Submitted',
      className: 'text-gray-600',
      cell: (protocol) => (protocol.submitted_at ? formatDate(protocol.submitted_at) : 'Not submitted'),
    },
    { key: 'updated', header: 'Last updated', className: 'text-gray-600', cell: (protocol) => formatDate(protocol.updated_at) },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      mobileLabel: false,
      cell: (protocol) => {
        const editable = editableStatuses.includes(protocol.status)
        return (
          <Link
            to={editable ? `${basePath}/new-protocol/${protocol.id}` : `${basePath}/my-protocols/${protocol.id}`}
            className="inline-flex min-h-10 w-full items-center justify-center whitespace-nowrap rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 md:w-auto xl:min-h-0"
          >
            {editable ? 'Continue' : 'View status'}
          </Link>
        )
      },
    },
  ]

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 pb-10">
      <header className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">My protocols</h1>
          <p className="mt-2 text-sm text-gray-600 sm:text-base">Protocols you lead as Principal Investigator, from draft to decision.</p>
        </div>
        {newProtocolLink}
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <LoadingState label="Loading protocols…" />
        ) : protocols.length === 0 ? (
          <EmptyState title="You have no protocols yet." description="Start a new protocol to prepare your submission." />
        ) : (
          <ResponsiveTable label="My protocols" rows={protocols} rowKey={(protocol) => protocol.id} columns={columns} />
        )}
      </section>
    </section>
  )
}

export default MyProtocols
