import { Icon } from '@iconify-icon/react'
import { cn } from 'cn'

function Spinner({ className }: { className?: string }) {
  return (
    <span data-slot="spinner" role="status" aria-label="Loading" className={cn('inline-flex size-4 animate-spin', className)}>
      <Icon noobserver icon="mdi:loading" width="100%" height="100%" />
    </span>
  )
}

export { Spinner }
