import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import NotificationPanel from '@/features/notifications/NotificationPanel'
import type { NotificationsState } from '@/features/notifications/useNotifications'
import { dashboardRolePaths, type DashboardRole, type DashboardRoleConfig } from '../navigation'
import BrandMark from './BrandMark'
import RoleTabs from './RoleTabs'

type DashboardHeaderProps = {
  roleKey: DashboardRole
  role: DashboardRoleConfig
  roles: DashboardRole[]
  notifications: NotificationsState
  notificationsPath?: string
  menuOpen: boolean
  onOpenMenu: () => void
}

const initialsOf = (fullName: string | undefined) =>
  fullName
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

function DashboardHeader({ roleKey, role, roles, notifications, notificationsPath, menuOpen, onOpenMenu }: DashboardHeaderProps) {
  const { profile } = useAuth()
  const homePath = dashboardRolePaths[roleKey]

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 border-b border-gray-200 bg-white xl:h-12 xl:border-b-0">
      <Link
        to={homePath}
        aria-label="HAU-IRB dashboard"
        className="hidden w-50 shrink-0 items-center bg-sidebar px-4 xl:flex"
      >
        <BrandMark tone="onDark" />
      </Link>

      <div className="flex min-w-0 flex-1 items-center justify-between gap-4 px-4 md:px-8 xl:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand xl:hidden"
          >
            <Icon noobserver icon="mdi:menu" className="text-2xl" />
          </button>
          <Link to={homePath} aria-label="HAU-IRB dashboard" className="shrink-0 xl:hidden">
            <BrandMark tone="onLight" />
          </Link>
          <div className="hidden min-w-0 items-center gap-3 text-sm text-gray-500 md:flex md:pl-3 xl:pl-0">
            <span className="hidden shrink-0 xl:inline">{roles.length > 1 ? 'Dashboard tabs' : 'Signed in as'}</span>
            <RoleTabs roles={roles} tone="onLight" className="min-w-0 overflow-x-auto" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <NotificationPanel notifications={notifications} viewAllPath={notificationsPath} />
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">
            {initialsOf(profile?.full_name)}
          </span>
          <span className="hidden flex-col sm:flex">
            <span className="text-sm font-semibold leading-4 text-gray-800">{profile?.full_name ?? 'User'}</span>
            <span className="text-xs leading-4 text-gray-500">{role.label}</span>
          </span>
        </div>
      </div>
    </header>
  )
}

export default DashboardHeader
