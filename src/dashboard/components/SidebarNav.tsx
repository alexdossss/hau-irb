import { Icon } from '@iconify-icon/react'
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { dashboardRolePaths, type DashboardRole, type DashboardRoleConfig } from '../navigation'
import { isNotificationsLink } from '../notificationsLink'

type SidebarNavProps = {
  roleKey: DashboardRole
  role: DashboardRoleConfig
  unreadCount: number
  placement: 'sidebar' | 'drawer'
  onNavigate?: () => void
}

const linkBase = 'flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-base transition-colors'
const idleLink = `${linkBase} text-white/75 hover:bg-white/10 hover:text-white`
const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${linkBase} bg-sidebar-accent font-semibold text-white` : idleLink

function SidebarNav({ roleKey, role, unreadCount, placement, onNavigate }: SidebarNavProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [signOutError, setSignOutError] = useState<string | null>(null)

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/signin', { replace: true })
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out.')
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="mb-3 px-2 text-sm font-semibold uppercase tracking-wide text-white/55">{role.label}</p>
      <nav aria-label={`${role.label} navigation`} className="space-y-2.25">
        {role.navigation.map((item) => {
          const showUnread = isNotificationsLink(item) && unreadCount > 0
          return (
            <NavLink key={item.path} to={item.path} end={item.end} onClick={onNavigate} className={navLinkClass}>
              <Icon noobserver icon={item.icon} className="shrink-0 text-xl" />
              <span className="min-w-0 flex-1">{item.label}</span>
              {showUnread && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-xs font-bold text-sidebar">
                  {unreadCount}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      <nav aria-label="Account navigation" className={`${placement === 'sidebar' ? 'mt-auto' : 'mt-6'} space-y-2.25 border-t border-sidebar-border pt-3`}>
        <NavLink to={`${dashboardRolePaths[roleKey]}/account`} onClick={onNavigate} className={navLinkClass}>
          <Icon noobserver icon="mdi:account-outline" className="shrink-0 text-xl" />
          <span>My account</span>
        </NavLink>
        {role.accountNavigation.map((item) => (
          <NavLink key={item.path} to={item.path} onClick={onNavigate} className={navLinkClass}>
            <Icon noobserver icon={item.icon} className="shrink-0 text-xl" />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button type="button" onClick={() => void handleSignOut()} className={`${idleLink} w-full text-left`}>
          <Icon noobserver icon="mdi:logout" className="shrink-0 text-xl" />
          <span>Sign out</span>
        </button>
        {signOutError && <p role="alert" className="px-2 text-xs text-red-200">{signOutError}</p>}
      </nav>
    </div>
  )
}

export default SidebarNav
