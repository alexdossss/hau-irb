import type { ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { documentLabels, type Requirement } from './protocolText'

type RequirementsPanelProps = {
  requirements: Requirement[]
  variant?: 'list' | 'summary'
  action?: ReactNode
}

function RequirementsPanel({ requirements, variant = 'list', action }: RequirementsPanelProps) {
  const required = requirements.filter((item) => item.is_required)
  const present = required.filter((item) => item.is_present)
  const missing = required.filter((item) => !item.is_present)
  const ordered = [...missing, ...present]

  if (variant === 'summary') {
    const complete = required.length > 0 && missing.length === 0
    const percent = required.length === 0 ? 0 : Math.round((present.length / required.length) * 100)
    return (
      <section className={`rounded-xl border bg-white p-6 ${complete ? 'border-success/40' : 'border-gray-200'}`}>
        <div className="flex items-center gap-3">
          <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${complete ? 'bg-success-bg text-success' : 'bg-gray-100 text-gray-500'}`}>
            <Icon noobserver icon="mdi:clipboard-check-outline" className="text-xl" />
          </span>
          <h2 className="text-base font-bold text-gray-900">Required-files check</h2>
        </div>
        <p className="mt-5 text-base font-bold text-gray-900">
          {present.length} of {required.length} required files are present
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div
            role="progressbar"
            aria-label="Required files present"
            aria-valuemin={0}
            aria-valuemax={required.length}
            aria-valuenow={present.length}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100"
          >
            <div className={`h-full rounded-full ${complete ? 'bg-success' : 'bg-brand'}`} style={{ width: `${percent}%` }} />
          </div>
          <span className="text-xs text-gray-500">{present.length}/{required.length}</span>
        </div>
        <p className="mt-4 text-sm leading-5 text-gray-500">
          This check only looks for the required files. The IRB Secretariat still verifies their content, the version number and date in each footer, and the proof of payment or waiver.
        </p>
        {action && <div className="mt-5">{action}</div>}
      </section>
    )
  }

  const counts = [
    { label: 'Required', value: required.length, tone: 'text-gray-900' },
    { label: 'Present', value: present.length, tone: 'text-green-700' },
    { label: 'Missing', value: missing.length, tone: missing.length ? 'text-red-700' : 'text-gray-900' },
  ]

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-gray-900">Required files</h3>
        <span className={`text-xs font-semibold ${missing.length ? 'text-red-700' : 'text-green-700'}`}>
          {missing.length ? `${missing.length} missing` : 'Complete'}
        </span>
      </div>
      <p className="mt-1 text-xs text-gray-500">Rule-based check from the screening answers. The IRB checks the content.</p>

      <dl className="mt-3 grid grid-cols-3 divide-x divide-gray-200 rounded-md border border-gray-200 text-center">
        {counts.map((count) => (
          <div key={count.label} className="px-2 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{count.label}</dt>
            <dd className={`text-lg font-bold ${count.tone}`}>{count.value}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-3 space-y-2">
        {ordered.map((item) => (
          <li key={item.document_type} className="flex items-start gap-2 text-sm">
            <Icon
              noobserver
              icon={item.is_present ? 'mdi:check-circle' : 'mdi:alert-circle-outline'}
              className={`mt-0.5 shrink-0 text-base ${item.is_present ? 'text-green-600' : 'text-red-600'}`}
            />
            <span className={`min-w-0 ${item.is_present ? 'text-gray-700' : 'text-gray-900'}`}>
              {documentLabels[item.document_type]}
              <span className={`ml-1 text-xs font-semibold ${item.is_present ? 'text-green-700' : 'text-red-700'}`}>
                {item.is_present ? 'Present' : 'Missing'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default RequirementsPanel
