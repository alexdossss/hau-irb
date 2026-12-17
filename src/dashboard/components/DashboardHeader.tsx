import { Icon } from '@iconify-icon/react'
import { Link } from 'react-router-dom'
import SealLogo from '@/components/SealLogo'
import NotificationPanel from '@/features/notifications/NotificationPanel'
import type { NotificationsState } from '@/features/notifications/useNotifications'
import { dashboardRolePaths, type DashboardRole, type DashboardRoleConfig } from '../navigation'
import AccountMenu from './AccountMenu'
import RoleTabs from './RoleTabs'

type DashboardHeaderProps = {
  roleKey: DashboardRole
  role: DashboardRoleConfig
  roles: DashboardRole[]
  notifications: NotificationsState
  notificationsPath?: string
  menuOpen: boolean
  pageTitle: string
  onOpenMenu: () => void
}

function DashboardHeader({ roleKey, role, roles, notifications, notificationsPath, menuOpen, pageTitle, onOpenMenu }: DashboardHeaderProps) {
  const homePath = dashboardRolePaths[roleKey]

  return (
    <header className="relative z-30 xl:fixed xl:inset-x-0 xl:left-64 xl:top-0 xl:h-16 xl:border-b xl:border-gray-200 xl:bg-white">
      <div className="flex h-16 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 md:px-6 xl:hidden">
        <Link to={homePath} aria-label="HAU-IRB dashboard" className="flex min-w-0 items-center gap-2.5">
          <SealLogo className="h-10 w-10" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-bold uppercase leading-4 tracking-wide text-gray-900">Holy Angel University</span>
            <span className="truncate text-xs leading-4 text-gray-500">HAU-IRB Ethics Review System</span>
          </span>
        </Link>
        <AccountMenu accountPath={`${homePath}/my-account`} roleLabel={role.label} />
      </div>

      <div className="flex h-13 items-center justify-between gap-3 bg-sidebar px-4 text-white md:px-6 xl:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-md hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold"
          >
            <Icon noobserver icon="mdi:menu" className="text-2xl" />
          </button>
          <p className="truncate text-base font-bold">{pageTitle}</p>
        </div>
        <NotificationPanel notifications={notifications} viewAllPath={notificationsPath} variant="count" />
      </div>

      <div className="flex h-8 items-center justify-between gap-3 border-b border-brand-100 bg-brand-50 px-4 md:px-6 xl:hidden">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-brand">{role.label}</p>
        <RoleTabs roles={roles} tone="onLight" compact className="hidden min-w-0 overflow-x-auto md:flex" />
      </div>

      <div className="hidden h-16 min-w-0 items-center justify-between gap-4 px-8 xl:flex">
        <div className="flex min-w-0 items-center gap-3 text-sm text-gray-500">
          <span className="shrink-0">{roles.length > 1 ? 'Dashboard tabs' : 'Signed in as'}</span>
          <RoleTabs roles={roles} tone="onLight" className="min-w-0 overflow-x-auto" />
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <NotificationPanel notifications={notifications} viewAllPath={notificationsPath} />
          <AccountMenu accountPath={`${homePath}/my-account`} roleLabel={role.label} />
        </div>
      </div>
    </header>
  )
}

export default DashboardHeader
