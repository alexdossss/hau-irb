import { Link } from 'react-router-dom'
import type { DashboardRole } from '@/lib/dashboardRoles'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import { dashboardRoleConfigs } from '../navigation'

type RoleDashboardPageProps = {
  roleKey: DashboardRole
  section?: string
}

function RoleDashboardPage({ roleKey, section }: RoleDashboardPageProps) {
  const role = dashboardRoleConfigs[roleKey]
  const navItem = section
    ? role.navigation.find((item) => item.path === `${dashboardRolePaths[roleKey]}/${section}`)
    : undefined
  const title = navItem?.label ?? `${role.label} dashboard`
  const description = navItem
    ? `Review ${navItem.label.toLowerCase()} and the tasks assigned to your ${role.label} role.`
    : role.description

  return (
    <section className="mx-auto max-w-[1400px] py-6">
      <h1 className="text-[28px] font-bold leading-9 tracking-tight text-slate-900">{title}</h1>
      <p className="mt-1 max-w-3xl text-[11px] leading-5 text-slate-500">{description}</p>
      {section && !navItem ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-slate-800">Page not found</p>
          <Link to={dashboardRolePaths[roleKey]} className="mt-3 inline-block text-sm font-semibold text-[#921f32] hover:underline">
            Return to dashboard
          </Link>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-slate-800">{section ? `${navItem?.label} workspace placeholder` : 'Dashboard overview'}</p>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            This frontend dashboard is ready for its role-specific workflow. Account data and permissions are loaded from the signed-in user’s assigned roles.
          </p>
          {!section && (
            <nav aria-label={`${role.label} dashboard links`} className="mt-5 flex flex-wrap gap-3">
              {role.navigation.filter((item) => !item.end).map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      )}
    </section>
  )
}

export default RoleDashboardPage
