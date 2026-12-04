import {
  dashboardRoleKeys,
  dashboardRoleLabels,
  dashboardRolePaths,
  type DashboardRole,
} from '@/lib/dashboardRoles'

export type DashboardNavigationLink = {
  label: string
  path: string
  icon: string
  badge?: string
  end?: boolean
}

export type DashboardRoleConfig = {
  label: string
  description: string
  navigation: DashboardNavigationLink[]
  accountNavigation: DashboardNavigationLink[]
}

export { dashboardRoleKeys, dashboardRoleLabels, dashboardRolePaths }
export type { DashboardRole }

const links = (role: DashboardRole, items: Array<[string, string, string, string?]>) =>
  items.map(([label, section, icon, badge]) => ({
    label,
    path: `${dashboardRolePaths[role]}/${section}`,
    icon,
    ...(badge ? { badge } : {}),
  }))

export const dashboardRoleConfigs: Record<DashboardRole, DashboardRoleConfig> = {
  'principal-investigator': {
    label: dashboardRoleLabels['principal-investigator'],
    description: 'Submit research protocols, follow review progress, and manage post-approval requirements.',
    navigation: links('principal-investigator', [
      ['My protocols', 'my-protocols', 'mdi:home-outline'],
      ['New submission', 'new-protocol', 'mdi:file-plus-outline'],
      ['Post-approval reports', 'post-approval-reports', 'mdi:clipboard-text-outline'],
      ['My groups', 'my-groups', 'mdi:account-multiple-outline'],
      ['Notifications', 'notifications', 'mdi:bell-outline'],
      ['Forms and requirements', 'forms-and-requirements', 'mdi:file-document-multiple-outline'],
    ]),
    accountNavigation: [],
  },
  'co-investigator': {
    label: dashboardRoleLabels['co-investigator'],
    description: 'View protocols assigned to you and stay informed about their progress.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['co-investigator'], icon: 'mdi:home-outline', end: true },
      ...links('co-investigator', [
        ['Assigned protocols', 'assigned-protocols', 'mdi:file-document-outline'],
        ['Notifications', 'notifications', 'mdi:bell-outline'],
      ]),
    ],
    accountNavigation: [],
  },
  external: {
    label: dashboardRoleLabels.external,
    description: 'Submit research protocols and follow their review progress.',
    navigation: links('external', [
      ['My protocols', 'my-protocols', 'mdi:home-outline'],
      ['New submission', 'new-protocol', 'mdi:file-plus-outline'],
      ['My groups', 'my-groups', 'mdi:account-multiple-outline'],
      ['Notifications', 'notifications', 'mdi:bell-outline'],
    ]),
    accountNavigation: [],
  },
  'irb-secretariat': {
    label: dashboardRoleLabels['irb-secretariat'],
    description: 'Coordinate submissions, completeness checks, routing, and review timelines.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['irb-secretariat'], icon: 'mdi:home-outline', end: true },
      ...links('irb-secretariat', [
        ['Applications', 'applications', 'mdi:inbox-arrow-down-outline', '1'],
        ['Completeness', 'completeness', 'mdi:clipboard-check-outline', '1'],
        ['Classification', 'classification', 'mdi:layers-outline'],
        ['Resubmissions', 'resubmissions', 'mdi:file-replace-outline'],
        ['Workflow routing', 'workflow-routing', 'mdi:transit-connection-variant'],
        ['Review timelines', 'review-timelines', 'mdi:timeline-clock-outline'],
        ['Communication', 'communication', 'mdi:message-outline'],
        ['Administrative reports', 'administrative-reports', 'mdi:chart-box-outline'],
        ['IRB documents', 'irb-documents', 'mdi:file-cabinet'],
        ['Records archive', 'records-archive', 'mdi:archive-outline'],
        ['Notifications', 'notifications', 'mdi:bell-outline'],
      ]),
    ],
    accountNavigation: [],
  },
  'irb-reviewer': {
    label: dashboardRoleLabels['irb-reviewer'],
    description: 'Review assigned protocols, declare conflicts, and submit recommendations.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['irb-reviewer'], icon: 'mdi:home-outline', end: true },
      ...links('irb-reviewer', [
        ['My reviews', 'my-reviews', 'mdi:file-eye-outline', '1'],
        ['Conflict declarations', 'conflict-declarations', 'mdi:alert-circle-outline'],
        ['Notifications', 'notifications', 'mdi:bell-outline'],
      ]),
    ],
    accountNavigation: [],
  },
  'independent-consultant': {
    label: dashboardRoleLabels['independent-consultant'],
    description: 'Provide advisory opinions and participate in requested consultations.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['independent-consultant'], icon: 'mdi:home-outline', end: true },
      ...links('independent-consultant', [
        ['Assigned protocols', 'assigned-protocols', 'mdi:file-document-outline'],
        ['Consultations', 'consultations', 'mdi:account-voice'],
        ['Notifications', 'notifications', 'mdi:bell-outline'],
      ]),
    ],
    accountNavigation: [],
  },
  'irb-chairperson': {
    label: dashboardRoleLabels['irb-chairperson'],
    description: 'Oversee protocol classification, reviewer workload, decisions, and board meetings.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['irb-chairperson'], icon: 'mdi:home-outline', end: true },
      ...links('irb-chairperson', [
        ['Classification', 'classification', 'mdi:layers-outline', '1'],
        ['Reviewer assignment', 'reviewer-assignment', 'mdi:account-multiple-outline', '1'],
        ['Full Board meetings', 'full-board-meetings', 'mdi:calendar-blank-outline'],
        ['Decisions', 'decisions', 'mdi:scale-balance', '1'],
        ['Performance reports', 'performance-reports', 'mdi:chart-bar'],
        ['Notifications', 'notifications', 'mdi:bell-outline', '2'],
      ]),
    ],
    accountNavigation: [],
  },
  'full-board-member': {
    label: dashboardRoleLabels['full-board-member'],
    description: 'Review protocols scheduled for Full Board consideration and participate in deliberations.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['full-board-member'], icon: 'mdi:home-outline', end: true },
      ...links('full-board-member', [
        ['Board meetings', 'board-meetings', 'mdi:calendar-blank-outline'],
        ['Scheduled protocols', 'scheduled-protocols', 'mdi:file-document-outline'],
        ['Deliberation and votes', 'deliberation-and-votes', 'mdi:vote-outline'],
        ['Notifications', 'notifications', 'mdi:bell-outline'],
      ]),
    ],
    accountNavigation: [],
  },
  'system-admin': {
    label: dashboardRoleLabels['system-admin'],
    description: 'Manage user accounts, role assignments, and system configuration.',
    navigation: [
      { label: 'Dashboard', path: dashboardRolePaths['system-admin'], icon: 'mdi:home-outline', end: true },
      ...links('system-admin', [
        ['User accounts and roles', 'user-accounts', 'mdi:account-cog-outline'],
        ['External sign-ups', 'external-signups', 'mdi:account-clock-outline'],
        ['System settings', 'system-settings', 'mdi:cog-outline'],
        ['Performance reports', 'performance-reports', 'mdi:chart-bar'],
      ]),
    ],
    accountNavigation: [],
  },
}
