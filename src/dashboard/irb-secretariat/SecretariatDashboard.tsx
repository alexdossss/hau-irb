import { useParams } from 'react-router-dom'
import ClassificationQueue from '@/features/review/ClassificationQueue'
import ClassifyProtocol from '@/features/review/ClassifyProtocol'
import ResubmissionCheck, { ResubmissionQueue } from '@/features/review/ResubmissionCheck'
import ReviewTimelines from '@/features/review/ReviewTimelines'
import RoleDashboardPage from '../components/RoleDashboardPage'
import CompletenessReview from './CompletenessReview'
import IntakeQueue from './IntakeQueue'
import ReceiveAndLog from './ReceiveAndLog'

function SecretariatDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (section === 'applications') {
    return recordId ? <ReceiveAndLog key={recordId} protocolId={recordId} /> : <IntakeQueue showLogbook />
  }

  if (section === 'completeness') {
    return recordId ? <CompletenessReview key={recordId} protocolId={recordId} /> : <IntakeQueue showLogbook={false} />
  }

  if (section === 'review-timelines') {
    return <ReviewTimelines canExtend />
  }

  if (section === 'resubmissions') {
    return recordId ? <ResubmissionCheck key={recordId} protocolId={recordId} /> : <ResubmissionQueue />
  }

  if (section === 'classification') {
    return recordId ? <ClassifyProtocol key={recordId} roleKey="irb-secretariat" protocolId={recordId} /> : <ClassificationQueue roleKey="irb-secretariat" />
  }

  return <RoleDashboardPage roleKey="irb-secretariat" section={section} />
}

export default SecretariatDashboard
