import { useParams } from 'react-router-dom'
import RoleDashboardPage from '../components/RoleDashboardPage'
import AccountDetails from './AccountDetails'
import UserAccounts from './UserAccounts'

function SystemAdminDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (section === 'user-accounts') {
    return recordId ? <AccountDetails key={recordId} publicAccountId={recordId} /> : <UserAccounts />
  }

  return <RoleDashboardPage roleKey="system-admin" section={section} />
}

export default SystemAdminDashboard
