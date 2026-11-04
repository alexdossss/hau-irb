import RoleDashboardPage from '../components/RoleDashboardPage'

function ReviewerDashboard({ section }: { section?: string }) {
  return <RoleDashboardPage roleKey="irb-reviewer" section={section} />
}

export default ReviewerDashboard
