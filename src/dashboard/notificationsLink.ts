import type { DashboardNavigationLink, DashboardRoleConfig } from './navigation'

export const isNotificationsLink = (item: DashboardNavigationLink) => item.path.endsWith('/notifications')

export const findNotificationsPath = (role: DashboardRoleConfig) => role.navigation.find(isNotificationsLink)?.path
