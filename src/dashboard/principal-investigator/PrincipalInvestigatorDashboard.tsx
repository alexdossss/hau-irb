import { useParams } from 'react-router-dom'
import RoleDashboardPage from '../components/RoleDashboardPage'
import MyProtocols, { type ApplicantRole } from './MyProtocols'
import ProtocolEditor from './ProtocolEditor'
import ProtocolStatus from './ProtocolStatus'

export function ApplicantSections({ roleKey, section }: { roleKey: ApplicantRole; section?: string }) {
  const { recordId } = useParams()

  if (section === 'my-protocols') {
    return recordId ? <ProtocolStatus key={recordId} roleKey={roleKey} protocolId={recordId} /> : <MyProtocols roleKey={roleKey} />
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
