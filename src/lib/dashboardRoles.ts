export const dashboardRoleKeys = [
  'principal-investigator',
  'co-investigator',
  'irb-secretariat',
  'irb-reviewer',
  'independent-consultant',
  'irb-chairperson',
  'system-admin',
] as const

export type DashboardRole = (typeof dashboardRoleKeys)[number]

export const dashboardRoleLabels: Record<DashboardRole, string> = {
  'principal-investigator': 'Principal Investigator',
  'co-investigator': 'Co-Investigator',
  'irb-secretariat': 'IRB Secretariat',
  'irb-reviewer': 'IRB Board Member',
  'independent-consultant': 'Independent Consultant',
  'irb-chairperson': 'IRB Chairperson',
  'system-admin': 'System Administrator',
}

export const dashboardRolePaths: Record<DashboardRole, string> = {
  'principal-investigator': '/dashboard/principal-investigator',
  'co-investigator': '/dashboard/co-investigator',
  'irb-secretariat': '/dashboard/irb-secretariat',
  'irb-reviewer': '/dashboard/irb-reviewer',
  'independent-consultant': '/dashboard/independent-consultant',
  'irb-chairperson': '/dashboard/irb-chairperson',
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
