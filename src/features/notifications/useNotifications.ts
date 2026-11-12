import { useCallback, useEffect, useState } from 'react'
import {
  countUnreadNotifications,
  fetchRecentNotifications,
  markAllNotificationsRead,
  type Notification,
} from './notificationsApi'

export type NotificationsState = {
  recent: Notification[]
  unreadCount: number
  loading: boolean
  errorMessage: string | null
  reload: () => Promise<void>
  markAllRead: () => Promise<void>
}

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)

export function useNotifications(userId: string | undefined): NotificationsState {
  const [recent, setRecent] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!userId) return
    setErrorMessage(null)
    try {
      const [items, count] = await Promise.all([
        fetchRecentNotifications(userId),
        countUnreadNotifications(userId),
      ])
      setRecent(items)
      setUnreadCount(count)
    } catch (error) {
      setErrorMessage(errorText(error, 'Unable to load your notifications.'))
    } finally {
      setLoading(false)
    }
  }, [userId])

  const markAllRead = useCallback(async () => {
    if (!userId) return
    setErrorMessage(null)
    try {
      await markAllNotificationsRead(userId)
      await reload()
    } catch (error) {
      setErrorMessage(errorText(error, 'Unable to mark your notifications as read.'))
    }
  }, [reload, userId])

  useEffect(() => {
    void Promise.resolve().then(reload)
  }, [reload])

  return { recent, unreadCount, loading, errorMessage, reload, markAllRead }
}
