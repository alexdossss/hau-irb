import { dashboardRolePaths, type DashboardRole } from '@/lib/dashboardRoles'
import type { Notification } from './notificationsApi'

export const notificationTypeLabels: Record<string, string> = {
  'Group Invitation': 'Group invitation',
  'Group Response': 'Group response',
  'Group Update': 'Group update',
  'Submission Acknowledgement': 'Submission acknowledgement',
  'Status Update': 'Status update',
  'External Sign-up': 'External sign-up',
  'Reviewer Assignment': 'Reviewer assignment',
  'Assignment Response': 'Assignment response',
  'Exemption Assessment': 'Exemption assessment',
  'Review Submitted': 'Review submitted',
  'IRB Decision': 'IRB decision',
  Resubmission: 'Resubmission',
  'Deadline Reminder': 'Deadline reminder',
}

export const notificationTypeIcons: Record<string, string> = {
  'Group Invitation': 'mdi:email-outline',
  'Group Response': 'mdi:account-check-outline',
  'Group Update': 'mdi:account-multiple-outline',
  'Submission Acknowledgement': 'mdi:check-decagram-outline',
  'Status Update': 'mdi:timeline-clock-outline',
  'External Sign-up': 'mdi:account-clock-outline',
  'Reviewer Assignment': 'mdi:account-multiple-plus-outline',
  'Assignment Response': 'mdi:account-check-outline',
  'Exemption Assessment': 'mdi:clipboard-text-outline',
  'Review Submitted': 'mdi:file-check-outline',
  'IRB Decision': 'mdi:scale-balance',
  Resubmission: 'mdi:file-replace-outline',
  'Deadline Reminder': 'mdi:alarm',
}

function memberTarget(item: Notification, roles: DashboardRole[], currentRole: DashboardRole) {
  if (!item.protocol_id) return null
  const applicant = currentRole === 'principal-investigator' || currentRole === 'external' || currentRole === 'co-investigator'
    ? currentRole
    : roles.includes('principal-investigator')
      ? 'principal-investigator'
      : roles.includes('external')
        ? 'external'
        : roles.includes('co-investigator')
          ? 'co-investigator'
          : null
  if (!applicant) return null
  const section = applicant === 'co-investigator' ? 'assigned-protocols' : 'my-protocols'
  return { path: `${dashboardRolePaths[applicant]}/${section}/${item.protocol_id}`, label: 'Open the protocol' }
}

function staffTarget(item: Notification, roles: DashboardRole[], currentRole: DashboardRole) {
  if (!item.protocol_id) return null
  const chair = currentRole === 'irb-chairperson' || (!roles.includes('irb-secretariat') && roles.includes('irb-chairperson'))
  if (chair && roles.includes('irb-chairperson')) {
    return item.notification_type === 'Status Update'
      ? { path: `${dashboardRolePaths['irb-chairperson']}/classification/${item.protocol_id}`, label: 'Open the classification' }
      : { path: `${dashboardRolePaths['irb-chairperson']}/reviewer-assignment/${item.protocol_id}`, label: 'Open reviewer assignment' }
  }
  if (roles.includes('irb-secretariat')) {
    return { path: `${dashboardRolePaths['irb-secretariat']}/classification/${item.protocol_id}`, label: 'Open the protocol' }
  }
  return null
}

const staffRoles: DashboardRole[] = ['irb-chairperson', 'irb-secretariat']

function applicantRole(roles: DashboardRole[], currentRole: DashboardRole): DashboardRole | null {
  if (currentRole === 'principal-investigator' || currentRole === 'external') return currentRole
  if (roles.includes('principal-investigator')) return 'principal-investigator'
  if (roles.includes('external')) return 'external'
  return null
}

