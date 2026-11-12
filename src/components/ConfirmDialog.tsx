import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  onConfirm: () => void
  busy?: boolean
  tone?: 'primary' | 'danger'
}

function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, busy = false, tone = 'primary' }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent showCloseButton={false} className="bg-white p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-gray-900">{title}</DialogTitle>
          <DialogDescription className="text-sm leading-6 text-gray-600">{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="-mx-5 -mb-5 bg-gray-50 p-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="h-10 rounded-md border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`h-10 rounded-md px-4 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70 ${
              tone === 'danger' ? 'bg-red-700 hover:bg-red-800' : 'bg-brand hover:bg-brand-dark'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ConfirmDialog
