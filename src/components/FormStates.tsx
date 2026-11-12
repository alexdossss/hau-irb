import type { ReactNode } from 'react'
import { Icon } from '@iconify-icon/react'
import { Spinner } from '@/components/ui/spinner'

type NoticeTone = 'error' | 'success' | 'warning' | 'info'

const noticeStyles: Record<NoticeTone, { box: string; icon: string }> = {
  error: { box: 'border-red-200 bg-red-50 text-red-800', icon: 'mdi:alert-circle-outline' },
  success: { box: 'border-green-200 bg-green-50 text-green-800', icon: 'mdi:check-circle-outline' },
  warning: { box: 'border-amber-200 bg-amber-50 text-amber-900', icon: 'mdi:alert-outline' },
  info: { box: 'border-blue-200 bg-blue-50 text-blue-900', icon: 'mdi:information-outline' },
}

export function Notice({ tone, title, children }: { tone: NoticeTone; title?: string; children?: ReactNode }) {
  const style = noticeStyles[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${style.box}`}>
      <Icon noobserver icon={style.icon} className="mt-0.5 shrink-0 text-base" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-1' : ''}>{children}</div>}
      </div>
    </div>
  )
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 p-6 text-sm text-slate-600">
      <Spinner className="size-4 text-[#921f32]" />
      <span>{label}</span>
    </div>
  )
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="p-6">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-red-700">
      {message}
    </p>
  )
}

export function RequiredMark() {
  return (
    <span className="text-[#921f32]" aria-hidden="true">
      {' '}*
    </span>
  )
}
