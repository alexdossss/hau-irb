import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'
import LoadingModal from '@/components/LoadingModal'
import { dashboardRolePaths, getDefaultDashboardRole } from '@/lib/dashboardRoles'

function GuestOnlyRoute() {
  const { user, profile, roles, loading, profileError } = useAuth()

  if (loading || !user) {
    return (
      <>
        <Outlet />
        {loading && <LoadingModal />}
      </>
    )
  }

  if (profileError) {
    return <main role="alert" className="p-8 text-sm text-red-700">{profileError}</main>
  }

  if (!profile || profile.account_status !== 'active') {
    return (
      <main className="p-8">
        <h1 className="text-xl font-bold text-slate-900">Account not active</h1>
        <p className="mt-2 text-sm text-slate-600">Contact the System Administrator for help with your account.</p>
      </main>
    )
  }

  const defaultRole = getDefaultDashboardRole(roles)
  if (!defaultRole) {
    return (
      <main className="p-8">
        <h1 className="text-xl font-bold text-slate-900">No dashboard roles assigned</h1>
        <p className="mt-2 text-sm text-slate-600">Your account is signed in, but it does not have a dashboard role yet.</p>
      </main>
    )
  }

  return <Navigate to={dashboardRolePaths[defaultRole]} replace />
}

export default GuestOnlyRoute
