import { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import ConfirmDialog from '@/components/ConfirmDialog'
import { EmptyState, LoadingState, Notice } from '@/components/FormStates'
import { formatDateTime } from '@/features/protocols/protocolText'
import type { DashboardRole } from '@/lib/dashboardRoles'
import { notificationTarget, notificationTypeIcons, notificationTypeLabels } from './notificationLinks'
import {
  fetchNotifications,
  hideNotification,
  markAllNotificationsRead,
  NOTIFICATIONS_CHANGED_EVENT,
  setNotificationPinned,
  setNotificationRead,
  type Notification,
} from './notificationsApi'

type Filter = 'all' | 'unread' | 'pinned'

type Category = 'all' | 'decisions' | 'submissions' | 'reviews' | 'deadlines' | 'groups'

const categoryTypes: Record<Exclude<Category, 'all'>, string[]> = {
  decisions: ['IRB Decision'],
  submissions: ['Submission Acknowledgement', 'Status Update', 'Resubmission'],
  reviews: ['Reviewer Assignment', 'Assignment Response', 'Exemption Assessment', 'Review Submitted'],
  deadlines: ['Deadline Reminder'],
  groups: ['Group Invitation', 'Group Response', 'Group Update', 'External Sign-up'],
}

const categoryLabels: Record<Category, string> = {
  all: 'All types',
  decisions: 'Decisions',
  submissions: 'Submissions',
  reviews: 'Reviews',
  deadlines: 'Deadlines',
  groups: 'Groups and accounts',
}

const inCategory = (item: Notification, key: Category) => key === 'all' || categoryTypes[key].includes(item.notification_type)

const actionButton =
  'inline-flex h-10 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60'

const sortNotifications = (list: Notification[]) =>
  [...list].sort((a, b) => {
    if (Boolean(a.pinned_at) !== Boolean(b.pinned_at)) return a.pinned_at ? -1 : 1
    if (a.pinned_at && b.pinned_at && a.pinned_at !== b.pinned_at) return a.pinned_at < b.pinned_at ? 1 : -1
    return a.created_at < b.created_at ? 1 : -1
  })

function NotificationsPage({ roleKey }: { roleKey: DashboardRole }) {
  const { user, roles } = useAuth()
  const [items, setItems] = useState<Notification[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [category, setCategory] = useState<Category>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Notification | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      setItems(await fetchNotifications(user.id))
      setErrorMessage(null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load your notifications.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  useEffect(() => {
    const onChange = () => void load()
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange)
  }, [load])

  const unread = items.filter((item) => !item.read_at).length
  const pinned = items.filter((item) => item.pinned_at).length
  const shown = useMemo(
    () => items.filter((item) => (filter === 'unread' ? !item.read_at : filter === 'pinned' ? Boolean(item.pinned_at) : true) && inCategory(item, category)),
    [category, filter, items],
  )

  const patch = (id: string, changes: Partial<Notification>) =>
    setItems((current) => sortNotifications(current.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry))))

  const run = async (item: Notification, action: () => Promise<void>, changes: Partial<Notification>, success?: string) => {
    setBusyId(item.id)
    setErrorMessage(null)
    setSuccessMessage(null)
    const previous = items
    patch(item.id, changes)
    try {
      await action()
      if (success) setSuccessMessage(success)
    } catch (error) {
      setItems(previous)
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update the notification.')
    } finally {
      setBusyId(null)
    }
  }

  const toggleRead = (item: Notification) => {
    const read = !item.read_at
    void run(item, () => setNotificationRead(item.id, read), { read_at: read ? new Date().toISOString() : null }, read ? 'Marked as read.' : 'Marked as unread.')
  }

  const togglePin = (item: Notification) => {
    const pin = !item.pinned_at
    void run(item, () => setNotificationPinned(item.id, pin), { pinned_at: pin ? new Date().toISOString() : null }, pin ? 'Pinned to the top.' : 'Unpinned.')
  }

  const confirmDelete = async () => {
    if (!deleting) return
    const target = deleting
    setBusyId(target.id)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      await hideNotification(target.id)
      setItems((current) => current.filter((entry) => entry.id !== target.id))
      setExpanded((current) => (current === target.id ? null : current))
      setSuccessMessage('Notification deleted.')
      setDeleting(null)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to delete the notification.')
      setDeleting(null)
    } finally {
      setBusyId(null)
    }
  }

  const markAll = async () => {
    if (!user) return
    setSuccessMessage(null)
    try {
      await markAllNotificationsRead(user.id)
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
      await load()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to mark your notifications as read.')
    }
  }

  const toggle = (item: Notification) => {
    const opening = expanded !== item.id
    setExpanded(opening ? item.id : null)
    if (opening && !item.read_at) {
      patch(item.id, { read_at: new Date().toISOString() })
      setNotificationRead(item.id, true).catch((error: unknown) =>
        setErrorMessage(error instanceof Error ? error.message : 'Unable to mark the notification as read.'),
      )
    }
  }

  const filters: Array<[Filter, string]> = [
    ['all', `All (${items.length})`],
    ['unread', `Unread (${unread})`],
    ['pinned', `Pinned (${pinned})`],
  ]

  return (
    <section className="mx-auto max-w-360 space-y-6 pb-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="mt-2 text-sm text-gray-600">Updates on your protocols, groups and account. Click a notification to see the details, pin it, mark it as unread or delete it.</p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={() => void markAll()}
            className="inline-flex h-10 items-center gap-1.5 self-start rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-brand hover:bg-gray-50"
          >
            <Icon noobserver icon="mdi:check-all" className="text-lg" />
            Mark all as read
          </button>
        )}
      </header>

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <div role="tablist" aria-label="Filter notifications" className="flex flex-wrap gap-2">
            {filters.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`h-9 rounded-full px-4 text-sm font-semibold ${filter === key ? 'bg-brand text-white' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div role="tablist" aria-label="Notification type" className="flex gap-x-5 gap-y-1 overflow-x-auto whitespace-nowrap border-b border-gray-200 md:flex-wrap md:overflow-visible">
            {(Object.keys(categoryLabels) as Category[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={category === key}
                onClick={() => setCategory(key)}
                className={`-mb-px border-b-2 pb-2 text-sm font-semibold ${category === key ? 'border-brand text-brand' : 'border-transparent text-gray-600 hover:text-gray-900'}`}
              >
                {categoryLabels[key]} ({items.filter((item) => inCategory(item, key)).length})
              </button>
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            {loading ? (
              <LoadingState label="Loading notifications…" />
            ) : shown.length === 0 ? (
              <EmptyState
                title={filter === 'unread' ? 'No unread notifications.' : filter === 'pinned' ? 'No pinned notifications.' : category !== 'all' ? `No ${categoryLabels[category].toLowerCase()} notifications.` : 'You have no notifications yet.'}
                description={filter === 'pinned' ? 'Open a notification and choose Pin to keep it at the top.' : undefined}
              />
            ) : (
              <ul className="divide-y divide-gray-200">
                {shown.map((item) => {
                  const open = expanded === item.id
                  const busy = busyId === item.id
                  const target = notificationTarget(item, roles, roleKey)
                  return (
                    <li key={item.id} className={item.read_at ? '' : 'bg-brand-50/60'}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => toggle(item)}
                        className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-gray-50 sm:px-6"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand">
                          <Icon noobserver icon={notificationTypeIcons[item.notification_type] ?? 'mdi:bell-outline'} className="text-lg" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">{notificationTypeLabels[item.notification_type] ?? item.notification_type}</span>
                            {item.pinned_at && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-gray-100 px-2 py-px text-[10px] font-bold text-gray-700">
                                <Icon noobserver icon="mdi:pin" className="text-xs" />
                                Pinned
                              </span>
                            )}
                            {!item.read_at && <span className="rounded-full bg-brand px-2 py-px text-[10px] font-bold text-white">New</span>}
                          </span>
                          <span className={`mt-1 block text-sm leading-5 text-gray-900 ${open ? '' : 'line-clamp-2'}`}>{item.message}</span>
                          <span className="mt-1 block text-xs text-gray-500">{formatDateTime(item.created_at)}</span>
                        </span>
                        <Icon noobserver icon={open ? 'mdi:chevron-up' : 'mdi:chevron-down'} className="mt-2 shrink-0 text-xl text-gray-400" />
                      </button>
                      {open && (
                        <div className="border-t border-gray-100 bg-gray-50 px-4 py-4 sm:px-6 sm:pl-18">
                          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Received</dt>
                              <dd className="mt-1 text-gray-900">{formatDateTime(item.created_at)}</dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Read</dt>
                              <dd className="mt-1 text-gray-900">{item.read_at ? formatDateTime(item.read_at) : 'Unread'}</dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</dt>
                              <dd className="mt-1 text-gray-900">{item.emailed_at ? `Sent ${formatDateTime(item.emailed_at)}` : 'Not emailed'}</dd>
                            </div>
                          </dl>
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            {target ? (
                              <Link
                                to={target.path}
                                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
                              >
                                {target.label}
                                <Icon noobserver icon="mdi:chevron-right" />
                              </Link>
                            ) : (
                              <p className="mr-2 text-xs text-gray-500">There is no page to open for this notification.</p>
                            )}
                            <button type="button" disabled={busy} onClick={() => togglePin(item)} className={actionButton}>
                              <Icon noobserver icon={item.pinned_at ? 'mdi:pin-off-outline' : 'mdi:pin-outline'} className="text-lg" />
                              {item.pinned_at ? 'Unpin' : 'Pin'}
                            </button>
                            <button type="button" disabled={busy} onClick={() => toggleRead(item)} className={actionButton}>
                              <Icon noobserver icon={item.read_at ? 'mdi:email-mark-as-unread' : 'mdi:email-open-outline'} className="text-lg" />
                              {item.read_at ? 'Mark as unread' : 'Mark as read'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setDeleting(item)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-danger bg-white px-4 text-sm font-semibold text-danger hover:bg-gray-50 disabled:opacity-60"
                            >
                              <Icon noobserver icon="mdi:trash-can-outline" className="text-lg" />
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="rounded-xl border border-gray-200 bg-white px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold leading-6 text-gray-900">How you are notified</h2>
          <ul className="mt-4 space-y-4 text-sm">
            <li className="flex gap-3">
              <Icon noobserver icon="mdi:bell-outline" className="mt-0.5 shrink-0 text-lg text-brand" />
              <span>
                <span className="block font-semibold text-gray-900">In the system</span>
                <span className="text-gray-600">Every update appears in the bell and on this page.</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Icon noobserver icon="mdi:email-outline" className="mt-0.5 shrink-0 text-lg text-brand" />
              <span>
                <span className="block font-semibold text-gray-900">By email</span>
                <span className="text-gray-600">A copy goes to your registered email once the IRB turns on email notifications. Each notification shows whether it was emailed.</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Icon noobserver icon="mdi:clock-alert-outline" className="mt-0.5 shrink-0 text-lg text-brand" />
              <span>
                <span className="block font-semibold text-gray-900">Deadline reminders</span>
                <span className="text-gray-600">You are reminded 3 days before a review or response is due.</span>
              </span>
            </li>
          </ul>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this notification?"
        description="It will be removed from your bell and this page. The IRB keeps a copy in its records."
        confirmLabel="Delete"
        tone="danger"
        busy={Boolean(deleting && busyId === deleting.id)}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  )
}

export default NotificationsPage
