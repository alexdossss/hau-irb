export const departments = [
  'School of Business and Accountancy',
  'School of Engineering and Architecture',
  'School of Arts and Sciences',
  'School of Education',
  'School of Hospitality and Tourism Management',
  'School of Nursing and Allied Medical Sciences',
  'School of Computing',
  'College of Criminal Justice Education and Forensics',
  'HAU Aviation Institute',
  'Graduate School',
  'Other',
] as const

export type Department = (typeof departments)[number]

export function isDepartment(value: string): value is Department {
  return departments.includes(value as Department)
}
