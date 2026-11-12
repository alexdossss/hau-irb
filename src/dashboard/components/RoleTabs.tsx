import { NavLink } from 'react-router-dom'
import { dashboardRoleLabels, dashboardRolePaths, type DashboardRole } from '../navigation'

type RoleTabsProps = {
  roles: DashboardRole[]
  tone: 'onDark' | 'onLight'
  onNavigate?: () => void
  className?: string
}

const toneClasses = {
  onLight: {
    active: 'border-brand-200 bg-brand-50 text-brand',
    idle: 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50',
  },
  onDark: {
    active: 'border-gold bg-sidebar-accent text-white',
    idle: 'border-white/20 text-white/75 hover:bg-white/10 hover:text-white',
  },
}

function RoleTabs({ roles, tone, onNavigate, className = '' }: RoleTabsProps) {
  const classes = toneClasses[tone]
  return (
    <nav aria-label="Dashboard tabs" className={`flex items-center gap-2 ${className}`}>
      {roles.map((role) => (
        <NavLink
          key={role}
          to={dashboardRolePaths[role]}
          onClick={onNavigate}
          className={({ isActive }) =>
            `shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${isActive ? classes.active : classes.idle}`
          }
        >
          {dashboardRoleLabels[role]}
        </NavLink>
      ))}
    </nav>
  )
}

export default RoleTabs
