import { Navigate, useParams } from 'react-router-dom'
import RespondToModifications from '@/features/review/RespondToModifications'
import { dashboardRolePaths } from '@/lib/dashboardRoles'
import RoleDashboardPage from '../components/RoleDashboardPage'
import MyGroups from './MyGroups'
import MyProtocols, { type ApplicantRole } from './MyProtocols'
import ProtocolEditor from './ProtocolEditor'
import ProtocolStatus from './ProtocolStatus'

export function ApplicantSections({ roleKey, section }: { roleKey: ApplicantRole; section?: string }) {
  const { recordId } = useParams()

  if (!section) {
    return <Navigate to={`${dashboardRolePaths[roleKey]}/my-protocols`} replace />
  }

  if (section === 'my-protocols') {
    return recordId ? <ProtocolStatus key={recordId} roleKey={roleKey} protocolId={recordId} /> : <MyProtocols roleKey={roleKey} />
  }

  if (section === 'my-groups') {
    return <MyGroups />
  }

  if (section === 'respond') {
    return recordId ? <RespondToModifications key={recordId} roleKey={roleKey} protocolId={recordId} /> : <Navigate to={`${dashboardRolePaths[roleKey]}/my-protocols`} replace />
  }

  if (section === 'new-protocol') {
    return <ProtocolEditor key={recordId ?? 'new'} roleKey={roleKey} protocolId={recordId} />
  }

  return <RoleDashboardPage roleKey={roleKey} section={section} />
}

function PrincipalInvestigatorDashboard({ section }: { section?: string }) {
  return <ApplicantSections roleKey="principal-investigator" section={section} />
}

export default PrincipalInvestigatorDashboard
