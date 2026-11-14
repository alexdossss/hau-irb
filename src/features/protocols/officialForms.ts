export type OfficialForm = { code: string; name: string }

export const officialForms: OfficialForm[] = [
  { code: 'FM-AAC-IRB-2013', name: 'Registration and Application Form' },
  { code: 'FM-AAC-IRB-2026', name: 'Application for Continuing Review Form' },
  { code: 'FM-AAC-IRB-2027', name: 'Final Report Form' },
]

const formFileUrls: Partial<Record<string, string>> = {}

export function formDownloadUrl(form: OfficialForm) {
  return formFileUrls[form.code] ?? null
}
