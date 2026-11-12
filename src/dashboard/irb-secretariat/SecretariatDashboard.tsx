import { useParams } from 'react-router-dom'
import RoleDashboardPage from '../components/RoleDashboardPage'
import CompletenessReview from './CompletenessReview'
import IntakeQueue from './IntakeQueue'

function SecretariatDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (section === 'applications') {
    return <IntakeQueue showLogbook />
  }

  if (section === 'completeness') {
    return recordId ? <CompletenessReview key={recordId} protocolId={recordId} /> : <IntakeQueue showLogbook={false} />
  }

  return <RoleDashboardPage roleKey="irb-secretariat" section={section} />
}

export default SecretariatDashboard
