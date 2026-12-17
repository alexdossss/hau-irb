import type { Database } from '@/lib/supabase.types'

export type UserProfile = Database['public']['Tables']['users']['Row']
export type MemberType = Database['public']['Enums']['member_type']

export const memberTypeLabels: Record<MemberType, string> = {
  scientist: 'Scientist',
  non_scientist: 'Non-scientist',
  non_affiliated: 'Non-affiliated member (from outside HAU)',
  alternate: 'Alternate member',
  member_secretary: 'Member-Secretary',
}

export const piTypeLabels: Record<string, string> = {
  internal: 'Internal (HAU)',
  external: 'External researcher (outside HAU)',
}

export const createdViaLabels: Record<string, string> = {
  sign_up: 'Own sign-up',
  secretariat: 'Created by the IRB Secretariat',
  system_admin: 'Created by the System Administrator',
}

export function isOutsideHau(profile: Pick<UserProfile, 'pi_type' | 'external_institution'>) {
  return profile.pi_type === 'external' || Boolean(profile.external_institution)
}

export function passwordProblem(password: string, confirmation: string) {
  if (password.length < 12) return 'Password must be at least 12 characters.'
  if (password !== confirmation) return 'The passwords do not match.'
  return null
}

export const contactNumberProps = {
  type: 'tel',
  maxLength: 20,
  pattern: '[0-9+\\(\\) .\\-]{7,20}',
  title: 'Use 7 to 20 characters: numbers, spaces, +, - or parentheses.',
}

export const inputClass =
  'mt-1.5 h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-gray-50 disabled:text-gray-500'
