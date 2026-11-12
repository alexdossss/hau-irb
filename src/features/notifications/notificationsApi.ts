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
  if (error) throw error
  return data
}

export async function countUnreadNotifications(userId: string) {
  const { count, error } = await requireSupabaseClient()
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_user_id', userId)
    .is('read_at', null)
  if (error) throw error
  return count ?? 0
}

export async function markAllNotificationsRead(userId: string) {
  const { error } = await requireSupabaseClient()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_user_id', userId)
    .is('read_at', null)
  if (error) throw error
}
