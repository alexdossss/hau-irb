import RoleDashboardPage from '../components/RoleDashboardPage'

function CoInvestigatorDashboard({ section }: { section?: string }) {
  return <RoleDashboardPage roleKey="co-investigator" section={section} />
}

export default CoInvestigatorDashboard
