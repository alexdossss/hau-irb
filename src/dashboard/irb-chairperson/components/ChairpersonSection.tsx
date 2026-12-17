import { Link, useParams } from 'react-router-dom'
import { dashboardRolePaths } from '@/lib/dashboardRoles'

const sectionContent: Record<string, { title: string; description: string }> = {
  classification: {
    title: 'Classify review type',
    description: 'Record the preliminary assessment. The system does not compute or suggest a classification.',
  },
  'reviewer-assignment': {
    title: 'Reviewer assignment',
    description: 'Review protocol assignments and select the appropriate reviewers.',
  },
  'full-board-meetings': {
    title: 'Full-board meetings',
    description: 'Review upcoming meetings, agendas, and member attendance.',
  },
  decisions: {
    title: 'Board decisions',
    description: 'Review pending decisions and record the outcome of Board deliberations.',
  },
  'performance-reports': {
    title: 'Performance reports',
    description: 'Review workload and protocol processing activity.',
  },
  notifications: {
    title: 'Notifications',
    description: 'Review updates and reminders related to IRB protocols and meetings.',
  },
  account: {
    title: 'My account',
    description: 'View your account details and assigned dashboard role.',
  },
}

function ChairpersonSection() {
  const { section } = useParams()
  const content = section ? sectionContent[section] : undefined

  if (!content) {
    return (
      <section className="mx-auto max-w-[1400px] pb-10 pt-4">
        <h1 className="text-xl font-bold text-gray-900">Page not found</h1>
        <p className="mt-2 text-sm text-gray-500">This chairperson dashboard page is not available.</p>
        <Link to={dashboardRolePaths['irb-chairperson']} className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
          Return to dashboard
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1400px] pb-6">
      <h1 className="text-[28px] font-bold leading-9 tracking-tight text-gray-900">{content.title}</h1>
      <p className="mt-1 max-w-3xl text-[11px] leading-5 text-gray-500">{content.description}</p>
      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6">
        <p className="text-sm font-semibold text-gray-800">This page is not available yet</p>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          It will open in a later update of the system.
        </p>
      </div>
    </section>
  )
}

export default ChairpersonSection
