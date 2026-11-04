import type { ReactNode } from 'react'
import DashboardNavbar from './DashboardNavbar'
import type { DashboardRole, DashboardRoleConfig } from '../navigation'

type DashboardLayoutProps = {
  roleKey: DashboardRole
  role: DashboardRoleConfig
  roles: DashboardRole[]
  children: ReactNode
}

function DashboardLayout({ roleKey, role, roles, children }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen min-w-[900px] bg-[#f4f6f8] font-sans text-slate-800">
      <DashboardNavbar roleKey={roleKey} role={role} roles={roles} />
      <main className="ml-50 min-h-screen px-6 pb-8 pt-12">{children}</main>
    </div>
  )
}

export default DashboardLayout
