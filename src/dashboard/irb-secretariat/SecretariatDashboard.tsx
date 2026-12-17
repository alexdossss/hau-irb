import { useParams } from 'react-router-dom'
import CreateAccountForm from '@/features/accounts/CreateAccountForm'
import ClassificationQueue from '@/features/review/ClassificationQueue'
import ClassifyProtocol from '@/features/review/ClassifyProtocol'
import ResubmissionCheck, { ResubmissionQueue } from '@/features/review/ResubmissionCheck'
import ReviewTimelines from '@/features/review/ReviewTimelines'
import SecretariatHome from './SecretariatHome'
import WorkflowRouting from './WorkflowRouting'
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

  if (!section) {
    return <SecretariatHome />
  }

  if (section === 'create-account') {
    return (
      <section className="mx-auto max-w-[1000px] space-y-6 pb-10">
        <header>
          <h1 className="text-3xl font-bold text-gray-900">Create account</h1>
          <p className="mt-2 text-base text-gray-600">Create accounts for researchers, board members, consultants and Secretariat staff. The System Administrator manages existing accounts.</p>
        </header>
        <CreateAccountForm actingRole="irb-secretariat" />
      </section>
    )
  }

  if (section === 'workflow-routing') {
    return <WorkflowRouting />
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
