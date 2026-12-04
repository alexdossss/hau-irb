import { useParams } from 'react-router-dom'
import AssignmentQueue from '@/features/review/AssignmentQueue'
import AssignReviewers from '@/features/review/AssignReviewers'
import ClassificationQueue from '@/features/review/ClassificationQueue'
import ClassifyProtocol from '@/features/review/ClassifyProtocol'
import DecisionQueue from '@/features/review/DecisionQueue'
import IssueDecision from '@/features/review/IssueDecision'
import ChairpersonHome from './components/ChairpersonHome'
import ChairpersonSection from './components/ChairpersonSection'

function ChairpersonDashboard({ section }: { section?: string }) {
  const { recordId } = useParams()

  if (section === 'classification') {
    return recordId ? <ClassifyProtocol key={recordId} roleKey="irb-chairperson" protocolId={recordId} /> : <ClassificationQueue roleKey="irb-chairperson" />
  }

  if (section === 'reviewer-assignment') {
    return recordId ? <AssignReviewers key={recordId} protocolId={recordId} /> : <AssignmentQueue />
  }

  if (section === 'decisions') {
    return recordId ? <IssueDecision key={recordId} protocolId={recordId} /> : <DecisionQueue />
  }

  return section ? <ChairpersonSection /> : <ChairpersonHome />
}

export default ChairpersonDashboard
