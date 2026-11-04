import RoleDashboardPage from '../components/RoleDashboardPage'

function PrincipalInvestigatorDashboard({ section }: { section?: string }) {
  return <RoleDashboardPage roleKey="principal-investigator" section={section} />
}

export default PrincipalInvestigatorDashboard
