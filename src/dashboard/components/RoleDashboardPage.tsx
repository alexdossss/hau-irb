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
    <section className="mx-auto max-w-[1400px] pb-6">
      <h1 className="text-[28px] font-bold leading-9 tracking-tight text-gray-900">{title}</h1>
      <p className="mt-1 max-w-3xl text-[11px] leading-5 text-gray-500">{description}</p>
      {section && !navItem ? (
        <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6">
          <p className="text-sm font-semibold text-gray-800">Page not found</p>
          <Link to={dashboardRolePaths[roleKey]} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
            Return to dashboard
          </Link>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6">
          <p className="text-sm font-semibold text-gray-800">{section ? 'This page is not available yet' : 'Dashboard overview'}</p>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {section ? 'It will open in a later update of the system.' : 'Choose a page to continue.'}
          </p>
          {!section && (
            <nav aria-label={`${role.label} dashboard links`} className="mt-5 flex flex-wrap gap-3">
              {role.navigation.filter((item) => !item.end).map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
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
