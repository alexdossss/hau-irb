import { Navigate, useParams } from 'react-router-dom'
import RespondToModifications from '@/features/review/RespondToModifications'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import RoleDashboardPage from '../components/RoleDashboardPage'
import ProtocolEditor from '../principal-investigator/ProtocolEditor'
import ProtocolStatus from '../principal-investigator/ProtocolStatus'
import AssignedProtocols from './AssignedProtocols'
import InvitationPreview from './InvitationPreview'

function CoInvestigatorDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()
  const basePath = dashboardRolePaths['co-investigator']

  if (!section) {
    return <Navigate to={`${basePath}/assigned-protocols`} replace />
  }

  if (section === 'assigned-protocols') {
    return recordId ? <ProtocolStatus key={recordId} roleKey="co-investigator" protocolId={recordId} /> : <AssignedProtocols />
  }

  if (section === 'invitations') {
    return recordId ? <InvitationPreview key={recordId} protocolId={recordId} /> : <Navigate to={`${basePath}/assigned-protocols`} replace />
  }

  if (section === 'respond') {
    return recordId ? <RespondToModifications key={recordId} roleKey="co-investigator" protocolId={recordId} /> : <Navigate to={`${basePath}/assigned-protocols`} replace />
  }

  if (section === 'new-protocol') {
    return recordId ? <ProtocolEditor key={recordId} roleKey="co-investigator" protocolId={recordId} /> : <Navigate to={`${basePath}/assigned-protocols`} replace />
  }

  return <RoleDashboardPage roleKey="co-investigator" section={section} />
}

export default CoInvestigatorDashboard
