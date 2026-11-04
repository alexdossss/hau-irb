import { Icon } from '@iconify-icon/react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import {
  dashboardRoleLabels,
  dashboardRolePaths,
  type DashboardRole,
  type DashboardRoleConfig,
} from '../navigation'

type DashboardNavbarProps = {
  roleKey: DashboardRole
  role: DashboardRoleConfig
  roles: DashboardRole[]
}

function DashboardNavbar({ roleKey, role, roles }: DashboardNavbarProps) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const initials = profile?.full_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/signin', { replace: true })
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out.')
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-20 flex h-12 bg-white">
        <Link
          to={dashboardRolePaths[roleKey]}
          className="flex w-50 shrink-0 items-center gap-2.5 bg-[#4a0f1b] px-4 text-white"
          aria-label="HAU-IRB dashboard"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#d4a31b] text-[#4a0f1b]">
            <Icon noobserver icon="mdi:shield-check" className="text-lg" />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-sm font-bold leading-4">HAU-IRB</span>
            <span className="text-[11px] leading-3 text-white/65">Ethics Review System</span>
          </span>
        </Link>

        <div className="flex min-w-0 flex-1 items-center justify-between px-6">
          <div className="flex min-w-0 items-center gap-3 text-sm text-slate-500">
            {roles.length > 1 ? <span className="shrink-0">Dashboard tabs</span> : <span className="shrink-0">Signed in as</span>}
            <div className="flex items-center gap-2 overflow-x-auto">
              {roles.map((assignedRole) => (
                <NavLink
                  key={assignedRole}
                  to={dashboardRolePaths[assignedRole]}
                  className={({ isActive }) =>
                    `shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${
                      isActive
                        ? 'border-[#f0c3c8] bg-[#fff5f6] text-[#921f32]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  {dashboardRoleLabels[assignedRole]}
                </NavLink>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600"
            >
              <Icon noobserver icon="mdi:bell-outline" className="text-lg" />
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-red-500" />
            </button>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fff0f1] text-xs font-semibold text-[#921f32]">
              {initials}
            </span>
            <span className="hidden flex-col sm:flex">
              <span className="text-sm font-semibold leading-4 text-slate-800">{profile?.full_name ?? 'User'}</span>
              <span className="text-xs leading-4 text-slate-500">{role.label}</span>
            </span>
            <Icon noobserver icon="mdi:chevron-down" className="text-sm text-slate-500" />
          </div>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-12 z-10 flex w-50 flex-col bg-[#4a0f1b] px-2 pb-5 pt-4 text-white">
        <p className="mb-3 px-2 text-sm font-semibold uppercase tracking-wide text-white/55">
          {role.label}
        </p>
        <nav aria-label={`${role.label} navigation`} className="space-y-2.25">
          {role.navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-base transition-colors ${
                  isActive
                    ? 'bg-[#781d30] font-semibold text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon noobserver icon={item.icon} className="shrink-0 text-xl" />
              <span className="min-w-0 flex-1">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <nav aria-label="Account navigation" className="mt-auto space-y-2.25 border-t border-white/10 pt-3">
          <NavLink
            to={`${dashboardRolePaths[roleKey]}/account`}
            className="flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-base text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon noobserver icon="mdi:account-outline" className="shrink-0 text-xl" />
            <span>My account</span>
          </NavLink>
          {role.accountNavigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className="flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-base text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Icon noobserver icon={item.icon} className="shrink-0 text-xl" />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-base text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon noobserver icon="mdi:logout" className="shrink-0 text-xl" />
            <span>Sign out</span>
          </button>
          {signOutError && <p role="alert" className="px-2 text-xs text-red-200">{signOutError}</p>}
        </nav>
      </aside>
    </>
  )
}

export default DashboardNavbar
