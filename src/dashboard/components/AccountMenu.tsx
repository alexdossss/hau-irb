import { Popover } from '@base-ui/react/popover'
import { Icon } from '@iconify-icon/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { dashboardRolePaths, type DashboardRole } from '../navigation'
import SignOutDialog from './SignOutDialog'

type AccountMenuProps = {
  roleKey: DashboardRole
  roleLabel: string
}

const initialsOf = (fullName: string | undefined) =>
  fullName
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

const itemClass = 'flex h-9 w-full items-center px-3 text-left text-sm text-gray-900 hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none'

function AccountMenu({ roleKey, roleLabel }: AccountMenuProps) {
  const { profile } = useAuth()
  const [open, setOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          aria-label="Account menu"
          className="flex items-center gap-3 rounded-md py-1 pl-1 pr-1.5 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand data-popup-open:bg-gray-50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand">
            {initialsOf(profile?.full_name)}
          </span>
          <span className="hidden flex-col text-left sm:flex">
            <span className="text-sm font-bold leading-4.5 text-gray-900">{profile?.full_name ?? 'User'}</span>
            <span className="text-xs leading-4 text-gray-500">{roleLabel}</span>
          </span>
          <Icon noobserver icon="mdi:chevron-down" className="hidden text-lg text-gray-500 sm:block" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={4} collisionPadding={16} className="z-50">
            <Popover.Popup className="w-47.5 overflow-hidden rounded-md border border-gray-200 bg-white py-1 shadow-lg outline-none">
              <Link to={`${dashboardRolePaths[roleKey]}/account`} onClick={() => setOpen(false)} className={itemClass}>
                My account
              </Link>
              <a href="mailto:irb@hau.edu.ph" onClick={() => setOpen(false)} className={itemClass}>
                Help
              </a>
              <div className="my-1 border-t border-gray-200" />
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setSignOutOpen(true)
                }}
                className={`${itemClass} text-danger`}
              >
                Sign out
              </button>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </>
  )
}

export default AccountMenu
