import { Icon } from '@iconify-icon/react'
import { figmaStages, formatDateTime, stageIndexOf, statusLabels, type Protocol, type ProtocolStatus, type StatusHistoryEntry } from './protocolText'

type StatusTimelineProps = {
  status: ProtocolStatus
  reviewType?: Protocol['review_type']
  history: StatusHistoryEntry[]
}

function StatusTimeline({ status, reviewType, history }: StatusTimelineProps) {
  const currentStage = stageIndexOf(status, reviewType)

  return (
    <div>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-7 sm:gap-2">
        {figmaStages.map((stage, index) => {
          const done = currentStage > index
          const current = currentStage === index
          return (
            <li key={stage.label} aria-current={current ? 'step' : undefined} className="flex items-center gap-3 text-left sm:flex-col sm:gap-0 sm:text-center">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                  done
                    ? 'border-brand bg-brand text-white'
                    : current
                      ? 'border-brand bg-white text-brand'
                      : 'border-gray-300 bg-white text-gray-400'
                }`}
              >
                {done ? <Icon noobserver icon="mdi:check" className="text-base" /> : index + 1}
              </span>
              <span className={`text-sm leading-4 sm:mt-2 sm:text-xs ${current ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>{stage.label}</span>
            </li>
          )
        })}
      </ol>

      <ul className="mt-6 space-y-3">
        {[...history].reverse().map((entry) => (
          <li key={entry.id} className="flex gap-3 text-sm">
            <Icon noobserver icon="mdi:circle-medium" className="mt-0.5 shrink-0 text-lg text-brand" />
            <div>
              <p className="font-semibold text-gray-800">{statusLabels[entry.status]}</p>
              <p className="text-xs text-gray-500">{formatDateTime(entry.entered_at)}</p>
              {entry.note && <p className="mt-1 text-sm text-gray-700">{entry.note}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default StatusTimeline
