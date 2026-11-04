import RoleDashboardPage from '../components/RoleDashboardPage'
import UserAccounts from './UserAccounts'

function SystemAdminDashboard({ section }: { section?: string }) {
  if (section === 'user-accounts') {
    return <UserAccounts />
  }

  return <RoleDashboardPage roleKey="system-admin" section={section} />
}

export default SystemAdminDashboard
