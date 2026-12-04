import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  countUnreadNotifications,
  fetchRecentNotifications,
  markAllNotificationsRead,
  NOTIFICATIONS_CHANGED_EVENT,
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

  const { pathname } = useLocation()
  const latestRequest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latestRequest.current
    const isStale = () => request !== latestRequest.current
    if (!userId) return
    try {
      const [items, count] = await Promise.all([
        fetchRecentNotifications(userId),
        countUnreadNotifications(userId),
      ])
      if (isStale()) return
      setRecent(items)
      setUnreadCount(count)
      setErrorMessage(null)
    } catch (error) {
      if (!isStale()) setErrorMessage(errorText(error, 'Unable to load your notifications.'))
    } finally {
      if (!isStale()) setLoading(false)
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
  }, [reload, pathname])

  useEffect(() => {
    const onChange = () => void reload()
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange)
  }, [reload])

  useEffect(
    () => () => {
      latestRequest.current++
    },
    [],
  )

  return { recent, unreadCount, loading: Boolean(userId) && loading, errorMessage, reload, markAllRead }
}
