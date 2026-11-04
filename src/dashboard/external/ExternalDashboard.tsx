import RoleDashboardPage from '../components/RoleDashboardPage'

function ExternalDashboard({ section }: { section?: string }) {
  return <RoleDashboardPage roleKey="external" section={section} />
}

export default ExternalDashboard
