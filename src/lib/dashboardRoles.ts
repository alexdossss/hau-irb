export const dashboardRoleKeys = [
  'principal-investigator',
  'co-investigator',
  'external',
  'irb-secretariat',
  'irb-reviewer',
  'independent-consultant',
  'irb-chairperson',
  'full-board-member',
  'system-admin',
] as const

export type DashboardRole = (typeof dashboardRoleKeys)[number]

export const dashboardRoleLabels: Record<DashboardRole, string> = {
  'principal-investigator': 'Principal Investigator',
  'co-investigator': 'Co-Investigator',
  external: 'External',
  'irb-secretariat': 'IRB Secretariat',
  'irb-reviewer': 'IRB Reviewer',
  'independent-consultant': 'Independent Consultant',
  'irb-chairperson': 'IRB Chairperson',
  'full-board-member': 'Full Board Member',
  'system-admin': 'System Administrator',
}

export const dashboardRolePaths: Record<DashboardRole, string> = {
  'principal-investigator': '/dashboard/principal-investigator',
  'co-investigator': '/dashboard/co-investigator',
  external: '/dashboard/external',
  'irb-secretariat': '/dashboard/irb-secretariat',
  'irb-reviewer': '/dashboard/irb-reviewer',
  'independent-consultant': '/dashboard/independent-consultant',
  'irb-chairperson': '/dashboard/irb-chairperson',
  'full-board-member': '/dashboard/full-board-member',
  'system-admin': '/dashboard/system-admin',
}

export function isDashboardRole(value: string | undefined): value is DashboardRole {
  return dashboardRoleKeys.includes(value as DashboardRole)
}

export function getDefaultDashboardRole(roles: DashboardRole[]) {
  if (roles.includes('system-admin')) {
    return 'system-admin'
  }
  return dashboardRoleKeys.find((role) => roles.includes(role)) ?? null
}
