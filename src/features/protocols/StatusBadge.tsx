import { statusLabels, statusTones, type ProtocolStatus } from './protocolText'

function StatusBadge({ status }: { status: ProtocolStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusTones[status]}`}>
      {statusLabels[status]}
    </span>
  )
}

export default StatusBadge
