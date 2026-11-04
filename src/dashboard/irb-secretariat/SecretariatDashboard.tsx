import RoleDashboardPage from '../components/RoleDashboardPage'

function SecretariatDashboard({ section }: { section?: string }) {
  return <RoleDashboardPage roleKey="irb-secretariat" section={section} />
}

export default SecretariatDashboard
