import { Navigate, useParams } from 'react-router-dom'
import MyAssignments from '@/features/review/MyAssignments'
import ReviewWorkspace from '@/features/review/ReviewWorkspace'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import RoleDashboardPage from '../components/RoleDashboardPage'

function IndependentConsultantDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (!section) {
    return <Navigate to={`${dashboardRolePaths['independent-consultant']}/assigned-protocols`} replace />
  }

  if (section === 'assigned-protocols') {
    return recordId ? <ReviewWorkspace key={recordId} roleKey="independent-consultant" assignmentId={recordId} /> : <MyAssignments roleKey="independent-consultant" />
  }

  return <RoleDashboardPage roleKey="independent-consultant" section={section} />
}

export default IndependentConsultantDashboard
