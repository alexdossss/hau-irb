import { useParams } from 'react-router-dom'
import RoleDashboardPage from '../components/RoleDashboardPage'
import AccountDetails from './AccountDetails'
import ExternalSignups from './ExternalSignups'
import SystemSettings from './SystemSettings'
import UserAccounts from './UserAccounts'

function SystemAdminDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (section === 'user-accounts') {
    return recordId ? <AccountDetails key={recordId} publicAccountId={recordId} /> : <UserAccounts />
  }

  if (section === 'external-signups') {
    return <ExternalSignups />
  }

  if (section === 'system-settings') {
    return <SystemSettings />
  }

  return <RoleDashboardPage roleKey="system-admin" section={section} />
}

export default SystemAdminDashboard
