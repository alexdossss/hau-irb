import { Icon } from '@iconify-icon/react'
import { documentLabels, type Requirement } from './protocolText'

function RequirementsPanel({ requirements }: { requirements: Requirement[] }) {
  const required = requirements.filter((item) => item.is_required)
  const missing = required.filter((item) => !item.is_present)

  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-slate-900">Required files</h3>
        <span className={`text-xs font-semibold ${missing.length ? 'text-red-700' : 'text-green-700'}`}>
          {missing.length ? `${missing.length} missing` : 'Complete'}
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {required.map((item) => (
          <li key={item.document_type} className="flex items-start gap-2 text-sm">
            <Icon
              noobserver
              icon={item.is_present ? 'mdi:check-circle' : 'mdi:alert-circle-outline'}
              className={`mt-0.5 shrink-0 text-base ${item.is_present ? 'text-green-600' : 'text-red-600'}`}
            />
            <span className={item.is_present ? 'text-slate-700' : 'text-slate-900'}>{documentLabels[item.document_type]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default RequirementsPanel
