import type { FormEvent, ReactNode } from 'react'
import { XIcon } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  hideCancel?: boolean
  hideConfirm?: boolean
  confirmDisabled?: boolean
  onConfirm?: () => void
  busy?: boolean
  tone?: 'primary' | 'danger'
}

const secondaryButton =
  'h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60'

function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  hideCancel = false,
  hideConfirm = false,
  confirmDisabled = false,
  onConfirm,
  busy = false,
  tone = 'primary',
}: ConfirmDialogProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!busy && !confirmDisabled) onConfirm?.()
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-md bg-white p-0 shadow-xl ring-0 sm:max-w-120"
      >
        <div className="flex h-11 items-center justify-between bg-brand pl-6 pr-3">
          <DialogTitle className="text-base font-bold leading-6 text-white">{title}</DialogTitle>
          <DialogClose
            disabled={busy}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-60"
          >
            <XIcon className="size-4" />
          </DialogClose>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-3 px-6 py-5 text-sm leading-normal text-gray-800">
            {description && <DialogDescription className="text-sm leading-normal text-gray-800">{description}</DialogDescription>}
            {children}
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-gray-200 px-6 py-4 sm:flex-row sm:justify-end">
            {!hideCancel && (
              <button type="button" disabled={busy} onClick={() => onOpenChange(false)} className={secondaryButton}>
                {cancelLabel}
              </button>
            )}
            {!hideConfirm && (
              <button
                type="submit"
                disabled={busy || confirmDisabled}
                className={`h-10 rounded-md px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                  tone === 'danger' ? 'bg-danger hover:bg-red-800' : 'bg-brand hover:bg-brand-dark'
                }`}
              >
                {busy ? 'Working…' : confirmLabel}
              </button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ConfirmDialog
