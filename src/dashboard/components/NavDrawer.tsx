import { Dialog } from '@base-ui/react/dialog'
import { Icon } from '@iconify-icon/react'
import type { ReactNode } from 'react'
import BrandMark from './BrandMark'

type NavDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}

function NavDrawer({ open, onOpenChange, children }: NavDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-gray-900/50 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 xl:hidden" />
        <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col overflow-y-auto bg-sidebar px-3 pb-5 pt-4 text-sidebar-foreground shadow-xl outline-none transition-transform duration-200 data-ending-style:-translate-x-full data-starting-style:-translate-x-full xl:hidden">
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="mb-6 flex items-center justify-between pl-2">
            <BrandMark tone="onDark" />
            <Dialog.Close
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-md text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold"
            >
              <Icon noobserver icon="mdi:close" className="text-2xl" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default NavDrawer
