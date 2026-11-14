import { Icon } from '@iconify-icon/react'

type ToastTone = 'success' | 'info' | 'error'
export type ToastMessage = { tone: ToastTone; message: string }

const toneClasses: Record<ToastTone, string> = {
  success: 'border-success',
  info: 'border-info',
  error: 'border-danger',
}

export function Toast({ toast, onClose }: { toast: ToastMessage | null; onClose: () => void }) {
  if (!toast) return null
  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className={`fixed right-4 top-20 z-60 flex w-[min(400px,calc(100vw-2rem))] items-center justify-between gap-3 rounded-sm border border-l-4 bg-white px-4 py-3.5 text-sm text-gray-900 shadow-lg md:right-8 xl:top-19.5 ${toneClasses[toast.tone]}`}
    >
      <p className="min-w-0">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand"
      >
        <Icon noobserver icon="mdi:close" className="text-base" />
      </button>
    </div>
  )
}
