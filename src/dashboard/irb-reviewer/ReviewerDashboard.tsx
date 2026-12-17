import { Navigate, useParams } from 'react-router-dom'
import ClassifyProtocol from '@/features/review/ClassifyProtocol'
import MyAssignments from '@/features/review/MyAssignments'
import ReviewWorkspace from '@/features/review/ReviewWorkspace'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import RoleDashboardPage from '../components/RoleDashboardPage'

function ReviewerDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (!section) {
    return <Navigate to={`${dashboardRolePaths['irb-reviewer']}/my-reviews`} replace />
  }

  if (section === 'my-reviews') {
    return recordId ? <ReviewWorkspace key={recordId} roleKey="irb-reviewer" assignmentId={recordId} /> : <MyAssignments roleKey="irb-reviewer" />
  }

  if (section === 'classification') {
    return recordId ? (
      <ClassifyProtocol key={recordId} roleKey="irb-reviewer" protocolId={recordId} />
    ) : (
      <Navigate to={`${dashboardRolePaths['irb-reviewer']}/my-reviews`} replace />
    )
  }

  return <RoleDashboardPage roleKey="irb-reviewer" section={section} />
}

export default ReviewerDashboard
