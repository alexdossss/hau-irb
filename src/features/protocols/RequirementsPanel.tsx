import { Icon } from '@iconify-icon/react'
import { documentLabels, type Requirement } from './protocolText'

function RequirementsPanel({ requirements }: { requirements: Requirement[] }) {
  const required = requirements.filter((item) => item.is_required)
  const present = required.filter((item) => item.is_present)
  const missing = required.filter((item) => !item.is_present)
  const ordered = [...missing, ...present]

  const counts = [
    { label: 'Required', value: required.length, tone: 'text-slate-900' },
    { label: 'Present', value: present.length, tone: 'text-green-700' },
    { label: 'Missing', value: missing.length, tone: missing.length ? 'text-red-700' : 'text-slate-900' },
  ]

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-slate-900">Required files</h3>
        <span className={`text-xs font-semibold ${missing.length ? 'text-red-700' : 'text-green-700'}`}>
          {missing.length ? `${missing.length} missing` : 'Complete'}
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-500">Rule-based check from the screening answers. The IRB checks the content.</p>

      <dl className="mt-3 grid grid-cols-3 divide-x divide-slate-200 rounded-md border border-slate-200 text-center">
        {counts.map((count) => (
          <div key={count.label} className="px-2 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{count.label}</dt>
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
            <span className={`min-w-0 ${item.is_present ? 'text-slate-700' : 'text-slate-900'}`}>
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
