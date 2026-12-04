import { Popover } from '@base-ui/react/popover'
import { Icon } from '@iconify-icon/react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { isDashboardRole } from '@/lib/dashboardRoles'
import { notificationTarget } from './notificationLinks'
import { markNotificationRead } from './notificationsApi'
import { formatDateTime } from '@/features/protocols/protocolText'
import type { NotificationsState } from './useNotifications'

type NotificationPanelProps = {
  notifications: NotificationsState
  viewAllPath?: string
  variant?: 'icon' | 'count'
}

function NotificationPanel({ notifications, viewAllPath, variant = 'icon' }: NotificationPanelProps) {
  const [open, setOpen] = useState(false)
  const [marking, setMarking] = useState(false)
  const { recent, unreadCount, loading, errorMessage, reload, markAllRead } = notifications
  const hasUnread = unreadCount > 0
  const { roles } = useAuth()
  const { role } = useParams()
  const currentRole = isDashboardRole(role) ? role : roles[0]

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen) void reload()
  }

  const handleMarkAllRead = async () => {
    if (marking) return
    setMarking(true)
    try {
      await markAllRead()
    } finally {
      setMarking(false)
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        aria-label={hasUnread ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        className={
          variant === 'count'
            ? 'flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-sidebar focus-visible:outline-2 focus-visible:outline-gold'
            : 'relative flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 xl:border xl:border-gray-200 focus-visible:outline-2 focus-visible:outline-brand data-popup-open:bg-gray-100'
        }
      >
        {variant === 'count' ? (
          unreadCount
        ) : (
          <>
            <Icon noobserver icon="mdi:bell-outline" className="text-xl" />
            {hasUnread && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-white" />}
          </>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} collisionPadding={16} className="z-50">
          <Popover.Popup className="w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg outline-none">
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
              <Popover.Title className="text-base font-semibold text-gray-900">Notifications</Popover.Title>
              {hasUnread && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  disabled={marking}
                  className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline disabled:opacity-50"
                >
                  <Icon noobserver icon="mdi:check" />
                  Mark all as read
                </button>
              )}
            </div>

            {errorMessage && <p role="alert" className="border-b border-gray-200 bg-danger-bg px-4 py-2 text-sm text-danger">{errorMessage}</p>}

            {loading && recent.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500">Loading notifications…</p>
            ) : recent.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500">You have no notifications yet.</p>
            ) : (
              <ul className="max-h-[min(420px,60vh)] divide-y divide-gray-200 overflow-y-auto">
                {recent.map((item) => (
                  <li key={item.id} className={item.read_at ? '' : 'bg-brand-50/60'}>
                    <Link
                      to={(currentRole && notificationTarget(item, roles, currentRole)?.path) || viewAllPath || '#'}
                      onClick={() => {
                        setOpen(false)
                        if (!item.read_at) void markNotificationRead(item.id).catch(() => undefined)
                      }}
                      className="flex gap-3 px-4 py-3 hover:bg-gray-50"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read_at ? 'bg-transparent' : 'bg-brand'}`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm leading-5 text-gray-900">
                          {!item.read_at && <span className="sr-only">Unread: </span>}
                          {item.message}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">{formatDateTime(item.created_at)}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {viewAllPath && (
              <Link
                to={viewAllPath}
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-1 border-t border-gray-200 px-4 py-3 text-sm font-semibold text-brand hover:bg-gray-50"
              >
                View all notifications
                <Icon noobserver icon="mdi:chevron-right" />
              </Link>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export default NotificationPanel
