import { Link, useParams } from 'react-router-dom'
import { dashboardRolePaths } from '@/lib/dashboardRoles'

const sectionContent: Record<string, { title: string; description: string; placeholder: string }> = {
  classification: {
    title: 'Classify review type',
    description: 'Record the preliminary assessment. The system does not compute or suggest a classification.',
    placeholder: 'Classification workspace placeholder',
  },
  'reviewer-assignment': {
    title: 'Reviewer assignment',
    description: 'Review protocol assignments and select the appropriate reviewers.',
    placeholder: 'Reviewer assignment workspace placeholder',
  },
  'full-board-meetings': {
    title: 'Full Board meetings',
    description: 'Review upcoming meetings, agendas, and member attendance.',
    placeholder: 'Full Board meeting workspace placeholder',
  },
  decisions: {
    title: 'Board decisions',
    description: 'Review pending decisions and record the outcome of Board deliberations.',
    placeholder: 'Board decisions workspace placeholder',
  },
  'performance-reports': {
    title: 'Performance reports',
    description: 'Review workload and protocol processing activity.',
    placeholder: 'Performance reports placeholder',
  },
  notifications: {
    title: 'Notifications',
    description: 'Review updates and reminders related to IRB protocols and meetings.',
    placeholder: 'Your notifications will appear here.',
  },
  account: {
    title: 'My account',
    description: 'View your account details and assigned dashboard role.',
    placeholder: 'Account settings placeholder',
  },
}

function ChairpersonSection() {
  const { section } = useParams()
  const content = section ? sectionContent[section] : undefined

  if (!content) {
    return (
      <section className="mx-auto max-w-[1400px] py-10">
        <h1 className="text-xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">This chairperson dashboard page is not available.</p>
        <Link to={dashboardRolePaths['irb-chairperson']} className="mt-4 inline-block text-sm font-semibold text-[#921f32] hover:underline">
          Return to dashboard
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1400px] py-6">
      <h1 className="text-[28px] font-bold leading-9 tracking-tight text-slate-900">{content.title}</h1>
      <p className="mt-1 max-w-3xl text-[11px] leading-5 text-slate-500">{content.description}</p>
      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-sm font-semibold text-slate-800">{content.placeholder}</p>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          This frontend-only page is ready for its role-specific workflow. No account data or permissions are being loaded yet.
        </p>
      </div>
    </section>
  )
}

export default ChairpersonSection