export function notificationTarget(item: Notification, roles: DashboardRole[], currentRole: DashboardRole): { path: string; label: string } | null {
  const applicant = applicantRole(roles, currentRole)
  switch (item.notification_type) {
    case 'Group Invitation':
      return item.protocol_id && roles.includes('co-investigator')
        ? { path: `${dashboardRolePaths['co-investigator']}/invitations/${item.protocol_id}`, label: 'View the invitation' }
        : null
    case 'Group Response':
      return applicant ? { path: `${dashboardRolePaths[applicant]}/my-groups`, label: 'Open My groups' } : null
    case 'Group Update':
      return roles.includes('co-investigator') ? { path: `${dashboardRolePaths['co-investigator']}/assigned-protocols`, label: 'Open assigned protocols' } : null
    case 'Submission Acknowledgement':
      return item.protocol_id && applicant ? { path: `${dashboardRolePaths[applicant]}/my-protocols/${item.protocol_id}`, label: 'Open the protocol' } : null
    case 'Status Update':
      if (staffRoles.includes(currentRole) || (!applicant && roles.some((role) => staffRoles.includes(role)))) return staffTarget(item, roles, currentRole)
      return item.protocol_id && applicant ? { path: `${dashboardRolePaths[applicant]}/my-protocols/${item.protocol_id}`, label: 'Open the protocol' } : null
    case 'External Sign-up':
      return roles.includes('system-admin') ? { path: `${dashboardRolePaths['system-admin']}/external-signups`, label: 'Open External sign-ups' } : null
    case 'Reviewer Assignment':
      if (staffRoles.includes(currentRole) || !(roles.includes('irb-reviewer') || roles.includes('independent-consultant'))) return staffTarget(item, roles, currentRole)
      if (currentRole === 'independent-consultant' || !roles.includes('irb-reviewer')) {
        return roles.includes('independent-consultant') ? { path: `${dashboardRolePaths['independent-consultant']}/assigned-protocols`, label: 'Open assigned protocols' } : null
      }
      return { path: `${dashboardRolePaths['irb-reviewer']}/my-reviews`, label: 'Open my reviews' }
    case 'Assignment Response':
      return staffTarget(item, roles, currentRole)
    case 'Deadline Reminder':
      if (currentRole === 'irb-secretariat' || (roles.includes('irb-secretariat') && !roles.includes('irb-chairperson') && !roles.includes('irb-reviewer') && !roles.includes('independent-consultant'))) {
        return { path: `${dashboardRolePaths['irb-secretariat']}/review-timelines`, label: 'Open review timelines' }
      }
      if (currentRole === 'irb-chairperson' || (roles.includes('irb-chairperson') && !roles.includes('irb-reviewer') && !roles.includes('independent-consultant'))) {
        return item.protocol_id ? { path: `${dashboardRolePaths['irb-chairperson']}/reviewer-assignment/${item.protocol_id}`, label: 'Open reviewer assignment' } : null
      }
      if (currentRole === 'independent-consultant' || (!roles.includes('irb-reviewer') && roles.includes('independent-consultant'))) {
        return { path: `${dashboardRolePaths['independent-consultant']}/assigned-protocols`, label: 'Open assigned protocols' }
      }
      return roles.includes('irb-reviewer') ? { path: `${dashboardRolePaths['irb-reviewer']}/my-reviews`, label: 'Open my reviews' } : null
    case 'Review Submitted':
      return item.protocol_id && roles.includes('irb-chairperson')
        ? { path: `${dashboardRolePaths['irb-chairperson']}/decisions/${item.protocol_id}`, label: 'Open the decision' }
        : null
    case 'IRB Decision':
      if (currentRole === 'irb-secretariat' || (!applicant && !roles.includes('co-investigator') && roles.includes('irb-secretariat'))) {
        return staffTarget(item, roles, 'irb-secretariat')
      }
      return memberTarget(item, roles, currentRole)
    case 'Resubmission':
      if (currentRole === 'irb-chairperson' || (!roles.includes('irb-secretariat') && roles.includes('irb-chairperson'))) {
        return item.protocol_id ? { path: `${dashboardRolePaths['irb-chairperson']}/decisions/${item.protocol_id}`, label: 'Open the compliance review' } : null
      }
      return item.protocol_id && roles.includes('irb-secretariat')
        ? { path: `${dashboardRolePaths['irb-secretariat']}/resubmissions/${item.protocol_id}`, label: 'Check the resubmission' }
        : null
    case 'Exemption Assessment':
      return item.protocol_id && roles.includes('irb-reviewer')
        ? { path: `${dashboardRolePaths['irb-reviewer']}/classification/${item.protocol_id}`, label: 'Open the assessment' }
        : staffTarget(item, roles, currentRole)
    default:
      return null
  }
}
