import { useState, type ReactNode } from 'react'
import { useAuth } from '@/auth/useAuth'
import { useNotifications } from '@/features/notifications/useNotifications'
import type { DashboardRole, DashboardRoleConfig } from '../navigation'
import { findNotificationsPath } from '../notificationsLink'
import { Link, useLocation } from 'react-router-dom'
import { dashboardRolePaths } from '../navigation'
import BrandMark from './BrandMark'
import DashboardFooter from './DashboardFooter'
import DashboardHeader from './DashboardHeader'
import NavDrawer from './NavDrawer'
import useCloseOnDesktop from './useCloseOnDesktop'
import RoleTabs from './RoleTabs'
import SidebarNav from './SidebarNav'

type DashboardLayoutProps = {
  roleKey: DashboardRole
  role: DashboardRoleConfig
  roles: DashboardRole[]
  children: ReactNode
}

function DashboardLayout({ roleKey, role, roles, children }: DashboardLayoutProps) {
  const { user } = useAuth()
  const notifications = useNotifications(user?.id)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)
  useCloseOnDesktop(closeMenu)
  const notificationsPath = findNotificationsPath(role)
  const { pathname } = useLocation()
  const pageTitle = [...role.navigation].sort((left, right) => right.path.length - left.path.length).find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))?.label ?? role.label

  return (
    <div className="min-h-screen bg-page font-sans text-gray-800">
      <DashboardHeader
        roleKey={roleKey}
        role={role}
        roles={roles}
        notifications={notifications}
        notificationsPath={notificationsPath}
        menuOpen={menuOpen}
        pageTitle={pageTitle}
        onOpenMenu={() => setMenuOpen(true)}
      />

      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col bg-sidebar px-3 pb-6 text-sidebar-foreground xl:flex">
        <Link to={dashboardRolePaths[roleKey]} aria-label="HAU-IRB dashboard" className="-mx-3 flex h-16 shrink-0 items-center px-6">
          <BrandMark tone="onDark" />
        </Link>
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <SidebarNav roleKey={roleKey} role={role} unreadCount={notifications.unreadCount} placement="sidebar" />
        </div>
      </aside>

      <NavDrawer open={menuOpen} onOpenChange={setMenuOpen}>
        {roles.length > 1 && (
          <div className="mb-5 px-2 md:hidden">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/55">Dashboard tabs</p>
            <RoleTabs roles={roles} tone="onDark" onNavigate={closeMenu} className="flex-wrap" />
          </div>
        )}
        <SidebarNav roleKey={roleKey} role={role} unreadCount={notifications.unreadCount} placement="drawer" onNavigate={closeMenu} />
      </NavDrawer>

      <main className="min-h-[60vh] px-4 pb-4 pt-6 md:px-6 xl:ml-64 xl:min-h-[calc(100vh-10rem)] xl:px-8 xl:pt-24">{children}</main>
      <DashboardFooter />
    </div>
  )
}

export default DashboardLayout
