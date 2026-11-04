import RoleDashboardPage from '../components/RoleDashboardPage'

function FullBoardMemberDashboard({ section }: { section?: string }) {
  return <RoleDashboardPage roleKey="full-board-member" section={section} />
}

export default FullBoardMemberDashboard
