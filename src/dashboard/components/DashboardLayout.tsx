import { useState, type ReactNode } from 'react'
import { useAuth } from '@/auth/useAuth'
import { useNotifications } from '@/features/notifications/useNotifications'
import type { DashboardRole, DashboardRoleConfig } from '../navigation'
import { findNotificationsPath } from '../notificationsLink'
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

  return (
    <div className="min-h-screen bg-page font-sans text-gray-800">
      <DashboardHeader
        roleKey={roleKey}
        role={role}
        roles={roles}
        notifications={notifications}
        notificationsPath={notificationsPath}
        menuOpen={menuOpen}
        onOpenMenu={() => setMenuOpen(true)}
      />

      <aside className="fixed bottom-0 left-0 top-12 z-10 hidden w-50 flex-col bg-sidebar px-2 pb-5 pt-4 text-sidebar-foreground xl:flex">
        <SidebarNav roleKey={roleKey} role={role} unreadCount={notifications.unreadCount} placement="sidebar" />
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

      <main className="min-h-screen px-4 pb-8 pt-22 md:px-8 xl:ml-50 xl:px-6 xl:pt-18">{children}</main>
    </div>
  )
}

export default DashboardLayout
