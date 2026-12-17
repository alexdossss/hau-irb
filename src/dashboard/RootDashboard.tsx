import type { ComponentType } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import type { DashboardRole } from '@/lib/dashboardRoles'
import { dashboardRolePaths, getDefaultDashboardRole, isDashboardRole } from '@/lib/dashboardRoles'
import CoInvestigatorDashboard from './co-investigator/CoInvestigatorDashboard'
import DashboardLayout from './components/DashboardLayout'
import DashboardLoading from './components/DashboardLoading'
import IndependentConsultantDashboard from './independent-consultant/IndependentConsultantDashboard'
import ChairpersonDashboard from './irb-chairperson/ChairpersonDashboard'
import ReviewerDashboard from './irb-reviewer/ReviewerDashboard'
import SecretariatDashboard from './irb-secretariat/SecretariatDashboard'
import PrincipalInvestigatorDashboard from './principal-investigator/PrincipalInvestigatorDashboard'
import SystemAdminDashboard from './system-admin/SystemAdminDashboard'
import ChangeTemporaryPassword from '@/features/accounts/ChangeTemporaryPassword'
import MyAccount from '@/features/accounts/MyAccount'
import NotificationsPage from '@/features/notifications/NotificationsPage'
import { dashboardRoleConfigs } from './navigation'

const roleDashboards: Record<DashboardRole, ComponentType<{ section?: string }>> = {
  'principal-investigator': PrincipalInvestigatorDashboard,
  'co-investigator': CoInvestigatorDashboard,
  'irb-secretariat': SecretariatDashboard,
  'irb-reviewer': ReviewerDashboard,
  'independent-consultant': IndependentConsultantDashboard,
  'irb-chairperson': ChairpersonDashboard,
  'system-admin': SystemAdminDashboard,
}

function RootDashboard() {
  const { role: roleParam, section } = useParams()
  const { user, profile, roles, loading, profileError } = useAuth()

  if (loading) {
    return <DashboardLoading />
  }

  if (!user) {
    return <Navigate to="/signin" replace />
  }

  if (profileError) {
    return <main role="alert" className="p-8 text-sm text-red-700">{profileError}</main>
  }

  if (!profile || profile.account_status !== 'active') {
    return (
      <main className="p-8">
        <h1 className="text-xl font-bold text-gray-900">Account not active</h1>
        <p className="mt-2 text-sm text-gray-600">Contact the System Administrator for help with your account.</p>
      </main>
    )
  }

  if (profile.must_change_password) {
    return <ChangeTemporaryPassword />
  }

  if (roles.length === 0) {
    return (
      <main className="p-8">
        <h1 className="text-xl font-bold text-gray-900">No dashboard roles assigned</h1>
        <p className="mt-2 text-sm text-gray-600">Your account is signed in, but it does not have a dashboard role yet.</p>
      </main>
    )
  }

  if (!isDashboardRole(roleParam)) {
    return <Navigate to={dashboardRolePaths[getDefaultDashboardRole(roles) ?? roles[0]]} replace />
  }

  if (!roles.includes(roleParam)) {
    return <Navigate to={dashboardRolePaths[getDefaultDashboardRole(roles) ?? roles[0]]} replace />
  }

  const Dashboard = roleDashboards[roleParam]
  const role = dashboardRoleConfigs[roleParam]

  return (
    <DashboardLayout roleKey={roleParam} role={role} roles={roles}>
      {section === 'notifications' ? <NotificationsPage roleKey={roleParam} /> : section === 'my-account' ? <MyAccount /> : <Dashboard section={section} />}
    </DashboardLayout>
  )
}

export default RootDashboard