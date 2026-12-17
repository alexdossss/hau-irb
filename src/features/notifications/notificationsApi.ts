import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase.types'

export type Notification = Database['public']['Tables']['notifications']['Row']

export const RECENT_NOTIFICATION_LIMIT = 5

export async function fetchRecentNotifications(userId: string) {
  const { data, error } = await requireSupabaseClient()
    .from('notifications')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(RECENT_NOTIFICATION_LIMIT)
  if (error) throw new Error(error.message)
  return data
}

export async function countUnreadNotifications(userId: string) {
  const { count, error } = await requireSupabaseClient()
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_user_id', userId)
    .is('read_at', null)
  if (error) throw new Error(error.message)
  return count ?? 0
}

export async function markAllNotificationsRead(userId: string) {
  const { error } = await requireSupabaseClient()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_user_id', userId)
    .is('read_at', null)
  if (error) throw new Error(error.message)
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
}

export const NOTIFICATIONS_CHANGED_EVENT = 'hau-irb:notifications-changed'

export async function fetchNotifications(userId: string, limit = 100) {
  const { data, error } = await requireSupabaseClient()
    .from('notifications')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('pinned_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(error.message)
  return data
}

async function callNotificationAction(action: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await action
  if (error) throw new Error(error.message)
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
}

export function setNotificationRead(id: string, read: boolean) {
  return callNotificationAction(requireSupabaseClient().rpc('set_notification_read', { p_notification_id: id, p_read: read }))
}

export function markNotificationRead(id: string) {
  return setNotificationRead(id, true)
}

export function setNotificationPinned(id: string, pinned: boolean) {
  return callNotificationAction(requireSupabaseClient().rpc('set_notification_pinned', { p_notification_id: id, p_pinned: pinned }))
}

export function hideNotification(id: string) {
  return callNotificationAction(requireSupabaseClient().rpc('hide_notification', { p_notification_id: id }))
}
